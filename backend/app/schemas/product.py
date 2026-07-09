from pydantic import BaseModel, ConfigDict, Field
from typing import Optional
from datetime import datetime
from uuid import UUID

class ProductBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=100, description="Product / drug brand name")
    description: Optional[str] = Field(None, max_length=500, description="Clinical description and mechanism of action")
    indication: Optional[str] = Field(None, max_length=200, description="Therapeutic indications")

class ProductCreate(ProductBase):
    pass

class ProductUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    indication: Optional[str] = None

class ProductOut(ProductBase):
    id: UUID
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)
