from datetime import datetime
from sqlalchemy import Column, Integer, String, Float, DateTime, ForeignKey, Text
from sqlalchemy.orm import relationship
from database import Base


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    username = Column(String(50), unique=True, index=True, nullable=False)
    password_hash = Column(String(255), nullable=False)
    role = Column(String(20), nullable=False)
    name = Column(String(100), nullable=False)
    phone = Column(String(20))
    experience_level = Column(String(20))
    token = Column(String(255), unique=True, index=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    bookings = relationship("Booking", back_populates="member")


class Horse(Base):
    __tablename__ = "horses"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False)
    breed = Column(String(100))
    personality = Column(String(255))
    level = Column(String(1), nullable=False)
    forbidden_rider_types = Column(String(255))
    status = Column(String(20), default="available")
    created_at = Column(DateTime, default=datetime.utcnow)

    health_records = relationship("HealthRecord", back_populates="horse")
    rest_periods = relationship("RestPeriod", back_populates="horse")
    maintenance_records = relationship("Maintenance", back_populates="horse")
    schedules = relationship("Schedule", back_populates="horse")


class HealthRecord(Base):
    __tablename__ = "health_records"

    id = Column(Integer, primary_key=True, index=True)
    horse_id = Column(Integer, ForeignKey("horses.id"), nullable=False)
    record_date = Column(DateTime, nullable=False)
    body_condition_score = Column(Integer)
    weight = Column(Float)
    temperature = Column(Float)
    heart_rate = Column(Integer)
    medication = Column(String(255))
    notes = Column(Text)
    vet_name = Column(String(100))

    horse = relationship("Horse", back_populates="health_records")


class RestPeriod(Base):
    __tablename__ = "rest_periods"

    id = Column(Integer, primary_key=True, index=True)
    horse_id = Column(Integer, ForeignKey("horses.id"), nullable=False)
    start_date = Column(DateTime, nullable=False)
    end_date = Column(DateTime, nullable=False)
    reason = Column(String(255))

    horse = relationship("Horse", back_populates="rest_periods")


class Course(Base):
    __tablename__ = "courses"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False)
    description = Column(Text)
    level = Column(String(20), nullable=False)
    duration_minutes = Column(Integer, nullable=False)
    max_participants = Column(Integer, default=10)

    schedules = relationship("Schedule", back_populates="course")


class Schedule(Base):
    __tablename__ = "schedules"

    id = Column(Integer, primary_key=True, index=True)
    course_id = Column(Integer, ForeignKey("courses.id"), nullable=False)
    instructor_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    horse_id = Column(Integer, ForeignKey("horses.id"), nullable=False)
    date = Column(DateTime, nullable=False)
    start_time = Column(String(10), nullable=False)
    end_time = Column(String(10), nullable=False)
    status = Column(String(20), default="available")
    created_at = Column(DateTime, default=datetime.utcnow)

    course = relationship("Course", back_populates="schedules")
    instructor = relationship("User")
    horse = relationship("Horse", back_populates="schedules")
    bookings = relationship("Booking", back_populates="schedule")


class Booking(Base):
    __tablename__ = "bookings"

    id = Column(Integer, primary_key=True, index=True)
    schedule_id = Column(Integer, ForeignKey("schedules.id"), nullable=False)
    member_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    booking_date = Column(DateTime, default=datetime.utcnow)
    status = Column(String(20), default="confirmed")
    notes = Column(Text)
    created_at = Column(DateTime, default=datetime.utcnow)

    schedule = relationship("Schedule", back_populates="bookings")
    member = relationship("User", back_populates="bookings")


class Maintenance(Base):
    __tablename__ = "maintenance"

    id = Column(Integer, primary_key=True, index=True)
    horse_id = Column(Integer, ForeignKey("horses.id"), nullable=False)
    type = Column(String(20), nullable=False)
    last_date = Column(DateTime)
    next_due_date = Column(DateTime)
    status = Column(String(20), default="pending")
    notes = Column(Text)
    created_at = Column(DateTime, default=datetime.utcnow)

    horse = relationship("Horse", back_populates="maintenance_records")
