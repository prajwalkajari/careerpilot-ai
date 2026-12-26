
"""
CareerPilot AI - What-If Career Simulator API
"""

import logging

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from database import get_db
from models.user import User
from models.assessment import CareerAssessment

from api.assessment import get_current_user

from services.whatif_service import simulate_career

logger = logging.getLogger(__name__)

router = APIRouter(
    prefix="/api/whatif",
    tags=["What-If Career Simulator"]
)


class WhatIfRequest(BaseModel):
    career_name: str = Field(min_length=1, max_length=100)

    additional_skills: list[str] = Field(
        default_factory=list,
        max_length=30
    )


@router.post("/simulate")
def simulate_career_path(
    request: WhatIfRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Simulate how learning additional skills affects
    the student's compatibility with a selected career.
    """

    # Retrieve the logged-in student's assessment.
    assessment = (
        db.query(CareerAssessment)
        .filter(
            CareerAssessment.user_id == current_user.id
        )
        .first()
    )

    if not assessment:
        raise HTTPException(
            status_code=404,
            detail="Please complete your Career DNA assessment first."
        )

    # Prepare the student's existing profile.
    student = {
        "skills": assessment.skills or [],
        "interests": assessment.interests or [],
        "strengths": assessment.strengths or []
    }

    try:

        result = simulate_career(
            student=student,
            career_name=request.career_name,
            additional_skills=request.additional_skills
        )

        return {
            "message": "Career simulation completed successfully!",
            "simulation": result
        }

    except ValueError as exc:

        raise HTTPException(
            status_code=400,
            detail=str(exc)
        )

    except Exception:

        logger.exception("What-If career simulation failed")

        raise HTTPException(
            status_code=500,
            detail="Unable to complete career simulation."
        )
