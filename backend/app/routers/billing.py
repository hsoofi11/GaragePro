from decimal import Decimal

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import Appointment, AppointmentMechanic, AppointmentPart, AppointmentService, Customer, GarageSetting, Mechanic, Part, Service, Vehicle

router = APIRouter()
class GarageSettingForm(BaseModel):
    default_overhead_amount: float

class AppointmentOverheadForm(BaseModel):
    overhead_cost: float

class AppointmentServiceCostForm(BaseModel):
    cost_at_time: float

class AppointmentPartCostForm(BaseModel):
    quantity: int
    unit_price_at_time: float

def get_or_create_garage_settings(db: Session):
    settings = db.query(GarageSetting).filter(GarageSetting.id == 1).first()
    if settings is None:
        settings = GarageSetting(id=1, default_overhead_amount=0)
        db.add(settings)
        db.commit()
        db.refresh(settings)
    return settings

@router.get("/api/settings/overhead")
def get_overhead_setting(db: Session = Depends(get_db)):
    settings = get_or_create_garage_settings(db)
    return {"default_overhead_amount": settings.default_overhead_amount}

@router.put("/api/settings/overhead")
def update_overhead_setting(details: GarageSettingForm, db: Session = Depends(get_db)):
    if details.default_overhead_amount < 0:
        raise HTTPException(status_code=422, detail="Overhead must be zero or more")
    settings = get_or_create_garage_settings(db)
    settings.default_overhead_amount = details.default_overhead_amount
    db.commit()
    db.refresh(settings)
    return {"default_overhead_amount": settings.default_overhead_amount}

@router.get("/api/appointments/{appointment_id}/costs")
def get_appointment_costs(appointment_id: int, db: Session = Depends(get_db)):
    appointment = db.query(Appointment).filter(Appointment.id == appointment_id).first()
    if appointment is None:
        raise HTTPException(status_code=404, detail="Appointment not found")

    customer = db.query(Customer).filter(Customer.id == appointment.customer_id).first()
    vehicle = db.query(Vehicle).filter(Vehicle.id == appointment.vehicle_id).first()

    mechanic_items = []
    labour_total = Decimal("0.00")
    assignments = db.query(AppointmentMechanic, Mechanic.full_name).join(
        Mechanic, AppointmentMechanic.mechanic_id == Mechanic.id
    ).filter(AppointmentMechanic.appointment_id == appointment_id).all()
    for assignment, mechanic_name in assignments:
        labour_cost = assignment.hours_worked * assignment.hourly_rate
        labour_total += labour_cost
        mechanic_items.append({
            "id": assignment.id,
            "mechanic_id": assignment.mechanic_id,
            "name": mechanic_name,
            "hours_worked": assignment.hours_worked,
            "hourly_rate": assignment.hourly_rate,
            "total": labour_cost,
        })

    part_items = []
    parts_total = Decimal("0.00")
    parts = db.query(AppointmentPart, Part.name, Part.part_number).join(
        Part, AppointmentPart.part_id == Part.id
    ).filter(AppointmentPart.appointment_id == appointment_id).all()
    for appointment_part, part_name, part_number in parts:
        line_total = appointment_part.quantity * appointment_part.unit_price_at_time
        parts_total += line_total
        part_items.append({
            "id": appointment_part.id,
            "name": part_name,
            "part_number": part_number,
            "quantity": appointment_part.quantity,
            "unit_price": appointment_part.unit_price_at_time,
            "total": line_total,
        })

    service_items = []
    service_total = Decimal("0.00")
    services = db.query(AppointmentService, Service.name).join(
        Service, AppointmentService.service_id == Service.id
    ).filter(AppointmentService.appointment_id == appointment_id).all()
    for appointment_service, service_name in services:
        service_total += appointment_service.cost_at_time
        service_items.append({
            "id": appointment_service.id,
            "name": service_name,
            "cost": appointment_service.cost_at_time,
        })

    overhead = appointment.overhead_cost or Decimal("0.00")
    appointment_type_cost = appointment.appointment_type_cost or Decimal("0.00")
    total_cost = appointment_type_cost + service_total + labour_total + parts_total + overhead
    return {
        "appointment_id": appointment.id,
        "appointment_date": appointment.appointment_date,
        "status": appointment.status,
        "appointment_type": appointment.appointment_type,
        "appointment_type_cost": appointment_type_cost,
        "customer_name": customer.full_name,
        "vehicle_registration": vehicle.registration_number,
        "labour_items": mechanic_items,
        "labour_total": labour_total,
        "service_items": service_items,
        "service_total": service_total,
        "part_items": part_items,
        "parts_total": parts_total,
        "overhead": overhead,
        "total_cost": total_cost,
    }

@router.patch("/api/appointments/{appointment_id}/overhead")
def update_appointment_overhead(
    appointment_id: int,
    details: AppointmentOverheadForm,
    db: Session = Depends(get_db),
):
    appointment = db.query(Appointment).filter(Appointment.id == appointment_id).first()
    if appointment is None:
        raise HTTPException(status_code=404, detail="Appointment not found")
    if details.overhead_cost < 0:
        raise HTTPException(status_code=422, detail="Overhead must be zero or more")

    appointment.overhead_cost = details.overhead_cost
    db.commit()
    return {"overhead_cost": appointment.overhead_cost}

@router.patch("/api/appointment-services/{appointment_service_id}")
def update_appointment_service_cost(
    appointment_service_id: int,
    details: AppointmentServiceCostForm,
    db: Session = Depends(get_db),
):
    appointment_service = db.query(AppointmentService).filter(
        AppointmentService.id == appointment_service_id
    ).first()
    if appointment_service is None:
        raise HTTPException(status_code=404, detail="Appointment service not found")
    if details.cost_at_time < 0:
        raise HTTPException(status_code=422, detail="Service cost must be zero or more")

    appointment_service.cost_at_time = details.cost_at_time
    db.commit()
    return {"cost_at_time": appointment_service.cost_at_time}

@router.patch("/api/appointment-parts/{appointment_part_id}")
def update_appointment_part_cost(
    appointment_part_id: int,
    details: AppointmentPartCostForm,
    db: Session = Depends(get_db),
):
    appointment_part = db.query(AppointmentPart).filter(
        AppointmentPart.id == appointment_part_id
    ).first()
    if appointment_part is None:
        raise HTTPException(status_code=404, detail="Appointment part not found")
    if details.quantity < 1 or details.unit_price_at_time < 0:
        raise HTTPException(status_code=422, detail="Quantity and price must be valid")

    part = db.query(Part).filter(Part.id == appointment_part.part_id).first()
    if part is None:
        raise HTTPException(status_code=404, detail="Part not found")
    quantity_change = details.quantity - appointment_part.quantity
    if quantity_change > part.stock_quantity:
        raise HTTPException(status_code=409, detail="Not enough parts in stock")

    part.stock_quantity -= quantity_change
    appointment_part.quantity = details.quantity
    appointment_part.unit_price_at_time = details.unit_price_at_time
    db.commit()
    return {"quantity": appointment_part.quantity, "unit_price_at_time": appointment_part.unit_price_at_time}
