from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import Optional
from database import get_db
from models import Booking, Schedule, Horse, RestPeriod, User
from schemas import BookingCreate, BookingUpdate, BookingResponse
from auth import require_permission, get_current_user

router = APIRouter(prefix="/api/bookings", tags=["bookings"])

EXPERIENCE_MAP = {"beginner": 1, "intermediate": 2, "advanced": 3}
HORSE_LEVEL_MAP = {"C": 1, "B": 2, "A": 3}


def _validate_rider_match(db: Session, schedule_id: int, member_id: int):
    schedule = db.query(Schedule).filter(Schedule.id == schedule_id).first()
    if not schedule:
        raise HTTPException(status_code=404, detail="排课不存在")

    if schedule.status != "available":
        raise HTTPException(status_code=400, detail="该排课不可预订，当前状态为: " + schedule.status)

    horse = db.query(Horse).filter(Horse.id == schedule.horse_id).first()
    if not horse:
        raise HTTPException(status_code=404, detail="马匹不存在")

    resting = db.query(RestPeriod).filter(
        RestPeriod.horse_id == horse.id,
        RestPeriod.start_date <= schedule.date,
        RestPeriod.end_date >= schedule.date
    ).first()
    if resting:
        raise HTTPException(status_code=400, detail="马匹正在休息期内，无法预订")

    member = db.query(User).filter(User.id == member_id).first()
    if not member:
        raise HTTPException(status_code=404, detail="会员不存在")

    if not member.experience_level:
        raise HTTPException(status_code=400, detail="会员未设置经验等级")

    rider_level = EXPERIENCE_MAP.get(member.experience_level, 0)
    horse_req = HORSE_LEVEL_MAP.get(horse.level, 0)

    if rider_level < horse_req:
        raise HTTPException(status_code=400, detail="骑手经验等级不满足马匹要求")

    if horse.forbidden_rider_types:
        forbidden_list = [t.strip() for t in horse.forbidden_rider_types.split(",")]
        if member.experience_level in forbidden_list:
            raise HTTPException(status_code=400, detail=f"该马匹禁止 {member.experience_level} 等级的骑手骑行")

    return schedule, horse, member


def _build_booking_response(booking: Booking, db: Session) -> dict:
    schedule = db.query(Schedule).filter(Schedule.id == booking.schedule_id).first()
    member = db.query(User).filter(User.id == booking.member_id).first()

    schedule_detail = None
    if schedule:
        course = schedule.course
        instructor = schedule.instructor
        horse = schedule.horse
        schedule_detail = {
            "id": schedule.id,
            "course_id": schedule.course_id,
            "instructor_id": schedule.instructor_id,
            "horse_id": schedule.horse_id,
            "date": schedule.date,
            "start_time": schedule.start_time,
            "end_time": schedule.end_time,
            "status": schedule.status,
            "created_at": schedule.created_at,
            "course": course,
            "instructor": instructor,
            "horse": horse,
        }

    result = {
        "id": booking.id,
        "schedule_id": booking.schedule_id,
        "member_id": booking.member_id,
        "booking_date": booking.booking_date,
        "status": booking.status,
        "notes": booking.notes,
        "created_at": booking.created_at,
        "schedule": schedule_detail,
        "member": member,
    }
    return result


@router.post("", response_model=BookingResponse)
def create_booking(
    booking_data: BookingCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_permission("bookings", "create"))
):
    if current_user.role == "member" and booking_data.member_id != current_user.id:
        raise HTTPException(status_code=403, detail="会员只能为自己预约")

    schedule, horse, member = _validate_rider_match(
        db, booking_data.schedule_id, booking_data.member_id
    )

    booking = Booking(
        schedule_id=booking_data.schedule_id,
        member_id=booking_data.member_id,
        notes=booking_data.notes,
    )
    db.add(booking)

    schedule.status = "booked"
    db.commit()
    db.refresh(booking)

    return _build_booking_response(booking, db)


@router.get("", response_model=list[BookingResponse])
def list_bookings(
    member_id: Optional[int] = None,
    schedule_id: Optional[int] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_permission("bookings", "list"))
):
    query = db.query(Booking)
    if current_user.role == "member":
        query = query.filter(Booking.member_id == current_user.id)
    elif member_id:
        query = query.filter(Booking.member_id == member_id)
    if schedule_id:
        query = query.filter(Booking.schedule_id == schedule_id)

    bookings = query.all()
    results = []
    for b in bookings:
        results.append(_build_booking_response(b, db))
    return results


@router.get("/{booking_id}", response_model=BookingResponse)
def get_booking(
    booking_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_permission("bookings", "get"))
):
    booking = db.query(Booking).filter(Booking.id == booking_id).first()
    if not booking:
        raise HTTPException(status_code=404, detail="预订不存在")
    if current_user.role == "member" and booking.member_id != current_user.id:
        raise HTTPException(status_code=403, detail="无权查看他人的预约")
    return _build_booking_response(booking, db)


@router.put("/{booking_id}", response_model=BookingResponse)
def update_booking(
    booking_id: int,
    booking_data: BookingUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_permission("bookings", "update"))
):
    booking = db.query(Booking).filter(Booking.id == booking_id).first()
    if not booking:
        raise HTTPException(status_code=404, detail="预订不存在")
    if current_user.role == "member" and booking.member_id != current_user.id:
        raise HTTPException(status_code=403, detail="无权修改他人的预约")

    update_data = booking_data.model_dump(exclude_unset=True)

    if update_data.get("status") == "cancelled":
        schedule = db.query(Schedule).filter(Schedule.id == booking.schedule_id).first()
        if schedule:
            schedule.status = "available"

    if "schedule_id" in update_data and update_data["schedule_id"] != booking.schedule_id:
        _validate_rider_match(
            db, update_data["schedule_id"], booking.member_id
        )

        old_schedule = db.query(Schedule).filter(Schedule.id == booking.schedule_id).first()
        if old_schedule:
            old_schedule.status = "available"

        new_schedule = db.query(Schedule).filter(Schedule.id == update_data["schedule_id"]).first()
        if new_schedule:
            new_schedule.status = "booked"

    for key, value in update_data.items():
        setattr(booking, key, value)

    db.commit()
    db.refresh(booking)
    return _build_booking_response(booking, db)


@router.delete("/{booking_id}")
def delete_booking(booking_id: int, db: Session = Depends(get_db)):
    booking = db.query(Booking).filter(Booking.id == booking_id).first()
    if not booking:
        raise HTTPException(status_code=404, detail="预订不存在")

    schedule = db.query(Schedule).filter(Schedule.id == booking.schedule_id).first()
    if schedule:
        schedule.status = "available"

    db.delete(booking)
    db.commit()
    return {"message": "预订已删除，排课已释放"}
