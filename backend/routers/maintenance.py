from datetime import datetime, timedelta
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import Optional
from database import get_db
from models import Maintenance, Horse, User
from schemas import MaintenanceCreate, MaintenanceUpdate, MaintenanceResponse
from auth import require_permission

router = APIRouter(prefix="/api/maintenance", tags=["maintenance"])


@router.post("", response_model=MaintenanceResponse)
def create_maintenance(
    data: MaintenanceCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_permission("maintenance", "create"))
):
    horse = db.query(Horse).filter(Horse.id == data.horse_id).first()
    if not horse:
        raise HTTPException(status_code=404, detail="马匹不存在")
    record = Maintenance(**data.model_dump())
    db.add(record)
    db.commit()
    db.refresh(record)
    return record


@router.get("/due", response_model=list[MaintenanceResponse])
def get_due_maintenance(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_permission("maintenance", "due"))
):
    today = datetime.utcnow().date()
    upcoming = today + timedelta(days=7)

    records = db.query(Maintenance).filter(
        Maintenance.next_due_date != None,
        Maintenance.status != "completed"
    ).all()

    results = []
    for r in records:
        due_date = r.next_due_date.date() if isinstance(r.next_due_date, datetime) else r.next_due_date
        if due_date < today:
            r.status = "overdue"
            results.append(r)
        elif due_date <= upcoming:
            if r.status != "completed":
                results.append(r)

    db.commit()
    return results


@router.get("", response_model=list[MaintenanceResponse])
def list_maintenance(
    horse_id: Optional[int] = None,
    type: Optional[str] = None,
    status: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_permission("maintenance", "list"))
):
    query = db.query(Maintenance)
    if horse_id:
        query = query.filter(Maintenance.horse_id == horse_id)
    if type:
        query = query.filter(Maintenance.type == type)
    if status:
        query = query.filter(Maintenance.status == status)
    return query.all()


@router.get("/{record_id}", response_model=MaintenanceResponse)
def get_maintenance(
    record_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_permission("maintenance", "get"))
):
    record = db.query(Maintenance).filter(Maintenance.id == record_id).first()
    if not record:
        raise HTTPException(status_code=404, detail="维护记录不存在")
    return record


@router.put("/{record_id}", response_model=MaintenanceResponse)
def update_maintenance(
    record_id: int,
    data: MaintenanceUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_permission("maintenance", "update"))
):
    record = db.query(Maintenance).filter(Maintenance.id == record_id).first()
    if not record:
        raise HTTPException(status_code=404, detail="维护记录不存在")
    update_data = data.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(record, key, value)
    db.commit()
    db.refresh(record)
    return record
