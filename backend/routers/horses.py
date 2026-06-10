from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import Optional
from database import get_db
from models import Horse, User
from schemas import HorseCreate, HorseUpdate, HorseResponse, HorseListResponse
from auth import require_permission, get_current_user

router = APIRouter(prefix="/api/horses", tags=["horses"])


@router.post("", response_model=HorseListResponse)
def create_horse(
    horse_data: HorseCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_permission("horses", "create"))
):
    horse = Horse(**horse_data.model_dump())
    db.add(horse)
    db.commit()
    db.refresh(horse)
    return horse


@router.get("", response_model=list[HorseListResponse])
def list_horses(
    status: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_permission("horses", "list"))
):
    query = db.query(Horse)
    if status:
        query = query.filter(Horse.status == status)
    return query.all()


@router.get("/{horse_id}", response_model=HorseResponse)
def get_horse(
    horse_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_permission("horses", "get"))
):
    horse = db.query(Horse).filter(Horse.id == horse_id).first()
    if not horse:
        raise HTTPException(status_code=404, detail="马匹不存在")
    return horse


@router.put("/{horse_id}", response_model=HorseListResponse)
def update_horse(
    horse_id: int,
    horse_data: HorseUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_permission("horses", "update"))
):
    horse = db.query(Horse).filter(Horse.id == horse_id).first()
    if not horse:
        raise HTTPException(status_code=404, detail="马匹不存在")
    update_data = horse_data.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(horse, key, value)
    db.commit()
    db.refresh(horse)
    return horse


@router.delete("/{horse_id}")
def delete_horse(
    horse_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_permission("horses", "delete"))
):
    horse = db.query(Horse).filter(Horse.id == horse_id).first()
    if not horse:
        raise HTTPException(status_code=404, detail="马匹不存在")
    db.delete(horse)
    db.commit()
    return {"message": "马匹已删除"}
