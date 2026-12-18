from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import Appointment, AppointmentMechanic, AppointmentPart, AppointmentService, Customer, Inspection, Vehicle

router = APIRouter()
class CustomerForm(BaseModel):
    full_name: str
    email: str | None = None
    phone: str | None = None
    address: str | None = None

@router.get("/api/customers")
def get_customers(db: Session = Depends(get_db)):
    customers = db.query(Customer).order_by(Customer.full_name).all()
    return [
        {
            "id": customer.id,
            "full_name": customer.full_name,
            "email": customer.email,
            "phone": customer.phone,
            "address": customer.address,
        }
        for customer in customers
    ]

@router.post("/api/customers", status_code=201)
def add_customer(details: CustomerForm, db: Session = Depends(get_db)):
    name = details.full_name.strip()
    if not name:
        raise HTTPException(status_code=422, detail="Customer name is required")

    customer = Customer(
        full_name=name,
        email=details.email,
        phone=details.phone,
        address=details.address,
    )
    db.add(customer)
    db.commit()
    db.refresh(customer)

    return {
        "id": customer.id,
        "full_name": customer.full_name,
        "email": customer.email,
        "phone": customer.phone,
        "address": customer.address,
    }

@router.patch("/api/customers/{customer_id}")
def update_customer(customer_id: int, details: CustomerForm, db: Session = Depends(get_db)):
    customer = db.query(Customer).filter(Customer.id == customer_id).first()
    if customer is None:
        raise HTTPException(status_code=404, detail="Customer not found")

    name = details.full_name.strip()
    if not name:
        raise HTTPException(status_code=422, detail="Customer name is required")

    customer.full_name = name
    customer.email = details.email
    customer.phone = details.phone
    customer.address = details.address
    db.commit()
    db.refresh(customer)

    return {
        "id": customer.id,
        "full_name": customer.full_name,
        "email": customer.email,
        "phone": customer.phone,
        "address": customer.address,
    }

@router.delete("/api/customers/{customer_id}", status_code=204)
def delete_customer(customer_id: int, db: Session = Depends(get_db)):
    customer = db.query(Customer).filter(Customer.id == customer_id).first()
    if customer is None:
        raise HTTPException(status_code=404, detail="Customer not found")

    # Delete everything that belongs to this customer first, starting with the
    # records attached to their appointments, or the database will refuse.
    appointment_ids = [
        appointment.id
        for appointment in db.query(Appointment).filter(Appointment.customer_id == customer_id).all()
    ]
    for table in [AppointmentMechanic, AppointmentService, AppointmentPart, Inspection]:
        db.query(table).filter(table.appointment_id.in_(appointment_ids)).delete()
    db.query(Appointment).filter(Appointment.customer_id == customer_id).delete()
    db.query(Vehicle).filter(Vehicle.customer_id == customer_id).delete()
    db.delete(customer)
    db.commit()
