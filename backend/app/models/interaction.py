import uuid
from datetime import datetime, timezone
import enum
from sqlalchemy import Column, String, Text, DateTime, ForeignKey, Enum, Uuid, JSON
from sqlalchemy.orm import relationship
from app.core.database import Base

class InteractionType(str, enum.Enum):
    IN_PERSON = "in_person"
    VIRTUAL = "virtual"
    EMAIL = "email"
    PHONE = "phone"

class Interaction(Base):
    __tablename__ = "interactions"

    id = Column(Uuid, primary_key=True, default=uuid.uuid4)
    doctor_id = Column(Uuid, ForeignKey("doctors.id", ondelete="CASCADE"), nullable=False, index=True)
    user_id = Column(Uuid, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    interaction_type = Column(Enum(InteractionType), nullable=False)
    summary = Column(Text, nullable=False)
    next_steps = Column(Text, nullable=True)
    products_discussed = Column(JSON, nullable=True)  # List of product objects/ids/names
    interaction_date = Column(DateTime, nullable=False, default=lambda: datetime.now(timezone.utc))
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)

    # Relationships
    doctor = relationship("Doctor", back_populates="interactions")
    user = relationship("User", back_populates="interactions")
