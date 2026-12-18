from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import Mechanic

router = APIRouter()
class MechanicForm(BaseModel):
    full_name: str
    email: str
    hourly_rate: float = 25

class MechanicStatusForm(BaseModel):
    is_active: bool

@router.get("/api/mechanics")
def get_mechanics(include_inactive: bool = False, db: Session = Depends(get_db)):
    query = db.query(Mechanic)
    if not include_inactive:
        query = query.filter(Mechanic.is_active.is_(True))
    mechanics = query.order_by(Mechanic.full_name).all()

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

@router.post("/api/mechanics", status_code=201)
def add_mechanic(details: MechanicForm, db: Session = Depends(get_db)):
    full_name = details.full_name.strip()
    email = details.email.strip()

    if not full_name:
        raise HTTPException(status_code=422, detail="Mechanic name is required")
    if details.hourly_rate < 0:
        raise HTTPException(status_code=422, detail="Hourly rate must be zero or more")
    mechanic = Mechanic(
        full_name=full_name,
        email=email,
        hourly_rate=details.hourly_rate,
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

@router.patch("/api/mechanics/{mechanic_id}")
def update_mechanic_status(
    mechanic_id: int,
    details: MechanicStatusForm,
    db: Session = Depends(get_db),
):
    mechanic = db.query(Mechanic).filter(Mechanic.id == mechanic_id).first()
    if mechanic is None:
        raise HTTPException(status_code=404, detail="Mechanic not found")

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
