from typing import List, Optional
from uuid import UUID
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.api.deps import get_current_user, RoleChecker
from app.models.user import User, UserRole
from app.models.product import Product
from app.models.activity_log import ActivityLog
from app.schemas.product import ProductCreate, ProductUpdate, ProductOut

router = APIRouter()

check_admin = Depends(RoleChecker([UserRole.ADMIN]))
check_any = Depends(get_current_user)

@router.get("/", response_model=List[ProductOut])
def get_products(
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db),
    current_user: User = check_any
):
    return db.query(Product).offset(skip).limit(limit).all()

@router.post("/", response_model=ProductOut, status_code=status.HTTP_201_CREATED)
def create_product(
    product_in: ProductCreate,
    db: Session = Depends(get_db),
    current_user: User = check_admin
):
    existing = db.query(Product).filter(Product.name == product_in.name).first()
    if existing:
        raise HTTPException(status_code=400, detail="Product with this name already exists.")
        
    db_product = Product(**product_in.model_dump())
    db.add(db_product)
    db.commit()
    db.refresh(db_product)
    
    # Audit logging
    log = ActivityLog(
        user_id=current_user.id,
        action="create_product",
        details=f"Created product: {db_product.name}"
    )
    db.add(log)
    db.commit()
    
    return db_product

@router.get("/{product_id}", response_model=ProductOut)
def get_product(
    product_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = check_any
):
    product = db.query(Product).filter(Product.id == product_id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    return product

@router.put("/{product_id}", response_model=ProductOut)
def update_product(
    product_id: UUID,
    product_in: ProductUpdate,
    db: Session = Depends(get_db),
    current_user: User = check_admin
):
    product = db.query(Product).filter(Product.id == product_id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
        
    update_data = product_in.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(product, field, value)
        
    db.commit()
    db.refresh(product)
    
    # Audit logging
    log = ActivityLog(
        user_id=current_user.id,
        action="update_product",
        details=f"Updated product details: {product.name}"
    )
    db.add(log)
    db.commit()
    
    return product

@router.delete("/{product_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_product(
    product_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = check_admin
):
    product = db.query(Product).filter(Product.id == product_id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
        
    db.delete(product)
    db.commit()
    
    # Audit logging
    log = ActivityLog(
        user_id=current_user.id,
        action="delete_product",
        details=f"Deleted product: {product.name}"
    )
    db.add(log)
    db.commit()
    return None
