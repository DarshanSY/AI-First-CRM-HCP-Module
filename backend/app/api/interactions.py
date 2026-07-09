from typing import List, Optional
from uuid import UUID
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.api.deps import get_current_user, RoleChecker
from app.models.user import User, UserRole
from app.models.interaction import Interaction
from app.models.doctor import Doctor
from app.models.activity_log import ActivityLog
from app.schemas.interaction import InteractionCreate, InteractionUpdate, InteractionOut, InteractionDetailOut

router = APIRouter()

check_any = Depends(get_current_user)

@router.get("/", response_model=List[InteractionDetailOut])
def get_interactions(
    doctor_id: Optional[UUID] = None,
    user_id: Optional[UUID] = None,
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db),
    current_user: User = check_any
):
    query = db.query(Interaction)
    if doctor_id:
        query = query.filter(Interaction.doctor_id == doctor_id)
    if user_id:
        query = query.filter(Interaction.user_id == user_id)
    # Sales reps should ideally see only their interactions unless they are admins.
    # To keep flexibility, we allow full view but can filter easily.
    if current_user.role == UserRole.SALES_REP:
        # Optional: restrict non-admins to only see their own logs
        # query = query.filter(Interaction.user_id == current_user.id)
        pass
        
    return query.order_by(Interaction.interaction_date.desc()).offset(skip).limit(limit).all()

@router.post("/", response_model=InteractionOut, status_code=status.HTTP_201_CREATED)
def create_interaction(
    interaction_in: InteractionCreate,
    db: Session = Depends(get_db),
    current_user: User = check_any
):
    # Verify doctor exists
    doctor = db.query(Doctor).filter(Doctor.id == interaction_in.doctor_id).first()
    if not doctor:
        raise HTTPException(status_code=404, detail="Target Doctor HCP not found")
        
    db_interaction = Interaction(
        **interaction_in.model_dump(),
        user_id=current_user.id
    )
    db.add(db_interaction)
    db.commit()
    db.refresh(db_interaction)
    
    # Audit logging
    log = ActivityLog(
        user_id=current_user.id,
        action="create_interaction",
        details=f"Logged interaction type {db_interaction.interaction_type} with doctor {doctor.first_name} {doctor.last_name}"
    )
    db.add(log)
    db.commit()
    
    return db_interaction

@router.get("/{interaction_id}", response_model=InteractionDetailOut)
def get_interaction(
    interaction_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = check_any
):
    interaction = db.query(Interaction).filter(Interaction.id == interaction_id).first()
    if not interaction:
        raise HTTPException(status_code=404, detail="Interaction log not found")
    return interaction

@router.put("/{interaction_id}", response_model=InteractionOut)
def update_interaction(
    interaction_id: UUID,
    interaction_in: InteractionUpdate,
    db: Session = Depends(get_db),
    current_user: User = check_any
):
    interaction = db.query(Interaction).filter(Interaction.id == interaction_id).first()
    if not interaction:
        raise HTTPException(status_code=404, detail="Interaction log not found")
        
    # Check ownership: sales reps can only edit their own interactions
    if current_user.role == UserRole.SALES_REP and interaction.user_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You can only edit interaction logs you created."
        )
        
    update_data = interaction_in.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(interaction, field, value)
        
    db.commit()
    db.refresh(interaction)
    
    # Audit logging
    log = ActivityLog(
        user_id=current_user.id,
        action="update_interaction",
        details=f"Updated interaction ID: {interaction_id}"
    )
    db.add(log)
    db.commit()
    
    return interaction

@router.delete("/{interaction_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_interaction(
    interaction_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = check_any
):
    interaction = db.query(Interaction).filter(Interaction.id == interaction_id).first()
    if not interaction:
        raise HTTPException(status_code=404, detail="Interaction log not found")
        
    # Check ownership
    if current_user.role == UserRole.SALES_REP and interaction.user_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You can only delete interaction logs you created."
        )
        
    db.delete(interaction)
    db.commit()
    
    # Audit logging
    log = ActivityLog(
        user_id=current_user.id,
        action="delete_interaction",
        details=f"Deleted interaction ID: {interaction_id}"
    )
    db.add(log)
    db.commit()
    return None
