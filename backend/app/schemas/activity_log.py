from pydantic import BaseModel, ConfigDict
from typing import Optional
from datetime import datetime
from uuid import UUID
from app.schemas.user import UserOut

class ActivityLogOut(BaseModel):
    id: UUID
    user_id: Optional[UUID] = None
    action: str
    details: Optional[str] = None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)

class ActivityLogDetailOut(ActivityLogOut):
    user: Optional[UserOut] = None

    model_config = ConfigDict(from_attributes=True)
