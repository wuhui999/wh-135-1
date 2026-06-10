from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import Optional
from database import get_db
from models import Schedule, Horse, RestPeriod, Course, User
from schemas import ScheduleCreate, ScheduleUpdate, ScheduleResponse
from auth import require_permission, get_current_user

router = APIRouter(prefix="/api/schedules", tags=["schedules"])


def _check_schedule_conflicts(db: Session, horse_id: int, date: datetime, start_time: str, end_time: str, exclude_id: Optional[int] = None):
    horse = db.query(Horse).filter(Horse.id == horse_id).first()
    if not horse:
        raise HTTPException(status_code=404, detail="马匹不存在")

    if horse.status != "available":
        raise HTTPException(status_code=400, detail=f"马匹状态为 {horse.status}，无法排课")

    resting = db.query(RestPeriod).filter(
        RestPeriod.horse_id == horse_id,
        RestPeriod.start_date <= date,
        RestPeriod.end_date >= date
    ).first()
    if resting:
        raise HTTPException(status_code=400, detail="马匹正在休息期内，无法排课")

    conflict_query = db.query(Schedule).filter(
        Schedule.horse_id == horse_id,
        Schedule.date == date,
        Schedule.status != "cancelled"
    )
    if exclude_id:
        conflict_query = conflict_query.filter(Schedule.id != exclude_id)

    existing = conflict_query.all()
    for s in existing:
        if not (end_time <= s.start_time or start_time >= s.end_time):
            raise HTTPException(status_code=400, detail="马匹在该时间段已有排课，时间冲突")


def _build_schedule_response(schedule: Schedule, db: Session) -> dict:
    course = db.query(Course).filter(Course.id == schedule.course_id).first()
    instructor = db.query(User).filter(User.id == schedule.instructor_id).first()
    horse = db.query(Horse).filter(Horse.id == schedule.horse_id).first()

    result = {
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
    return result


@router.post("", response_model=ScheduleResponse)
def create_schedule(
    schedule_data: ScheduleCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_permission("schedules", "create"))
):
    _check_schedule_conflicts(
        db, schedule_data.horse_id, schedule_data.date,
        schedule_data.start_time, schedule_data.end_time
    )

    instructor = db.query(User).filter(User.id == schedule_data.instructor_id).first()
    if not instructor:
        raise HTTPException(status_code=404, detail="教练不存在")
    course = db.query(Course).filter(Course.id == schedule_data.course_id).first()
    if not course:
        raise HTTPException(status_code=404, detail="课程不存在")

    schedule = Schedule(**schedule_data.model_dump())
    db.add(schedule)
    db.commit()
    db.refresh(schedule)

    resp = _build_schedule_response(schedule, db)
    return resp


@router.get("", response_model=list[ScheduleResponse])
def list_schedules(
    date: Optional[str] = None,
    course_id: Optional[int] = None,
    horse_id: Optional[int] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_permission("schedules", "list"))
):
    query = db.query(Schedule)
    if date:
        parsed = datetime.strptime(date, "%Y-%m-%d")
        query = query.filter(Schedule.date == parsed)
    if course_id:
        query = query.filter(Schedule.course_id == course_id)
    if horse_id:
        query = query.filter(Schedule.horse_id == horse_id)

    schedules = query.all()
    results = []
    for s in schedules:
        results.append(_build_schedule_response(s, db))
    return results


@router.get("/{schedule_id}", response_model=ScheduleResponse)
def get_schedule(
    schedule_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_permission("schedules", "get"))
):
    schedule = db.query(Schedule).filter(Schedule.id == schedule_id).first()
    if not schedule:
        raise HTTPException(status_code=404, detail="排课不存在")
    return _build_schedule_response(schedule, db)


@router.put("/{schedule_id}", response_model=ScheduleResponse)
def update_schedule(
    schedule_id: int,
    schedule_data: ScheduleUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_permission("schedules", "update"))
):
    schedule = db.query(Schedule).filter(Schedule.id == schedule_id).first()
    if not schedule:
        raise HTTPException(status_code=404, detail="排课不存在")

    update_data = schedule_data.model_dump(exclude_unset=True)

    horse_id = update_data.get("horse_id", schedule.horse_id)
    date = update_data.get("date", schedule.date)
    start_time = update_data.get("start_time", schedule.start_time)
    end_time = update_data.get("end_time", schedule.end_time)

    if horse_id != schedule.horse_id or date != schedule.date or start_time != schedule.start_time or end_time != schedule.end_time:
        _check_schedule_conflicts(db, horse_id, date, start_time, end_time, exclude_id=schedule_id)

    for key, value in update_data.items():
        setattr(schedule, key, value)

    db.commit()
    db.refresh(schedule)
    return _build_schedule_response(schedule, db)


@router.delete("/{schedule_id}")
def delete_schedule(
    schedule_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_permission("schedules", "delete"))
):
    schedule = db.query(Schedule).filter(Schedule.id == schedule_id).first()
    if not schedule:
        raise HTTPException(status_code=404, detail="排课不存在")
    db.delete(schedule)
    db.commit()
    return {"message": "排课已删除"}
