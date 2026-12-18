from datetime import date
from decimal import Decimal

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import func
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import Appointment, AppointmentPart, AppointmentService, Part, Service

router = APIRouter()
class PartForm(BaseModel):
    part_number: str
    name: str
    unit_price: float
    manufacture_date: date | None = None
    stock_quantity: int
    order_status: str

class PartUpdateForm(BaseModel):
    stock_quantity: int | None = None
    order_status: str | None = None

class AppointmentPartForm(BaseModel):
    part_id: int
    quantity: int

class AppointmentServiceForm(BaseModel):
    service_id: int
    notes: str | None = None

class ServiceForm(BaseModel):
    name: str
    category: str
    description: str | None = None
    standard_cost: Decimal = Field(ge=0, max_digits=10, decimal_places=2)
    is_offered: bool = True

@router.get("/api/parts")
def get_parts(order_status: str | None = None, db: Session = Depends(get_db)):
    query = db.query(Part)

    if order_status is not None:
        query = query.filter(Part.order_status == order_status)

    parts = query.order_by(Part.name).all()

    return [
        {
            "id": part.id,
            "part_number": part.part_number,
            "name": part.name,
            "unit_price": part.unit_price,
            "manufacture_date": part.manufacture_date,
            "stock_quantity": part.stock_quantity,
            "order_status": part.order_status,
        }
        for part in parts
    ]

@router.post("/api/parts", status_code=201)
def add_part(details: PartForm, db: Session = Depends(get_db)):
    part_number = details.part_number.strip()
    name = details.name.strip()
    if not part_number or not name:
        raise HTTPException(status_code=422, detail="Part number and name are required")
    if details.unit_price < 0 or details.stock_quantity < 0:
        raise HTTPException(status_code=422, detail="Price and stock must be zero or more")
    if details.order_status not in ["in_stock", "low_stock", "on_order", "out_of_stock"]:
        raise HTTPException(status_code=422, detail="Choose a valid order status")
    existing_part = db.query(Part).filter(Part.part_number == part_number).first()
    if existing_part is not None:
        raise HTTPException(status_code=409, detail="Part number already exists")

    part = Part(
        part_number=part_number,
        name=name,
        unit_price=details.unit_price,
        manufacture_date=details.manufacture_date,
        stock_quantity=details.stock_quantity,
        order_status=details.order_status,
    )
    db.add(part)
    db.commit()
    db.refresh(part)
    return part_details(part)

@router.patch("/api/parts/{part_id}")
def update_part(part_id: int, details: PartUpdateForm, db: Session = Depends(get_db)):
    part = db.query(Part).filter(Part.id == part_id).first()
    if part is None:
        raise HTTPException(status_code=404, detail="Part not found")
    if details.stock_quantity is not None:
        if details.stock_quantity < 0:
            raise HTTPException(status_code=422, detail="Stock must be zero or more")
        part.stock_quantity = details.stock_quantity
    if details.order_status is not None:
        if details.order_status not in ["in_stock", "low_stock", "on_order", "out_of_stock"]:
            raise HTTPException(status_code=422, detail="Choose a valid order status")
        part.order_status = details.order_status
    db.commit()
    db.refresh(part)
    return part_details(part)

def part_details(part):
    return {
        "id": part.id,
        "part_number": part.part_number,
        "name": part.name,
        "unit_price": part.unit_price,
        "manufacture_date": part.manufacture_date,
        "stock_quantity": part.stock_quantity,
        "order_status": part.order_status,
    }

@router.get("/api/services")
def get_services(db: Session = Depends(get_db)):
    services = db.query(Service).order_by(Service.name).all()

    usage_counts = dict(
        db.query(AppointmentService.service_id, func.count(AppointmentService.id))
        .group_by(AppointmentService.service_id)
        .all()
    )

    return [service_details(service, usage_counts.get(service.id, 0)) for service in services]


def service_details(service, times_used=0):
    return {
        "id": service.id,
        "name": service.name,
        "category": service.category,
        "description": service.description,
        "standard_cost": service.standard_cost,
        "is_offered": service.is_offered,
        "times_used": times_used,
    }


def check_service_details(details: ServiceForm, db: Session, service_id: int | None = None):
    name = details.name.strip()
    category = details.category.strip()

    if not name:
        raise HTTPException(status_code=422, detail="Service name is required")
    if not category:
        raise HTTPException(status_code=422, detail="Service category is required")

    existing_service = db.query(Service).filter(
        func.lower(Service.name) == name.lower(),
        Service.id != service_id,
    ).first()
    if existing_service is not None:
        raise HTTPException(status_code=409, detail="A service with this name already exists")

    return name, category

@router.post("/api/services", status_code=201)
def add_service(details: ServiceForm, db: Session = Depends(get_db)):
    name, category = check_service_details(details, db)
    service = Service(
        name=name,
        category=category,
        description=details.description,
        standard_cost=details.standard_cost,
        is_offered=details.is_offered,
    )
    db.add(service)
    db.commit()
    db.refresh(service)
    return service_details(service)


@router.patch("/api/services/{service_id}")
def update_service(service_id: int, details: ServiceForm, db: Session = Depends(get_db)):
    service = db.query(Service).filter(Service.id == service_id).first()
    if service is None:
        raise HTTPException(status_code=404, detail="Service not found")

    name, category = check_service_details(details, db, service_id)
    service.name = name
    service.category = category
    service.description = details.description
    service.standard_cost = details.standard_cost
    service.is_offered = details.is_offered
    db.commit()
    db.refresh(service)

    times_used = db.query(AppointmentService).filter(
        AppointmentService.service_id == service.id
    ).count()
    return service_details(service, times_used)

@router.get("/api/appointment-parts")
def get_appointment_parts(db: Session = Depends(get_db)):
    rows = db.query(AppointmentPart, Part.name).join(
        Part, AppointmentPart.part_id == Part.id
    ).join(
        Appointment, AppointmentPart.appointment_id == Appointment.id
    ).filter(Appointment.status == "completed").all()
    return [
        {
            "part_name": part_name,
            "quantity": appointment_part.quantity,
        }
        for appointment_part, part_name in rows
    ]

@router.get("/api/appointment-services")
def get_appointment_services(db: Session = Depends(get_db)):
    rows = db.query(AppointmentService, Service.name).join(
        Service, AppointmentService.service_id == Service.id
    ).join(
        Appointment, AppointmentService.appointment_id == Appointment.id
    ).filter(Appointment.status == "completed").all()
    return [
        {"service_name": service_name}
        for _appointment_service, service_name in rows
    ]

@router.post("/api/appointments/{appointment_id}/parts", status_code=201)
def add_part_to_appointment(
        appointment_id: int,
        details: AppointmentPartForm,
        db: Session = Depends(get_db),
):
    appointment = db.query(Appointment).filter(Appointment.id == appointment_id).first()
    if appointment is None:
        raise HTTPException(status_code=404, detail="Appointment not found")
    part = db.query(Part).filter(Part.id == details.part_id).first()
    if part is None:
        raise HTTPException(status_code=404, detail="Part not found")
    if details.quantity < 1:
        raise HTTPException(status_code=422, detail="Quantity must be at least one")
    if part.stock_quantity < details.quantity:
        raise HTTPException(status_code=409, detail="Not enough parts in stock")

    appointment_part = AppointmentPart(
        appointment_id=appointment_id,
        part_id=part.id,
        quantity=details.quantity,
        unit_price_at_time=part.unit_price,
    )
    part.stock_quantity -= details.quantity
    db.add(appointment_part)
    db.commit()
    return {"message": "Part added to appointment"}

@router.post("/api/appointments/{appointment_id}/services", status_code=201)
def add_service_to_appointment(
        appointment_id: int,
        details: AppointmentServiceForm,
        db: Session = Depends(get_db),
):
    appointment = db.query(Appointment).filter(Appointment.id == appointment_id).first()
    if appointment is None:
        raise HTTPException(status_code=404, detail="Appointment not found")
    service = db.query(Service).filter(Service.id == details.service_id).first()
    if service is None:
        raise HTTPException(status_code=404, detail="Service not found")
    if not service.is_offered:
        raise HTTPException(status_code=422, detail="This service is no longer offered")

    appointment_service = AppointmentService(
        appointment_id=appointment_id,
        service_id=service.id,
        cost_at_time=service.standard_cost,
        notes=details.notes,
    )
    db.add(appointment_service)
    db.commit()
    db.refresh(appointment_service)
    return {
        "id": appointment_service.id,
        "service_id": service.id,
        "name": service.name,
        "category": service.category,
        "cost_at_time": appointment_service.cost_at_time,
        "current_standard_cost": service.standard_cost,
        "notes": appointment_service.notes,
    }
