from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import Appointment, Customer, Vehicle

router = APIRouter()
class VehicleForm(BaseModel):
    customer_id: int
    registration: str
    make: str
    model: str
    model_range: str | None = None
    manufacture_year: int
    odometer: int = 0

class VehicleDetailsForm(BaseModel):
    registration: str
    make: str
    model: str
    model_range: str | None = None
    manufacture_year: int
    odometer: int = 0

@router.get("/api/vehicles")
def get_vehicles(db: Session = Depends(get_db)):
    vehicles = db.query(Vehicle).order_by(Vehicle.registration).all()
    return [
        {
            "id": vehicle.id,
            "customer_id": vehicle.customer_id,
            "registration": vehicle.registration,
            "make": vehicle.make,
            "model": vehicle.model,
            "model_range": vehicle.model_range,
            "manufacture_year": vehicle.manufacture_year,
            "odometer": vehicle.odometer,
        }
        for vehicle in vehicles
    ]

@router.post("/api/vehicles", status_code=201)
def add_vehicle(details: VehicleForm, db: Session = Depends(get_db)):
    customer = db.query(Customer).filter(Customer.id == details.customer_id).first()
    if customer is None:
        raise HTTPException(status_code=404, detail="Customer not found")

    registration = details.registration.strip().upper()
    existing_vehicle = db.query(Vehicle).filter(Vehicle.registration == registration).first()
    if existing_vehicle is not None:
        raise HTTPException(status_code=409, detail="Registration is already registered")

    vehicle = Vehicle(
        customer_id=details.customer_id,
        registration=registration,
        make=details.make.strip(),
        model=details.model.strip(),
        model_range=details.model_range,
        manufacture_year=details.manufacture_year,
        odometer=details.odometer,
    )
    db.add(vehicle)
    db.commit()
    db.refresh(vehicle)

    return {
        "id": vehicle.id,
        "customer_id": vehicle.customer_id,
        "registration": vehicle.registration,
        "make": vehicle.make,
        "model": vehicle.model,
        "model_range": vehicle.model_range,
        "manufacture_year": vehicle.manufacture_year,
        "odometer": vehicle.odometer,
    }

@router.patch("/api/vehicles/{vehicle_id}")
def update_vehicle(vehicle_id: int, details: VehicleDetailsForm, db: Session = Depends(get_db)):
    vehicle = db.query(Vehicle).filter(Vehicle.id == vehicle_id).first()
    if vehicle is None:
        raise HTTPException(status_code=404, detail="Vehicle not found")

    # Another vehicle can't already use the new registration.
    registration = details.registration.strip().upper()
    existing_vehicle = db.query(Vehicle).filter(
        Vehicle.registration == registration,
        Vehicle.id != vehicle_id,
        ).first()
    if existing_vehicle is not None:
        raise HTTPException(status_code=409, detail="Registration is already registered")

    vehicle.registration = registration
    vehicle.make = details.make.strip()
    vehicle.model = details.model.strip()
    vehicle.model_range = details.model_range
    vehicle.manufacture_year = details.manufacture_year
    vehicle.odometer = details.odometer
    db.commit()
    db.refresh(vehicle)

    return {
        "id": vehicle.id,
        "customer_id": vehicle.customer_id,
        "registration": vehicle.registration,
        "make": vehicle.make,
        "model": vehicle.model,
        "model_range": vehicle.model_range,
        "manufacture_year": vehicle.manufacture_year,
        "odometer": vehicle.odometer,
    }

@router.delete("/api/vehicles/{vehicle_id}", status_code=204)
def delete_vehicle(vehicle_id: int, db: Session = Depends(get_db)):
    vehicle = db.query(Vehicle).filter(Vehicle.id == vehicle_id).first()
    if vehicle is None:
        raise HTTPException(status_code=404, detail="Vehicle not found")

    # Keep the appointment history: a vehicle with appointments can't be deleted.
    appointment = db.query(Appointment).filter(Appointment.vehicle_id == vehicle_id).first()
    if appointment is not None:
        raise HTTPException(
            status_code=409,
            detail="This vehicle has appointments, so it can't be deleted",
        )

    db.delete(vehicle)
    db.commit()
