from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import Optional
from database import get_db
from models import HealthRecord, RestPeriod, Horse, User
from schemas import (
    HealthRecordCreate, HealthRecordUpdate, HealthRecordResponse,
    RestPeriodCreate, RestPeriodResponse
)
from auth import require_permission, get_current_user

router = APIRouter(prefix="/api/health", tags=["health"])


@router.post("", response_model=HealthRecordResponse)
def create_health_record(
    record_data: HealthRecordCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_permission("health", "create"))
):
    horse = db.query(Horse).filter(Horse.id == record_data.horse_id).first()
    if not horse:
        raise HTTPException(status_code=404, detail="马匹不存在")
    record = HealthRecord(**record_data.model_dump())
    db.add(record)
    db.commit()
    db.refresh(record)
    return record


@router.get("", response_model=list[HealthRecordResponse])
def list_health_records(
    horse_id: Optional[int] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_permission("health", "list"))
):
    query = db.query(HealthRecord)
    if horse_id:
        query = query.filter(HealthRecord.horse_id == horse_id)
    return query.all()


@router.get("/{record_id}", response_model=HealthRecordResponse)
def get_health_record(
    record_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_permission("health", "get"))
):
    record = db.query(HealthRecord).filter(HealthRecord.id == record_id).first()
    if not record:
        raise HTTPException(status_code=404, detail="健康记录不存在")
    return record


@router.put("/{record_id}", response_model=HealthRecordResponse)
def update_health_record(
    record_id: int,
    record_data: HealthRecordUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_permission("health", "update"))
):
    record = db.query(HealthRecord).filter(HealthRecord.id == record_id).first()
    if not record:
        raise HTTPException(status_code=404, detail="健康记录不存在")
    update_data = record_data.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(record, key, value)
    db.commit()
    db.refresh(record)
    return record


@router.post("/{record_id}/rest", response_model=RestPeriodResponse)
def set_rest_period(
    record_id: int,
    rest_data: RestPeriodCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_permission("health", "rest"))
):
    record = db.query(HealthRecord).filter(HealthRecord.id == record_id).first()
    if not record:
        raise HTTPException(status_code=404, detail="健康记录不存在")

    rest_period = RestPeriod(
        horse_id=record.horse_id,
        start_date=rest_data.start_date,
        end_date=rest_data.end_date,
        reason=rest_data.reason
    )
    db.add(rest_period)

    horse = db.query(Horse).filter(Horse.id == record.horse_id).first()
    if horse:
        horse.status = "resting"

    db.commit()
    db.refresh(rest_period)
    return rest_period
