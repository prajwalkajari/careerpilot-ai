
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session
from pydantic import BaseModel, Field, validator
from typing import List, Optional
import os
import jwt

from database import get_db
from models.user import User
from models.assessment import CareerAssessment


router = APIRouter(
    prefix="/api/assessment",
    tags=["Career DNA Assessment"]
)

security = HTTPBearer()

INVALID_VALUES = {
    "string",
    "null",
    "none",
    "undefined",
    "n/a"
}


# ==========================================
# ASSESSMENT REQUEST SCHEMA
# ==========================================

class AssessmentRequest(BaseModel):

    education_level: Optional[str] = None
    branch: Optional[str] = None

    graduation_year: Optional[int] = Field(
        default=None,
        ge=2020,
        le=2100
    )

    interests: List[str] = Field(default_factory=list)
    skills: List[str] = Field(default_factory=list)
    strengths: List[str] = Field(default_factory=list)
    work_preferences: List[str] = Field(default_factory=list)

    career_goals: Optional[str] = None

    learning_hours_per_week: Optional[int] = Field(
        default=None,
        ge=0,
        le=80
    )

    budget_range: Optional[str] = None

    # Validate normal text fields
    @validator(
        "education_level",
        "branch",
        "career_goals",
        "budget_range",
        pre=True
    )
    def validate_text_fields(cls, value, values):

        if value is None:
            return None

        if not isinstance(value, str):
            raise ValueError("Please provide valid text.")

        value = value.strip()

        if not value:
            return None

        if value.lower() in INVALID_VALUES:
            raise ValueError(
                "Placeholder values are not allowed."
            )

        return value

    # Validate list fields
    @validator(
        "interests",
        "skills",
        "strengths",
        "work_preferences",
        pre=True
    )
    def validate_list_fields(cls, items, values):

        if items is None:
            return []

        if not isinstance(items, list):
            raise ValueError(
                "Please provide a valid list."
            )

        cleaned = []

        for item in items:

            if not isinstance(item, str):
                raise ValueError(
                    "Every item must be valid text."
                )

            item = item.strip()

            if not item:
                continue

            if item.lower() in INVALID_VALUES:
                raise ValueError(
                    "Placeholder values are not allowed."
                )

            cleaned.append(item)

        return cleaned


# ==========================================
# AUTHENTICATION
# ==========================================

def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security),
    db: Session = Depends(get_db)
):

    secret_key = os.getenv("JWT_SECRET_KEY")
    algorithm = os.getenv("JWT_ALGORITHM", "HS256")

    if not secret_key:
        raise HTTPException(
            status_code=500,
            detail="Authentication configuration error."
        )

    try:

        payload = jwt.decode(
            credentials.credentials,
            secret_key,
            algorithms=[algorithm]
        )

        user_id = int(payload["sub"])

    except (
        jwt.InvalidTokenError,
        KeyError,
        ValueError,
        TypeError
    ):

        raise HTTPException(
            status_code=401,
            detail="Invalid or expired access token."
        )

    user = db.query(User).filter(
        User.id == user_id
    ).first()

    if not user or not user.is_active:

        raise HTTPException(
            status_code=401,
            detail="User account not found or inactive."
        )

    return user


# ==========================================
# CONVERT ASSESSMENT TO DICTIONARY
# ==========================================

def assessment_to_dict(assessment):

    return {
        "id": assessment.id,
        "user_id": assessment.user_id,
        "education_level": assessment.education_level,
        "branch": assessment.branch,
        "graduation_year": assessment.graduation_year,
        "interests": assessment.interests or [],
        "skills": assessment.skills or [],
        "strengths": assessment.strengths or [],
        "work_preferences": assessment.work_preferences or [],
        "career_goals": assessment.career_goals,
        "learning_hours_per_week": (
            assessment.learning_hours_per_week
        ),
        "budget_range": assessment.budget_range,
        "created_at": assessment.created_at,
        "updated_at": assessment.updated_at
    }


# ==========================================
# SAVE OR UPDATE ASSESSMENT
# ==========================================

@router.post("/", status_code=status.HTTP_200_OK)
def save_assessment(
    data: AssessmentRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):

    try:

        assessment = db.query(CareerAssessment).filter(
            CareerAssessment.user_id == current_user.id
        ).first()

        if assessment is None:

            assessment = CareerAssessment(
                user_id=current_user.id
            )

            db.add(assessment)

        assessment.education_level = data.education_level
        assessment.branch = data.branch
        assessment.graduation_year = data.graduation_year

        assessment.interests = data.interests
        assessment.skills = data.skills
        assessment.strengths = data.strengths
        assessment.work_preferences = data.work_preferences

        assessment.career_goals = data.career_goals

        assessment.learning_hours_per_week = (
            data.learning_hours_per_week
        )

        assessment.budget_range = data.budget_range

        db.commit()
        db.refresh(assessment)

        return {
            "message": "Career DNA assessment saved successfully!",
            "assessment": assessment_to_dict(assessment)
        }

    except Exception as error:

        db.rollback()

        print("ASSESSMENT ERROR:", str(error))

        raise HTTPException(
            status_code=500,
            detail="Unable to save assessment. Check backend terminal."
        )


# ==========================================
# GET LOGGED-IN STUDENT'S ASSESSMENT
# ==========================================

@router.get("/")
def get_assessment(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):

    assessment = db.query(CareerAssessment).filter(
        CareerAssessment.user_id == current_user.id
    ).first()

    if assessment is None:

        raise HTTPException(
            status_code=404,
            detail=(
                "No assessment found. Please complete "
                "your Career DNA assessment."
            )
        )

    return {
        "message": "Assessment retrieved successfully!",
        "assessment": assessment_to_dict(assessment)
    }
