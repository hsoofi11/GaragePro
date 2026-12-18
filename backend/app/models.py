from sqlalchemy import (
    Boolean,
    CheckConstraint,
    Column,
    Date,
    DateTime,
    ForeignKey,
    Integer,
    Numeric,
    String,
    Text,
    UniqueConstraint,
)

from .database import Base


class Customer(Base):
    __tablename__ = "customers"

    id = Column(Integer, primary_key=True)
    full_name = Column(String(120), nullable=False)
    email = Column(String(255))
    phone = Column(String(30))
    address = Column(Text)


class Vehicle(Base):
    __tablename__ = "vehicles"

    id = Column(Integer, primary_key=True)
    customer_id = Column(
        Integer,
        ForeignKey("customers.id"),
        nullable=False
    )

    registration_number = Column("registration", String(20), nullable=False)
    make = Column(String(60), nullable=False)
    model = Column(String(60), nullable=False)
    model_range = Column(String(60))

    year_of_manufacture = Column("manufacture_year", Integer, nullable=False)
    current_odometer = Column("odometer", Integer, nullable=False, default=0)

    notes = Column(Text)


class Appointment(Base):
    __tablename__ = "appointments"
    __table_args__ = (
        CheckConstraint(
            "status IN ('scheduled', 'in_progress', 'completed', 'cancelled')",
            name="ck_appointment_status",
        ),
        CheckConstraint(
            "appointment_type IN ('mot', 'service')",
            name="ck_appointment_type",
        ),
        CheckConstraint("appointment_type_cost >= 0", name="ck_appointment_type_cost"),
        CheckConstraint("overhead_cost >= 0", name="ck_appointment_overhead"),
    )

    id = Column(Integer, primary_key=True)
    customer_id = Column(Integer, ForeignKey("customers.id"), nullable=False)
    vehicle_id = Column(Integer, ForeignKey("vehicles.id"), nullable=False)
    appointment_date = Column(DateTime(timezone=True), nullable=False)
    status = Column(String(20), nullable=False, default="scheduled")
    appointment_type = Column(String(20), nullable=False, default="service")
    appointment_type_cost = Column(Numeric(10, 2), nullable=False, default=0)
    overhead_cost = Column(Numeric(10, 2), nullable=False, default=0)
    notes = Column(Text)


class Mechanic(Base):
    __tablename__ = "mechanics"
    __table_args__ = (
        CheckConstraint("hourly_rate >= 0", name="ck_mechanic_hourly_rate"),
    )

    id = Column(Integer, primary_key=True)
    full_name = Column(String(120), nullable=False)
    email = Column(String(255))
    hourly_rate = Column(Numeric(10, 2), nullable=False, default=0)
    is_active = Column(Boolean, nullable=False, default=True)


class AppointmentMechanic(Base):
    __tablename__ = "appointment_mechanics"
    __table_args__ = (
        UniqueConstraint("appointment_id", "mechanic_id", name="uq_appointment_mechanic"),
        CheckConstraint("hours_worked >= 0", name="ck_mechanic_hours"),
        CheckConstraint("hourly_rate >= 0", name="ck_assignment_hourly_rate"),
    )

    id = Column(Integer, primary_key=True)
    appointment_id = Column(Integer, ForeignKey("appointments.id"), nullable=False)
    mechanic_id = Column(Integer, ForeignKey("mechanics.id"), nullable=False)
    hours_worked = Column(Numeric(6, 2), nullable=False, default=0)
    hourly_rate = Column(Numeric(10, 2), nullable=False)


class Inspection(Base):
    __tablename__ = "inspections"
    __table_args__ = (
        CheckConstraint("odometer >= 0", name="ck_inspection_odometer"),
        CheckConstraint("tyre_wear >= 0", name="ck_inspection_tyre_wear"),
        CheckConstraint("brake_pad_wear >= 0", name="ck_inspection_brake_wear"),
        CheckConstraint(
            "suspension_lifetime_months >= 0",
            name="ck_inspection_suspension_lifetime",
        ),
    )

    id = Column(Integer, primary_key=True)
    appointment_id = Column(Integer, ForeignKey("appointments.id"), nullable=False)
    odometer = Column(Integer, nullable=False)
    emissions_status = Column(String(30))
    tyre_wear = Column(Numeric(5, 2))
    brake_pad_wear = Column(Numeric(5, 2))
    suspension_lifetime_months = Column(Integer)
    exhaust_condition = Column(String(60))
    bodywork_condition = Column(String(60))
    result = Column(String(30), nullable=False, default="passed")
    notes = Column(Text)


class Service(Base):
    __tablename__ = "services"
    __table_args__ = (CheckConstraint("standard_cost >= 0", name="ck_service_cost"),)

    id = Column(Integer, primary_key=True)
    name = Column(String(120), nullable=False)
    category = Column(String(60), nullable=False)
    description = Column(Text)
    standard_cost = Column(Numeric(10, 2), nullable=False, default=0)
    # False when the garage no longer offers this service. Old appointments still use it.
    is_offered = Column(Boolean, nullable=False, default=True)


class AppointmentService(Base):
    __tablename__ = "appointment_services"
    __table_args__ = (CheckConstraint("cost_at_time >= 0", name="ck_appointment_service_cost"),)

    id = Column(Integer, primary_key=True)
    appointment_id = Column(Integer, ForeignKey("appointments.id"), nullable=False)
    service_id = Column(Integer, ForeignKey("services.id"), nullable=False)
    cost_at_time = Column(Numeric(10, 2), nullable=False)
    notes = Column(Text)


class Part(Base):
    __tablename__ = "parts"
    __table_args__ = (
        UniqueConstraint("part_number", name="uq_parts_part_number"),
        CheckConstraint("unit_price >= 0", name="ck_part_unit_price"),
        CheckConstraint("stock_quantity >= 0", name="ck_part_stock"),
    )

    id = Column(Integer, primary_key=True)
    part_number = Column(String(60), nullable=False)
    name = Column(String(120), nullable=False)
    unit_price = Column(Numeric(10, 2), nullable=False, default=0)
    manufacture_date = Column(Date)
    stock_quantity = Column(Integer, nullable=False, default=0)
    order_status = Column(String(30), nullable=False, default="in_stock")


class AppointmentPart(Base):
    __tablename__ = "appointment_parts"
    __table_args__ = (
        CheckConstraint("quantity > 0", name="ck_appointment_part_quantity"),
        CheckConstraint("unit_price_at_time >= 0", name="ck_appointment_part_price"),
    )

    id = Column(Integer, primary_key=True)
    appointment_id = Column(Integer, ForeignKey("appointments.id"), nullable=False)
    part_id = Column(Integer, ForeignKey("parts.id"), nullable=False)
    quantity = Column(Integer, nullable=False)
    unit_price_at_time = Column(Numeric(10, 2), nullable=False)


class GarageSetting(Base):
    __tablename__ = "garage_settings"
    __table_args__ = (
        CheckConstraint("default_overhead_amount >= 0", name="ck_default_overhead"),
    )

    id = Column(Integer, primary_key=True, default=1)
    default_overhead_amount = Column(Numeric(10, 2), nullable=False, default=0)
