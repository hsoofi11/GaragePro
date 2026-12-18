from datetime import datetime
from decimal import Decimal

from fastapi import Depends, FastAPI, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import func, text
from sqlalchemy.orm import Session

from . import models
from .database import Base, engine, get_db
from .models import (
    Appointment,
    AppointmentMechanic,
    AppointmentPart,
    AppointmentService,
    Customer,
    Inspection,
    Mechanic,
    Part,
    Service,
    Vehicle,
)
from .routers.inspections import router as inspections_router
from .routers.appointments import router as appointment_details_router
from .routers.billing import router as billing_router
from .routers.inventory import router as inventory_router


class CustomerForm(BaseModel):
    full_name: str
    email: str | None = None
    phone: str | None = None
    address: str | None = None


class VehicleForm(BaseModel):
    customer_id: int
    registration_number: str
    make: str
    model: str
    model_range: str | None = None
    year_of_manufacture: int
    current_odometer: int = 0
    notes: str | None = None


class VehicleDetailsForm(BaseModel):
    registration: str
    make: str
    model: str
    model_range: str | None = None
    manufacture_year: int
    odometer: int = 0


class AppointmentForm(BaseModel):
    customer_id: int
    vehicle_id: int
    appointment_date: datetime
    service_ids: list[int] = Field(default_factory=list)
    notes: str | None = None


class AppointmentStatusForm(BaseModel):
    status: str

class MechanicForm(BaseModel):
    full_name: str
    hourly_rate: Decimal
    email: str | None = None


class MechanicUpdateForm(BaseModel):
    full_name: str
    hourly_rate: Decimal
    email: str | None = None
    is_active: bool = True

class ServiceForm(BaseModel):
    name: str
    category: str
    description: str | None = None
    standard_cost: Decimal = Field(default=Decimal("0.00"), ge=0)
    is_offered: bool = True

class AppointmentServiceForm(BaseModel):
    service_id: int
    notes: str | None = None
     
# Create the tables from the classes in models.py.
Base.metadata.create_all(bind=engine)

# create_all doesn't add new columns to tables that already exist, so add the
# "still offered" column to databases created before it was introduced.
with engine.begin() as connection:
    connection.execute(text(
        "ALTER TABLE services ADD COLUMN IF NOT EXISTS is_offered BOOLEAN NOT NULL DEFAULT TRUE"
    ))
    connection.execute(text(
        "ALTER TABLE appointments ADD COLUMN IF NOT EXISTS appointment_type VARCHAR(20) NOT NULL DEFAULT 'service'"
    ))
    connection.execute(text(
        "ALTER TABLE appointments ADD COLUMN IF NOT EXISTS appointment_type_cost NUMERIC(10, 2) NOT NULL DEFAULT 0"
    ))
    connection.execute(text(
        "ALTER TABLE inspections ADD COLUMN IF NOT EXISTS result VARCHAR(30) NOT NULL DEFAULT 'passed'"
    ))
    connection.execute(text(
        "ALTER TABLE inspections ADD COLUMN IF NOT EXISTS notes TEXT"
    ))
    connection.execute(text(
        "ALTER TABLE appointments DROP CONSTRAINT IF EXISTS ck_appointment_type"
    ))
    connection.execute(text(
        "ALTER TABLE appointments ADD CONSTRAINT ck_appointment_type CHECK (appointment_type IN ('mot', 'service'))"
    ))
    connection.execute(text(
        "ALTER TABLE appointments DROP CONSTRAINT IF EXISTS ck_appointment_type_cost"
    ))
    connection.execute(text(
        "ALTER TABLE appointments ADD CONSTRAINT ck_appointment_type_cost CHECK (appointment_type_cost >= 0)"
    ))

app = FastAPI(title="Garage Management API")
app.include_router(inspections_router)

@app.on_event("startup")
def update_database():
    with engine.connect() as connection:
        connection.execute(text(
            "ALTER TABLE vehicles ADD COLUMN IF NOT EXISTS notes TEXT"
        ))
        connection.commit()

@app.get("/api/health")
def health_check():
    with engine.connect() as connection:
        connection.execute(text("SELECT 1"))
    return {"status": "ok", "database": "connected"}


@app.get("/api/customers")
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


@app.post("/api/customers", status_code=201)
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


@app.patch("/api/customers/{customer_id}")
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


@app.delete("/api/customers/{customer_id}", status_code=204)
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


@app.get("/api/vehicles")
def get_vehicles(db: Session = Depends(get_db)):
    vehicles = db.query(Vehicle).order_by(
        Vehicle.registration_number
    ).all()

    results = []

    for vehicle in vehicles:
        customer = db.query(Customer).filter(
            Customer.id == vehicle.customer_id
        ).first()

        results.append({
            "id": vehicle.id,
            "customer_id": vehicle.customer_id,
            "registration_number": vehicle.registration_number,
            "make": vehicle.make,
            "model": vehicle.model,
            "model_range": vehicle.model_range,
            "year_of_manufacture": vehicle.year_of_manufacture,
            "current_odometer": vehicle.current_odometer,
            "owner": customer.full_name if customer else None,
            "notes": vehicle.notes,
        })

    return results

@app.post("/api/vehicles", status_code=201)
def add_vehicle(details: VehicleForm, db: Session = Depends(get_db)):

    # Find customer using customer_id
    customer = db.query(Customer).filter(
        Customer.id == details.customer_id
    ).first()

    if customer is None:
        raise HTTPException(
            status_code=404,
            detail="Customer not found. Please select a valid customer."
        )

    # Check registration number
    registration = details.registration_number.strip().upper()

    existing_vehicle = db.query(Vehicle).filter(
        Vehicle.registration_number == registration
    ).first()

    if existing_vehicle is not None:
        raise HTTPException(
            status_code=409,
            detail="Registration is already registered"
        )

    # Create vehicle
    vehicle = Vehicle(
        customer_id=customer.id,
        registration_number=registration,
        make=details.make.strip(),
        model=details.model.strip(),
        model_range=details.model_range,
        year_of_manufacture=details.year_of_manufacture,
        current_odometer=details.current_odometer,
        notes=details.notes,
    )

    db.add(vehicle)
    db.commit()
    db.refresh(vehicle)

    return {
        "id": vehicle.id,
        "customer_id": vehicle.customer_id,
        "registration_number": vehicle.registration_number,
        "make": vehicle.make,
        "model": vehicle.model,
        "model_range": vehicle.model_range,
        "year_of_manufacture": vehicle.year_of_manufacture,
        "current_odometer": vehicle.current_odometer,
        "owner": customer.full_name,
        "notes": vehicle.notes,
    }


@app.patch("/api/vehicles/{vehicle_id}")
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


@app.delete("/api/vehicles/{vehicle_id}", status_code=204)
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


def get_appointment_service_names(db: Session, appointment_id: int):
    # Names of the services booked on an appointment, for the appointments table.
    rows = db.query(Service.name).join(
        AppointmentService, AppointmentService.service_id == Service.id
    ).filter(AppointmentService.appointment_id == appointment_id).all()
    return [row.name for row in rows]


@app.post("/api/appointments", status_code=201)
def add_appointment(details: AppointmentForm, db: Session = Depends(get_db)):
    if not details.service_ids:
        raise HTTPException(status_code=422, detail="Choose a service")

    customer = db.query(Customer).filter(Customer.id == details.customer_id).first()
    if customer is None:
        raise HTTPException(status_code=404, detail="Customer not found")

    vehicle = db.query(Vehicle).filter(Vehicle.id == details.vehicle_id).first()
    if vehicle is None or vehicle.customer_id != customer.id:
        raise HTTPException(status_code=422, detail="Choose a vehicle owned by this customer")

    selected_service_ids = set(details.service_ids)
    selected_services = db.query(Service).filter(
        Service.id.in_(selected_service_ids),
        Service.is_offered.is_(True),
    ).all()
    if len(selected_services) != len(selected_service_ids):
        raise HTTPException(status_code=422, detail="One or more selected services are unavailable")

    # The price now comes from the chosen service, so there is no fixed MOT/service fee.
    # appointment_type stays "service" to satisfy the existing database constraint.
    appointment = Appointment(
        customer_id=customer.id,
        vehicle_id=vehicle.id,
        appointment_date=details.appointment_date,
        status="scheduled",
        appointment_type="service",
        appointment_type_cost=Decimal("0.00"),
        overhead_cost=Decimal("0.00"),
        notes=details.notes,
    )
    db.add(appointment)
    db.flush()
    for service in selected_services:
        db.add(AppointmentService(
            appointment_id=appointment.id,
            service_id=service.id,
            cost_at_time=service.standard_cost,
        ))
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
        "total_cost": appointment.overhead_cost + appointment.appointment_type_cost + sum(
            (service.standard_cost for service in selected_services), Decimal("0.00")
        ),
        "services": [service.name for service in selected_services],
        "customer": {
            "id": customer.id,
            "full_name": customer.full_name,
        },
        "vehicle": {
            "id": vehicle.id,
            "registration": vehicle.registration_number,
            "make": vehicle.make,
            "model": vehicle.model,
        },
    }


@app.patch("/api/appointments/{appointment_id}")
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
        "total_cost": appointment.overhead_cost,
        "services": get_appointment_service_names(db, appointment.id),
        "customer": {
            "id": customer.id,
            "full_name": customer.full_name,
        },
        "vehicle": {
            "id": vehicle.id,
            "registration": vehicle.registration_number,
            "make": vehicle.make,
            "model": vehicle.model,
        },
    }


@app.get("/api/appointments")
def get_appointments(db: Session = Depends(get_db)):
    appointments = db.query(Appointment).order_by(Appointment.appointment_date.desc()).all()
    results = []

    for appointment in appointments:
        customer = db.query(Customer).filter(Customer.id == appointment.customer_id).first()
        vehicle = db.query(Vehicle).filter(Vehicle.id == appointment.vehicle_id).first()

        # Add the labour, service, and part costs for this appointment.
        total_cost = (appointment.overhead_cost or Decimal("0.00")) + (
            appointment.appointment_type_cost or Decimal("0.00")
        )

        mechanic_work = db.query(AppointmentMechanic).filter(
            AppointmentMechanic.appointment_id == appointment.id
        ).all()
        for work in mechanic_work:
            total_cost += work.hours_worked * work.hourly_rate

        services = db.query(AppointmentService).filter(
            AppointmentService.appointment_id == appointment.id
        ).all()
        for service in services:
            total_cost += service.cost_at_time

        parts = db.query(AppointmentPart).filter(
            AppointmentPart.appointment_id == appointment.id
        ).all()
        for part in parts:
            total_cost += part.quantity * part.unit_price_at_time

        results.append({
            "id": appointment.id,
            "customer_id": appointment.customer_id,
            "vehicle_id": appointment.vehicle_id,
            "appointment_date": appointment.appointment_date,
            "status": appointment.status,
            "appointment_type": appointment.appointment_type,
            "appointment_type_cost": appointment.appointment_type_cost,
            "notes": appointment.notes,
            "total_cost": total_cost,
            "services": get_appointment_service_names(db, appointment.id),
            "customer": {
                "id": customer.id,
                "full_name": customer.full_name,
            },
            "vehicle": {
                "id": vehicle.id,
                "registration": vehicle.registration_number,
                "make": vehicle.make,
                "model": vehicle.model,
            },
        })

    return results


@app.get("/api/appointment-services")
def get_appointment_services(db: Session = Depends(get_db)):
    appointment_services = db.query(AppointmentService).all()
    results = []

    for appointment_service in appointment_services:
        # Find the service that was done, to get its name and category.
        service = db.query(Service).filter(
            Service.id == appointment_service.service_id
        ).first()

        results.append({
            "id": appointment_service.id,
            "appointment_id": appointment_service.appointment_id,
            "service_id": appointment_service.service_id,
            "service_name": service.name,
            "category": service.category,
            "cost_at_time": appointment_service.cost_at_time,
            "notes": appointment_service.notes,
        })

    return results


@app.get("/api/mechanics")
def get_mechanics(db: Session = Depends(get_db)):
    mechanics = db.query(Mechanic).order_by(Mechanic.full_name).all()

    return [
        {
            "id": mechanic.id,
            "full_name": mechanic.full_name,
            "email": mechanic.email,
            "hourly_rate": mechanic.hourly_rate,
            "is_active": mechanic.is_active,
        }
        for mechanic in mechanics
    ]


@app.post("/api/mechanics", status_code=201)
def add_mechanic(details: MechanicForm, db: Session = Depends(get_db)):

    if not details.full_name.strip():
        raise HTTPException(
            status_code=422,
            detail="Mechanic name is required"
        )

    if details.hourly_rate < 0:
        raise HTTPException(
            status_code=422,
            detail="Hourly rate cannot be negative"
        )

    mechanic = Mechanic(
        full_name=details.full_name.strip(),
        hourly_rate=details.hourly_rate,
        email=details.email,
        is_active=True,
    )

    db.add(mechanic)
    db.commit()
    db.refresh(mechanic)

    return {
        "id": mechanic.id,
        "full_name": mechanic.full_name,
        "email": mechanic.email,
        "hourly_rate": mechanic.hourly_rate,
        "is_active": mechanic.is_active,
    }


@app.patch("/api/mechanics/{mechanic_id}")
def update_mechanic(
    mechanic_id: int,
    details: MechanicUpdateForm,
    db: Session = Depends(get_db),
):
    mechanic = db.query(Mechanic).filter(
        Mechanic.id == mechanic_id
    ).first()

    if mechanic is None:
        raise HTTPException(
            status_code=404,
            detail="Mechanic not found"
        )

    if not details.full_name.strip():
        raise HTTPException(
            status_code=422,
            detail="Mechanic name is required"
        )

    if details.hourly_rate < 0:
        raise HTTPException(
            status_code=422,
            detail="Hourly rate cannot be negative"
        )

    mechanic.full_name = details.full_name.strip()
    mechanic.hourly_rate = details.hourly_rate
    mechanic.email = details.email
    mechanic.is_active = details.is_active

    db.commit()
    db.refresh(mechanic)

    return {
        "id": mechanic.id,
        "full_name": mechanic.full_name,
        "email": mechanic.email,
        "hourly_rate": mechanic.hourly_rate,
        "is_active": mechanic.is_active,
    }

@app.get("/api/parts")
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


def service_to_dict(service, times_used=0):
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

    # Two services can't share a name (ignoring capital letters).
    existing_service = db.query(Service).filter(
        func.lower(Service.name) == name.lower(),
        Service.id != service_id,
    ).first()
    if existing_service is not None:
        raise HTTPException(status_code=409, detail="A service with this name already exists")

    return name, category


@app.get("/api/services")
def get_services(db: Session = Depends(get_db)):
    services = db.query(Service).order_by(Service.category, Service.name).all()

    # Count how many appointments have used each service.
    usage = dict(
        db.query(AppointmentService.service_id, func.count(AppointmentService.id))
        .group_by(AppointmentService.service_id)
        .all()
    )

    return [service_to_dict(service, usage.get(service.id, 0)) for service in services]


@app.post("/api/services", status_code=201)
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

    return service_to_dict(service)


@app.patch("/api/services/{service_id}")
def update_service(service_id: int, details: ServiceForm, db: Session = Depends(get_db)):
    service = db.query(Service).filter(Service.id == service_id).first()
    if service is None:
        raise HTTPException(status_code=404, detail="Service not found")

    name, category = check_service_details(details, db, service_id)

    # Only the catalogue changes here. Appointments keep their own copy of the
    # price in appointment_services.cost_at_time, so past bills stay the same.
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

    return service_to_dict(service, times_used)


@app.get("/api/appointments/{appointment_id}/services")
def get_appointment_services(appointment_id: int, db: Session = Depends(get_db)):
    appointment = db.query(Appointment).filter(Appointment.id == appointment_id).first()
    if appointment is None:
        raise HTTPException(status_code=404, detail="Appointment not found")

    lines = db.query(AppointmentService).filter(
        AppointmentService.appointment_id == appointment_id
    ).all()
    results = []
    for line in lines:
        service = db.query(Service).filter(Service.id == line.service_id).first()
        results.append({
            "id": line.id,
            "service_id": line.service_id,
            "name": service.name,
            "category": service.category,
            "cost_at_time": line.cost_at_time,
            "current_standard_cost": service.standard_cost,
            "notes": line.notes,
        })

    return results


@app.post("/api/appointments/{appointment_id}/services", status_code=201)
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

    # Copy today's catalogue price onto the appointment. If the catalogue
    # price changes later, this saved price does not.
    line = AppointmentService(
        appointment_id=appointment.id,
        service_id=service.id,
        cost_at_time=service.standard_cost,
        notes=details.notes,
    )
    db.add(line)
    db.commit()
    db.refresh(line)

    return {
        "id": line.id,
        "service_id": service.id,
        "name": service.name,
        "category": service.category,
        "cost_at_time": line.cost_at_time,
        "current_standard_cost": service.standard_cost,
        "notes": line.notes,
    }


# These routers add the appointment labour, billing, and inventory endpoints.
# Include them after the main routes so the existing appointment and service
# endpoints continue to handle their current URLs.
app.include_router(appointment_details_router)
app.include_router(billing_router)
app.include_router(inventory_router)
