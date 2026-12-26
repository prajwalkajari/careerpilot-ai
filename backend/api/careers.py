
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from database import get_db
from models.assessment import CareerAssessment
from api.auth import get_current_user
from services.career_engine import recommend_careers

router = APIRouter(
    prefix="/api/careers",
    tags=["Career Recommendations"]
)


@router.get("/recommendations")
def get_career_recommendations(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    # Find the logged-in student's assessment
    assessment = db.query(CareerAssessment).filter(
        CareerAssessment.user_id == current_user.id
    ).first()

    if not assessment:
        raise HTTPException(
            status_code=404,
            detail="Please complete your Career DNA assessment first."
        )

    # Prepare student data for the recommendation engine
    student_data = {
        "skills": assessment.skills or [],
        "interests": assessment.interests or [],
        "strengths": assessment.strengths or []
    }

    # Generate personalized recommendations
    recommendations = recommend_careers(
        student=student_data,
        limit=5
    )

    return {
        "message": "Career recommendations generated successfully.",
        "total_recommendations": len(recommendations),
        "recommendations": recommendations
    }
