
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


class CareerRoadmap(Base):
    __tablename__ = "career_roadmaps"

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

    target_career = Column(
        String(150),
        nullable=False
    )

    duration_days = Column(
        Integer,
        default=90,
        nullable=False
    )

    roadmap_data = Column(
        JSON,
        nullable=False
    )

    completed_tasks = Column(
        Integer,
        default=0,
        nullable=False
    )

    total_tasks = Column(
        Integer,
        default=0,
        nullable=False
    )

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
