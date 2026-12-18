from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import Appointment, AppointmentMechanic, Inspection, Mechanic, Vehicle

router = APIRouter()
class InspectionForm(BaseModel):
    appointment_id: int
    odometer: int
    emissions_status: str
    tyre_wear: float
    brake_pad_wear: float
    suspension_lifetime_months: int
    exhaust_condition: str
    bodywork_condition: str
    result: str
    notes: str | None = None

def inspection_details(inspection, db):
    appointment = db.query(Appointment).filter(
        Appointment.id == inspection.appointment_id
    ).first()
    vehicle = db.query(Vehicle).filter(Vehicle.id == appointment.vehicle_id).first()

    assignments = db.query(AppointmentMechanic).filter(
        AppointmentMechanic.appointment_id == appointment.id
    ).all()
    mechanic_names = []
    for assignment in assignments:
        mechanic = db.query(Mechanic).filter(
            Mechanic.id == assignment.mechanic_id
        ).first()
        if mechanic is not None:
            mechanic_names.append(mechanic.full_name)

    if len(mechanic_names) == 0:
        mechanic_names = ["Not assigned"]

    return {
        "id": inspection.id,
        "appointment_id": inspection.appointment_id,
        "appointment_date": appointment.appointment_date,
        "vehicle_id": vehicle.id,
        "registration": vehicle.registration_number,
        "make": vehicle.make,
        "model": vehicle.model,
        "mechanic": ", ".join(mechanic_names),
        "odometer": inspection.odometer,
        "emissions_status": inspection.emissions_status,
        "tyre_wear": inspection.tyre_wear,
        "brake_pad_wear": inspection.brake_pad_wear,
        "suspension_lifetime_months": inspection.suspension_lifetime_months,
        "exhaust_condition": inspection.exhaust_condition,
        "bodywork_condition": inspection.bodywork_condition,
        "result": inspection.result,
        "notes": inspection.notes,
    }

@router.get("/api/inspections")
def get_inspections(vehicle_id: int | None = None, db: Session = Depends(get_db)):
    query = db.query(Inspection).join(Appointment)

    if vehicle_id is not None:
        query = query.filter(Appointment.vehicle_id == vehicle_id)

    inspections = query.order_by(Appointment.appointment_date.desc()).all()
    return [inspection_details(inspection, db) for inspection in inspections]

@router.post("/api/inspections", status_code=201)
def add_inspection(details: InspectionForm, db: Session = Depends(get_db)):
    appointment = db.query(Appointment).filter(
        Appointment.id == details.appointment_id
    ).first()
    if appointment is None:
        raise HTTPException(status_code=404, detail="Appointment not found")

    if details.odometer < 0 or details.suspension_lifetime_months < 0:
        raise HTTPException(status_code=422, detail="Odometer and lifetime must be zero or more")
    if details.tyre_wear < 0 or details.tyre_wear > 100:
        raise HTTPException(status_code=422, detail="Tyre wear must be between 0 and 100")
    if details.brake_pad_wear < 0 or details.brake_pad_wear > 100:
        raise HTTPException(status_code=422, detail="Brake pad wear must be between 0 and 100")
    if details.result not in ["passed", "advisory", "failed"]:
        raise HTTPException(status_code=422, detail="Choose a valid inspection result")

    inspection = Inspection(**details.model_dump())
    db.add(inspection)
    db.commit()
    db.refresh(inspection)
    return inspection_details(inspection, db)

@router.patch("/api/inspections/{inspection_id}")
def edit_inspection(
        inspection_id: int,
        details: InspectionForm,
        db: Session = Depends(get_db),
):
    inspection = db.query(Inspection).filter(Inspection.id == inspection_id).first()
    if inspection is None:
        raise HTTPException(status_code=404, detail="Inspection not found")

    appointment = db.query(Appointment).filter(
        Appointment.id == details.appointment_id
    ).first()
    if appointment is None:
        raise HTTPException(status_code=404, detail="Appointment not found")

    if details.odometer < 0 or details.suspension_lifetime_months < 0:
        raise HTTPException(status_code=422, detail="Odometer and lifetime must be zero or more")
    if details.tyre_wear < 0 or details.tyre_wear > 100:
        raise HTTPException(status_code=422, detail="Tyre wear must be between 0 and 100")
    if details.brake_pad_wear < 0 or details.brake_pad_wear > 100:
        raise HTTPException(status_code=422, detail="Brake pad wear must be between 0 and 100")
    if details.result not in ["passed", "advisory", "failed"]:
        raise HTTPException(status_code=422, detail="Choose a valid inspection result")

    inspection.appointment_id = details.appointment_id
    inspection.odometer = details.odometer
    inspection.emissions_status = details.emissions_status
    inspection.tyre_wear = details.tyre_wear
    inspection.brake_pad_wear = details.brake_pad_wear
    inspection.suspension_lifetime_months = details.suspension_lifetime_months
    inspection.exhaust_condition = details.exhaust_condition
    inspection.bodywork_condition = details.bodywork_condition
    inspection.result = details.result
    inspection.notes = details.notes

    db.commit()
    db.refresh(inspection)
    return inspection_details(inspection, db)
