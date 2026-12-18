from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import Appointment, AppointmentMechanic, Customer, Mechanic, Vehicle
from .billing import get_or_create_garage_settings

router = APIRouter()
class AppointmentForm(BaseModel):
    customer_id: int
    vehicle_id: int
    appointment_date: datetime
    appointment_type: str = "service"
    notes: str | None = None

class AppointmentStatusForm(BaseModel):
    status: str

class AppointmentMechanicForm(BaseModel):
    mechanic_id: int
    hours_worked: float = 0

class MechanicHoursForm(BaseModel):
    hours_worked: float
    hourly_rate: float | None = None

@router.post("/api/appointments", status_code=201)
def add_appointment(details: AppointmentForm, db: Session = Depends(get_db)):
    appointment_type_costs = {"mot": 60, "service": 120}
    if details.appointment_type not in appointment_type_costs:
        raise HTTPException(status_code=422, detail="Choose MOT or service")

    customer = db.query(Customer).filter(Customer.id == details.customer_id).first()
    if customer is None:
        raise HTTPException(status_code=404, detail="Customer not found")

    vehicle = db.query(Vehicle).filter(Vehicle.id == details.vehicle_id).first()
    if vehicle is None or vehicle.customer_id != customer.id:
        raise HTTPException(status_code=422, detail="Choose a vehicle owned by this customer")

    appointment = Appointment(
        customer_id=customer.id,
        vehicle_id=vehicle.id,
        appointment_date=details.appointment_date,
        status="scheduled",
        appointment_type=details.appointment_type,
        appointment_type_cost=appointment_type_costs[details.appointment_type],
        overhead_cost=get_or_create_garage_settings(db).default_overhead_amount,
        notes=details.notes,
    )
    db.add(appointment)
    db.commit()
    db.refresh(appointment)

    return {
        "id": appointment.id,
        "customer_id": appointment.customer_id,
        "vehicle_id": appointment.vehicle_id,
        "appointment_date": appointment.appointment_date,
        "status": appointment.status,
        "appointment_type": appointment.appointment_type,
        "appointment_type_cost": appointment.appointment_type_cost,
        "notes": appointment.notes,
        "overhead_cost": appointment.overhead_cost,
        "customer": {
            "id": customer.id,
            "full_name": customer.full_name,
        },
        "vehicle": {
            "id": vehicle.id,
            "registration": vehicle.registration,
            "make": vehicle.make,
            "model": vehicle.model,
        },
    }

@router.patch("/api/appointments/{appointment_id}")
def change_appointment_status(
        appointment_id: int,
        details: AppointmentStatusForm,
        db: Session = Depends(get_db),
):
    allowed_statuses = ["scheduled", "in_progress", "completed", "cancelled"]
    if details.status not in allowed_statuses:
        raise HTTPException(status_code=422, detail="Choose a valid appointment status")

    appointment = db.query(Appointment).filter(Appointment.id == appointment_id).first()
    if appointment is None:
        raise HTTPException(status_code=404, detail="Appointment not found")

    appointment.status = details.status
    db.commit()
    db.refresh(appointment)

    # Return the same information used by the appointments table.
    customer = db.query(Customer).filter(Customer.id == appointment.customer_id).first()
    vehicle = db.query(Vehicle).filter(Vehicle.id == appointment.vehicle_id).first()

    return {
        "id": appointment.id,
        "customer_id": appointment.customer_id,
        "vehicle_id": appointment.vehicle_id,
        "appointment_date": appointment.appointment_date,
        "status": appointment.status,
        "appointment_type": appointment.appointment_type,
        "appointment_type_cost": appointment.appointment_type_cost,
        "notes": appointment.notes,
        "overhead_cost": appointment.overhead_cost,
        "customer": {
            "id": customer.id,
            "full_name": customer.full_name,
        },
        "vehicle": {
            "id": vehicle.id,
            "registration": vehicle.registration,
            "make": vehicle.make,
            "model": vehicle.model,
        },
    }

@router.get("/api/appointments")
def get_appointments(db: Session = Depends(get_db)):
    appointments = db.query(Appointment).order_by(Appointment.appointment_date.desc()).all()
    results = []

    for appointment in appointments:
        customer = db.query(Customer).filter(Customer.id == appointment.customer_id).first()
        vehicle = db.query(Vehicle).filter(Vehicle.id == appointment.vehicle_id).first()

        results.append({
            "id": appointment.id,
            "customer_id": appointment.customer_id,
            "vehicle_id": appointment.vehicle_id,
            "appointment_date": appointment.appointment_date,
            "status": appointment.status,
            "appointment_type": appointment.appointment_type,
            "appointment_type_cost": appointment.appointment_type_cost,
            "notes": appointment.notes,
            "overhead_cost": appointment.overhead_cost,
            "customer": {
                "id": customer.id,
                "full_name": customer.full_name,
            },
            "vehicle": {
                "id": vehicle.id,
                "registration": vehicle.registration,
                "make": vehicle.make,
                "model": vehicle.model,
            },
        })

    return results

@router.get("/api/appointments/{appointment_id}/mechanics")
def get_appointment_mechanics(appointment_id: int, db: Session = Depends(get_db)):
    appointment = db.query(Appointment).filter(Appointment.id == appointment_id).first()
    if appointment is None:
        raise HTTPException(status_code=404, detail="Appointment not found")

    assignments = db.query(AppointmentMechanic).filter(
        AppointmentMechanic.appointment_id == appointment_id
    ).all()
    mechanic_rows = []

    for assignment in assignments:
        mechanic = db.query(Mechanic).filter(
            Mechanic.id == assignment.mechanic_id
        ).first()
        if mechanic is None:
            continue

        mechanic_rows.append({
            "id": assignment.id,
            "mechanic_id": mechanic.id,
            "full_name": mechanic.full_name,
            "hourly_rate": assignment.hourly_rate,
            "hours_worked": assignment.hours_worked,
            "labour_cost": assignment.hours_worked * assignment.hourly_rate,
        })

    return {"mechanics": mechanic_rows}

@router.post("/api/appointments/{appointment_id}/mechanics", status_code=201)
def assign_mechanic(
    appointment_id: int,
    details: AppointmentMechanicForm,
    db: Session = Depends(get_db),
):
    appointment = db.query(Appointment).filter(Appointment.id == appointment_id).first()
    if appointment is None:
        raise HTTPException(status_code=404, detail="Appointment not found")
    if details.hours_worked < 0:
        raise HTTPException(status_code=422, detail="Hours must be zero or more")

    mechanic = db.query(Mechanic).filter(
        Mechanic.id == details.mechanic_id,
        Mechanic.is_active.is_(True),
    ).first()
    if mechanic is None:
        raise HTTPException(status_code=404, detail="Active mechanic not found")

    existing_assignment = db.query(AppointmentMechanic).filter(
        AppointmentMechanic.appointment_id == appointment_id,
        AppointmentMechanic.mechanic_id == mechanic.id,
    ).first()
    if existing_assignment is not None:
        raise HTTPException(status_code=409, detail="Mechanic is already assigned")

    assignment = AppointmentMechanic(
        appointment_id=appointment_id,
        mechanic_id=mechanic.id,
        hours_worked=details.hours_worked,
        hourly_rate=mechanic.hourly_rate,
    )
    db.add(assignment)
    db.commit()
    return get_appointment_mechanics(appointment_id, db)

@router.patch("/api/appointments/{appointment_id}/mechanics/{assignment_id}")
def update_mechanic_hours(
    appointment_id: int,
    assignment_id: int,
    details: MechanicHoursForm,
    db: Session = Depends(get_db),
):
    assignment = db.query(AppointmentMechanic).filter(
        AppointmentMechanic.id == assignment_id,
        AppointmentMechanic.appointment_id == appointment_id,
    ).first()
    if assignment is None:
        raise HTTPException(status_code=404, detail="Mechanic assignment not found")
    if details.hours_worked < 0:
        raise HTTPException(status_code=422, detail="Hours must be zero or more")
    if details.hourly_rate is not None and details.hourly_rate < 0:
        raise HTTPException(status_code=422, detail="Hourly rate must be zero or more")

    assignment.hours_worked = details.hours_worked
    if details.hourly_rate is not None:
        assignment.hourly_rate = details.hourly_rate
    db.commit()
    return get_appointment_mechanics(appointment_id, db)
