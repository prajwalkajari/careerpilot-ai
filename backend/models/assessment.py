
from sqlalchemy import (
    Column,
    Integer,
    String,
    ForeignKey,
    TIMESTAMP,
    text
)
from sqlalchemy.dialects.mysql import JSON
from database import Base


class CareerAssessment(Base):
    __tablename__ = "career_assessments"

    id = Column(
        Integer,
        primary_key=True,
        autoincrement=True
    )

    user_id = Column(
        Integer,
        ForeignKey("users.id", ondelete="CASCADE"),
        unique=True,
        nullable=False,
        index=True
    )

    education_level = Column(String(100), nullable=True)
    branch = Column(String(100), nullable=True)
    graduation_year = Column(Integer, nullable=True)

    interests = Column(JSON, nullable=True)
    skills = Column(JSON, nullable=True)
    strengths = Column(JSON, nullable=True)
    work_preferences = Column(JSON, nullable=True)

    career_goals = Column(String(255), nullable=True)
    learning_hours_per_week = Column(Integer, nullable=True)
    budget_range = Column(String(100), nullable=True)

    created_at = Column(
        TIMESTAMP,
        server_default=text("CURRENT_TIMESTAMP"),
        nullable=False
    )

    updated_at = Column(
        TIMESTAMP,
        server_default=text("CURRENT_TIMESTAMP"),
        onupdate=text("CURRENT_TIMESTAMP"),
        nullable=False
    )
