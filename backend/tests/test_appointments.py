from datetime import datetime
import unittest

from sqlalchemy import create_engine
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import sessionmaker

from app.database import Base
from app.models import Appointment, Customer, Vehicle


class AppointmentModelTests(unittest.TestCase):
    def setUp(self):
        self.engine = create_engine("sqlite:///:memory:")
        Base.metadata.create_all(self.engine)
        self.Session = sessionmaker(bind=self.engine)
        self.db = self.Session()

        self.customer = Customer(full_name="Test Customer")
        self.db.add(self.customer)
        self.db.commit()

        self.vehicle = Vehicle(
            customer_id=self.customer.id,
            registration_number="TEST123",
            make="Test",
            model="Car",
            year_of_manufacture=2020,
            current_odometer=1000,
        )
        self.db.add(self.vehicle)
        self.db.commit()

    def tearDown(self):
        self.db.close()
        self.engine.dispose()

    def test_mot_appointment_can_be_saved(self):
        appointment = Appointment(
            customer_id=self.customer.id,
            vehicle_id=self.vehicle.id,
            appointment_date=datetime(2026, 11, 23, 10, 0),
            appointment_type="mot",
            appointment_type_cost=60,
            overhead_cost=0,
        )

        self.db.add(appointment)
        self.db.commit()

        saved_appointment = self.db.query(Appointment).one()
        self.assertEqual(saved_appointment.appointment_type, "mot")

    def test_invalid_appointment_type_is_rejected(self):
        appointment = Appointment(
            customer_id=self.customer.id,
            vehicle_id=self.vehicle.id,
            appointment_date=datetime(2026, 11, 23, 10, 0),
            appointment_type="repair",
            appointment_type_cost=50,
            overhead_cost=0,
        )

        self.db.add(appointment)
        with self.assertRaises(IntegrityError):
            self.db.commit()


if __name__ == "__main__":
    unittest.main()
