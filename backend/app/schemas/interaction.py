from pydantic import BaseModel, ConfigDict
from typing import Optional, List, Any
from datetime import datetime
from uuid import UUID
from app.models.interaction import InteractionType
from app.schemas.doctor import DoctorOut
from app.schemas.user import UserOut

class InteractionBase(BaseModel):
    doctor_id: UUID
    interaction_type: InteractionType
    summary: str
    next_steps: Optional[str] = None
    products_discussed: Optional[List[Any]] = None  # JSON list of product data
    interaction_date: datetime

class InteractionCreate(InteractionBase):
    pass

class InteractionUpdate(BaseModel):
    doctor_id: Optional[UUID] = None
    interaction_type: Optional[InteractionType] = None
    summary: Optional[str] = None
    next_steps: Optional[str] = None
    products_discussed: Optional[List[Any]] = None
    interaction_date: Optional[datetime] = None

class InteractionOut(InteractionBase):
    id: UUID
    user_id: UUID
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)

class InteractionDetailOut(InteractionOut):
    doctor: DoctorOut
    user: UserOut

    model_config = ConfigDict(from_attributes=True)
