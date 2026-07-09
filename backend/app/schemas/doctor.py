from pydantic import BaseModel, EmailStr, ConfigDict, Field
from typing import Optional
from datetime import datetime
from uuid import UUID

class DoctorBase(BaseModel):
    first_name: str = Field(..., min_length=1, max_length=50, description="HCP first name")
    last_name: str = Field(..., min_length=1, max_length=50, description="HCP last name")
    specialty: str = Field(..., min_length=1, max_length=100, description="Therapeutic area specialty")
    hospital_affiliation: Optional[str] = Field(None, max_length=150, description="Hospital or clinic name")
    email: EmailStr
    phone: Optional[str] = Field(None, max_length=30, pattern=r"^\+?[0-9\-\s\(\)]*$", description="HCP phone number")
    address: Optional[str] = Field(None, max_length=250, description="Office address")
    territory: Optional[str] = Field(None, max_length=100, description="Sales territory region")

class DoctorCreate(DoctorBase):
    pass

class DoctorUpdate(BaseModel):
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    specialty: Optional[str] = None
    hospital_affiliation: Optional[str] = None
    email: Optional[EmailStr] = None
    phone: Optional[str] = None
    address: Optional[str] = None
    territory: Optional[str] = None

class DoctorOut(DoctorBase):
    id: UUID
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)
