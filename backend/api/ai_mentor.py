
import logging

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from database import get_db
from models.user import User
from models.assessment import CareerAssessment

from api.auth import get_current_user
from schemas.mentor import MentorMessage
from services.mentor_service import generate_mentor_response


router = APIRouter(
    prefix="/api/ai-mentor",
    tags=["AI Career Mentor"]
)

logger = logging.getLogger(__name__)


@router.post("/chat")
def chat_with_mentor(
    data: MentorMessage,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):

    # ----------------------------------
    # VALIDATE USER MESSAGE
    # ----------------------------------

    message = data.message.strip()

    if not message:
        raise HTTPException(
            status_code=400,
            detail="Please enter a message."
        )

    # ----------------------------------
    # GET USER ASSESSMENT
    # ----------------------------------

    assessment = db.query(CareerAssessment).filter(
        CareerAssessment.user_id == current_user.id
    ).first()

    # ----------------------------------
    # PERSONALIZED USER CONTEXT
    # ----------------------------------

    user_context = {
        "name": current_user.full_name,
        "education_level": None,
        "branch": None,
        "graduation_year": None,
        "interests": [],
        "skills": [],
        "strengths": [],
        "work_preferences": [],
        "career_goals": None,
        "learning_hours_per_week": None,
        "budget_range": None
    }

    if assessment:

        user_context.update({
            "education_level": assessment.education_level,
            "branch": assessment.branch,
            "graduation_year": assessment.graduation_year,
            "interests": assessment.interests or [],
            "skills": assessment.skills or [],
            "strengths": assessment.strengths or [],
            "work_preferences": assessment.work_preferences or [],
            "career_goals": assessment.career_goals,
            "learning_hours_per_week":
                assessment.learning_hours_per_week,
            "budget_range": assessment.budget_range
        })

    # ----------------------------------
    # GENERATE AI RESPONSE
    # ----------------------------------

    try:

        answer = generate_mentor_response(
            message=message,
            user_context=user_context
        )

        if not answer or not str(answer).strip():
            raise RuntimeError("Gemini returned an empty response.")

        return {
            "success": True,
            "message": "AI Mentor response generated successfully.",
            "user": current_user.full_name,
            "response": str(answer).strip()
        }

    # ----------------------------------
    # GEMINI SERVICE ERROR
    # ----------------------------------

    except RuntimeError as error:

        logger.exception(
            "AI MENTOR RUNTIME ERROR: %s",
            error
        )

        raise HTTPException(
            status_code=503,
            detail="AI Mentor service is temporarily unavailable."
        )

    # ----------------------------------
    # OTHER ERRORS
    # ----------------------------------

    except Exception as error:

        logger.exception(
            "AI MENTOR ERROR: %s",
            error
        )

        raise HTTPException(
            status_code=500,
            detail="Unable to generate AI Mentor response."
        )
