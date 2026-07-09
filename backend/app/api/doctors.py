from typing import List, Optional
from uuid import UUID
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.api.deps import get_current_user, RoleChecker
from app.models.user import User, UserRole
from app.models.doctor import Doctor
from app.models.activity_log import ActivityLog
from app.schemas.doctor import DoctorCreate, DoctorUpdate, DoctorOut

router = APIRouter()

# Role checkers
check_admin = Depends(RoleChecker([UserRole.ADMIN]))
check_any = Depends(get_current_user)

@router.get("/", response_model=List[DoctorOut])
def get_doctors(
    specialty: Optional[str] = None,
    territory: Optional[str] = None,
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db),
    current_user: User = check_any
):
    query = db.query(Doctor)
    if specialty:
        query = query.filter(Doctor.specialty.ilike(f"%{specialty}%"))
    if territory:
        query = query.filter(Doctor.territory.ilike(f"%{territory}%"))
    return query.offset(skip).limit(limit).all()

@router.post("/", response_model=DoctorOut, status_code=status.HTTP_201_CREATED)
def create_doctor(
    doctor_in: DoctorCreate,
    db: Session = Depends(get_db),
    current_user: User = check_admin
):
    existing = db.query(Doctor).filter(Doctor.email == doctor_in.email).first()
    if existing:
        raise HTTPException(status_code=400, detail="Doctor with this email already exists.")
        
    db_doctor = Doctor(**doctor_in.model_dump())
    db.add(db_doctor)
    db.commit()
    db.refresh(db_doctor)
    
    # Audit logging
    log = ActivityLog(
        user_id=current_user.id,
        action="create_doctor",
        details=f"Created doctor: {db_doctor.first_name} {db_doctor.last_name} ({db_doctor.email})"
    )
    db.add(log)
    db.commit()
    
    return db_doctor

@router.get("/{doctor_id}", response_model=DoctorOut)
def get_doctor(
    doctor_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = check_any
):
    doctor = db.query(Doctor).filter(Doctor.id == doctor_id).first()
    if not doctor:
        raise HTTPException(status_code=404, detail="Doctor not found")
    return doctor

@router.put("/{doctor_id}", response_model=DoctorOut)
def update_doctor(
    doctor_id: UUID,
    doctor_in: DoctorUpdate,
    db: Session = Depends(get_db),
    current_user: User = check_admin
):
    doctor = db.query(Doctor).filter(Doctor.id == doctor_id).first()
    if not doctor:
        raise HTTPException(status_code=404, detail="Doctor not found")
        
    update_data = doctor_in.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(doctor, field, value)
        
    db.commit()
    db.refresh(doctor)
    
    # Audit logging
    log = ActivityLog(
        user_id=current_user.id,
        action="update_doctor",
        details=f"Updated doctor profile: {doctor.first_name} {doctor.last_name}"
    )
    db.add(log)
    db.commit()
    
    return doctor

@router.delete("/{doctor_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_doctor(
    doctor_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = check_admin
):
    doctor = db.query(Doctor).filter(Doctor.id == doctor_id).first()
    if not doctor:
        raise HTTPException(status_code=404, detail="Doctor not found")
        
    db.delete(doctor)
    db.commit()
    
    # Audit logging
    log = ActivityLog(
        user_id=current_user.id,
        action="delete_doctor",
        details=f"Deleted doctor ID: {doctor_id}"
    )
    db.add(log)
    db.commit()
    return None
