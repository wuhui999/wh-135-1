from datetime import datetime
from typing import Optional, List
from pydantic import BaseModel


class UserCreate(BaseModel):
    username: str
    password_hash: str
    role: str
    name: str
    phone: Optional[str] = None
    experience_level: Optional[str] = None


class UserUpdate(BaseModel):
    username: Optional[str] = None
    password_hash: Optional[str] = None
    role: Optional[str] = None
    name: Optional[str] = None
    phone: Optional[str] = None
    experience_level: Optional[str] = None


class UserResponse(BaseModel):
    id: int
    username: str
    role: str
    name: str
    phone: Optional[str]
    experience_level: Optional[str]
    token: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True


class LoginRequest(BaseModel):
    username: str
    password_hash: str


class HorseCreate(BaseModel):
    name: str
    breed: Optional[str] = None
    personality: Optional[str] = None
    level: str
    forbidden_rider_types: Optional[str] = None
    status: Optional[str] = "available"


class HorseUpdate(BaseModel):
    name: Optional[str] = None
    breed: Optional[str] = None
    personality: Optional[str] = None
    level: Optional[str] = None
    forbidden_rider_types: Optional[str] = None
    status: Optional[str] = None


class HealthRecordResponse(BaseModel):
    id: int
    horse_id: int
    record_date: datetime
    body_condition_score: Optional[int]
    weight: Optional[float]
    temperature: Optional[float]
    heart_rate: Optional[int]
    medication: Optional[str]
    notes: Optional[str]
    vet_name: Optional[str]

    class Config:
        from_attributes = True


class RestPeriodResponse(BaseModel):
    id: int
    horse_id: int
    start_date: datetime
    end_date: datetime
    reason: Optional[str]

    class Config:
        from_attributes = True


class MaintenanceResponse(BaseModel):
    id: int
    horse_id: int
    type: str
    last_date: Optional[datetime]
    next_due_date: Optional[datetime]
    status: str
    notes: Optional[str]
    created_at: datetime

    class Config:
        from_attributes = True


class HorseResponse(BaseModel):
    id: int
    name: str
    breed: Optional[str]
    personality: Optional[str]
    level: str
    forbidden_rider_types: Optional[str]
    status: str
    created_at: datetime
    health_records: List[HealthRecordResponse] = []
    rest_periods: List[RestPeriodResponse] = []
    maintenance_records: List[MaintenanceResponse] = []

    class Config:
        from_attributes = True


class HorseListResponse(BaseModel):
    id: int
    name: str
    breed: Optional[str]
    personality: Optional[str]
    level: str
    forbidden_rider_types: Optional[str]
    status: str
    created_at: datetime

    class Config:
        from_attributes = True


class HealthRecordCreate(BaseModel):
    horse_id: int
    record_date: datetime
    body_condition_score: Optional[int] = None
    weight: Optional[float] = None
    temperature: Optional[float] = None
    heart_rate: Optional[int] = None
    medication: Optional[str] = None
    notes: Optional[str] = None
    vet_name: Optional[str] = None


class HealthRecordUpdate(BaseModel):
    record_date: Optional[datetime] = None
    body_condition_score: Optional[int] = None
    weight: Optional[float] = None
    temperature: Optional[float] = None
    heart_rate: Optional[int] = None
    medication: Optional[str] = None
    notes: Optional[str] = None
    vet_name: Optional[str] = None


class RestPeriodCreate(BaseModel):
    start_date: datetime
    end_date: datetime
    reason: Optional[str] = None


class CourseCreate(BaseModel):
    name: str
    description: Optional[str] = None
    level: str
    duration_minutes: int
    max_participants: Optional[int] = 10


class CourseResponse(BaseModel):
    id: int
    name: str
    description: Optional[str]
    level: str
    duration_minutes: int
    max_participants: int

    class Config:
        from_attributes = True


class ScheduleCreate(BaseModel):
    course_id: int
    instructor_id: int
    horse_id: int
    date: datetime
    start_time: str
    end_time: str


class ScheduleUpdate(BaseModel):
    course_id: Optional[int] = None
    instructor_id: Optional[int] = None
    horse_id: Optional[int] = None
    date: Optional[datetime] = None
    start_time: Optional[str] = None
    end_time: Optional[str] = None
    status: Optional[str] = None


class ScheduleResponse(BaseModel):
    id: int
    course_id: int
    instructor_id: int
    horse_id: int
    date: datetime
    start_time: str
    end_time: str
    status: str
    created_at: datetime
    course: Optional[CourseResponse] = None
    instructor: Optional[UserResponse] = None
    horse: Optional[HorseListResponse] = None

    class Config:
        from_attributes = True


class BookingCreate(BaseModel):
    schedule_id: int
    member_id: int
    notes: Optional[str] = None


class BookingUpdate(BaseModel):
    status: Optional[str] = None
    schedule_id: Optional[int] = None
    notes: Optional[str] = None


class BookingResponse(BaseModel):
    id: int
    schedule_id: int
    member_id: int
    booking_date: datetime
    status: str
    notes: Optional[str]
    created_at: datetime
    schedule: Optional[ScheduleResponse] = None
    member: Optional[UserResponse] = None

    class Config:
        from_attributes = True


class MaintenanceCreate(BaseModel):
    horse_id: int
    type: str
    last_date: Optional[datetime] = None
    next_due_date: Optional[datetime] = None
    status: Optional[str] = "pending"
    notes: Optional[str] = None


class MaintenanceUpdate(BaseModel):
    type: Optional[str] = None
    last_date: Optional[datetime] = None
    next_due_date: Optional[datetime] = None
    status: Optional[str] = None
    notes: Optional[str] = None
