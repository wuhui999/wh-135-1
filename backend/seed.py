from datetime import datetime, timedelta
from sqlalchemy.orm import Session
from models import User, Horse, HealthRecord, RestPeriod, Course, Schedule, Booking, Maintenance


def seed_data(db: Session):
    if db.query(User).first():
        return

    today = datetime.utcnow().date()
    today_dt = datetime.combine(today, datetime.min.time())

    admin = User(
        username="admin", password_hash="admin123", role="admin",
        name="管理员", phone="13800000001"
    )
    instructor = User(
        username="instructor_zhang", password_hash="inst123", role="instructor",
        name="张教练", phone="13800000002"
    )
    groom = User(
        username="groom_li", password_hash="groom123", role="groom",
        name="李马工", phone="13800000003"
    )
    member_beginner = User(
        username="member_wang", password_hash="mem123", role="member",
        name="王学员", phone="13800000004", experience_level="beginner"
    )
    member_advanced = User(
        username="member_zhao", password_hash="mem456", role="member",
        name="赵学员", phone="13800000005", experience_level="advanced"
    )
    db.add_all([admin, instructor, groom, member_beginner, member_advanced])
    db.commit()

    horse_a = Horse(
        name="烈焰", breed="纯血马", personality="活泼好动，速度快",
        level="A", forbidden_rider_types="beginner", status="available"
    )
    horse_b = Horse(
        name="风暴", breed="温血马", personality="稳定可靠，适合教学",
        level="B", forbidden_rider_types="beginner", status="available"
    )
    horse_c1 = Horse(
        name="小白", breed="蒙古马", personality="温顺乖巧，初学者友好",
        level="C", forbidden_rider_types="", status="available"
    )
    horse_c2 = Horse(
        name="雪花", breed="矮马", personality="安静温和，适合儿童",
        level="C", forbidden_rider_types="advanced", status="resting"
    )
    horse_a2 = Horse(
        name="黑风", breed="安达卢西亚马", personality="高贵优雅，需要经验丰富的骑手",
        level="A", forbidden_rider_types="beginner,intermediate", status="available"
    )
    db.add_all([horse_a, horse_b, horse_c1, horse_c2, horse_a2])
    db.commit()

    health_records = [
        HealthRecord(
            horse_id=horse_a.id, record_date=today_dt - timedelta(days=7),
            body_condition_score=6, weight=520, temperature=37.8, heart_rate=36,
            medication="无", notes="状态良好", vet_name="陈兽医"
        ),
        HealthRecord(
            horse_id=horse_b.id, record_date=today_dt - timedelta(days=5),
            body_condition_score=7, weight=580, temperature=37.6, heart_rate=34,
            medication="关节保健品", notes="轻微关节磨损", vet_name="陈兽医"
        ),
        HealthRecord(
            horse_id=horse_c1.id, record_date=today_dt - timedelta(days=3),
            body_condition_score=8, weight=350, temperature=37.5, heart_rate=32,
            medication="无", notes="非常健康", vet_name="陈兽医"
        ),
        HealthRecord(
            horse_id=horse_c2.id, record_date=today_dt - timedelta(days=1),
            body_condition_score=5, weight=280, temperature=38.2, heart_rate=40,
            medication="抗生素", notes="轻微感冒，需休息观察", vet_name="刘兽医"
        ),
        HealthRecord(
            horse_id=horse_a2.id, record_date=today_dt - timedelta(days=4),
            body_condition_score=7, weight=540, temperature=37.7, heart_rate=35,
            medication="无", notes="状态优秀", vet_name="陈兽医"
        ),
    ]
    db.add_all(health_records)
    db.commit()

    rest_period = RestPeriod(
        horse_id=horse_c2.id,
        start_date=today_dt - timedelta(days=1),
        end_date=today_dt + timedelta(days=6),
        reason="感冒康复中，需休息一周"
    )
    db.add(rest_period)
    db.commit()

    course_beginner = Course(
        name="马术入门课", description="适合零基础学员，学习基本骑乘姿势和控马技巧",
        level="beginner", duration_minutes=60, max_participants=6
    )
    course_intermediate = Course(
        name="马术进阶课", description="提升骑术水平，学习跳跃和盛装舞步基础",
        level="intermediate", duration_minutes=90, max_participants=4
    )
    course_advanced = Course(
        name="高级马术课", description="专业马术训练，障碍赛和盛装舞步高级技巧",
        level="advanced", duration_minutes=120, max_participants=3
    )
    db.add_all([course_beginner, course_intermediate, course_advanced])
    db.commit()

    tomorrow = datetime.combine(today + timedelta(days=1), datetime.min.time())
    day_after = datetime.combine(today + timedelta(days=2), datetime.min.time())

    schedule1 = Schedule(
        course_id=course_beginner.id, instructor_id=instructor.id,
        horse_id=horse_c1.id, date=tomorrow,
        start_time="09:00", end_time="10:00", status="available"
    )
    schedule2 = Schedule(
        course_id=course_intermediate.id, instructor_id=instructor.id,
        horse_id=horse_b.id, date=tomorrow,
        start_time="10:30", end_time="12:00", status="available"
    )
    schedule3 = Schedule(
        course_id=course_advanced.id, instructor_id=instructor.id,
        horse_id=horse_a.id, date=day_after,
        start_time="09:00", end_time="11:00", status="available"
    )
    schedule4 = Schedule(
        course_id=course_beginner.id, instructor_id=instructor.id,
        horse_id=horse_c1.id, date=day_after,
        start_time="14:00", end_time="15:00", status="booked"
    )
    db.add_all([schedule1, schedule2, schedule3, schedule4])
    db.commit()

    booking1 = Booking(
        schedule_id=schedule4.id, member_id=member_beginner.id,
        booking_date=today_dt, status="confirmed",
        notes="第一次正式上课"
    )
    db.add(booking1)
    db.commit()

    maintenance_records = [
        Maintenance(
            horse_id=horse_a.id, type="horseshoe",
            last_date=today_dt - timedelta(days=35),
            next_due_date=today_dt - timedelta(days=5),
            status="pending", notes="需要更换蹄铁"
        ),
        Maintenance(
            horse_id=horse_b.id, type="deworming",
            last_date=today_dt - timedelta(days=80),
            next_due_date=today_dt + timedelta(days=10),
            status="pending", notes="定期驱虫"
        ),
        Maintenance(
            horse_id=horse_c1.id, type="vaccine",
            last_date=today_dt - timedelta(days=180),
            next_due_date=today_dt + timedelta(days=5),
            status="pending", notes="年度疫苗接种"
        ),
        Maintenance(
            horse_id=horse_c2.id, type="vaccine",
            last_date=today_dt - timedelta(days=200),
            next_due_date=today_dt - timedelta(days=10),
            status="overdue", notes="疫苗已过期，需尽快接种"
        ),
        Maintenance(
            horse_id=horse_a2.id, type="horseshoe",
            last_date=today_dt - timedelta(days=20),
            next_due_date=today_dt + timedelta(days=25),
            status="completed", notes="蹄铁状态良好"
        ),
    ]
    db.add_all(maintenance_records)
    db.commit()

    print("种子数据已成功创建")
