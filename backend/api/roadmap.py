
from copy import deepcopy

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session

from database import get_db
from models.user import User
from models.assessment import CareerAssessment
from models.roadmap import CareerRoadmap
from models.certificate import Certificate

from api.auth import get_current_user
from services.career_engine import recommend_careers
from services.roadmap_engine import generate_roadmap


router = APIRouter(
    prefix="/api/roadmap",
    tags=["Personalized Learning Roadmap"]
)


class TaskProgressRequest(BaseModel):
    completed: bool


def get_student_roadmap(db, user_id):
    return db.query(CareerRoadmap).filter(
        CareerRoadmap.user_id == user_id
    ).first()


def roadmap_response(roadmap):
    return {
        "message": "Roadmap retrieved successfully.",
        "target_career": roadmap.target_career,
        "duration_days": roadmap.duration_days,
        "completed_tasks": roadmap.completed_tasks,
        "total_tasks": roadmap.total_tasks,
        "progress_percentage": round(
            roadmap.completed_tasks / roadmap.total_tasks * 100,
            1
        ) if roadmap.total_tasks else 0,
        "roadmap": roadmap.roadmap_data
    }


# GENERATE PERSONALIZED ROADMAP
@router.post("/generate")
def create_personalized_roadmap(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    assessment = db.query(CareerAssessment).filter(
        CareerAssessment.user_id == current_user.id
    ).first()

    if not assessment:
        raise HTTPException(
            status_code=404,
            detail="Please complete your Career DNA assessment first."
        )

    student_data = {
        "skills": assessment.skills or [],
        "interests": assessment.interests or [],
        "strengths": assessment.strengths or []
    }

    recommendations = recommend_careers(
        student=student_data,
        limit=5
    )

    if not recommendations:
        raise HTTPException(
            status_code=400,
            detail="Unable to generate career recommendations."
        )

    top_recommendation = recommendations[0]

    roadmap_data = generate_roadmap(
        assessment=assessment,
        recommendation=top_recommendation
    )

    roadmap = get_student_roadmap(
        db,
        current_user.id
    )

    if roadmap is None:
        roadmap = CareerRoadmap(
            user_id=current_user.id
        )
        db.add(roadmap)

    roadmap.target_career = top_recommendation["career"]
    roadmap.duration_days = 90
    roadmap.roadmap_data = roadmap_data
    roadmap.completed_tasks = 0
    roadmap.total_tasks = roadmap_data["total_tasks"]

    # Revoke previous valid certificates
    existing_certificates = db.query(Certificate).filter(
        Certificate.user_id == current_user.id,
        Certificate.is_valid == True
    ).all()

    for certificate in existing_certificates:
        certificate.is_valid = False

    try:
        db.commit()
        db.refresh(roadmap)

    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Unable to save your learning roadmap."
        )

    response = roadmap_response(roadmap)

    response["message"] = (
        "Your personalized learning roadmap was generated successfully."
    )

    return response


# GET EXISTING ROADMAP
@router.get("/")
def get_personalized_roadmap(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    roadmap = get_student_roadmap(
        db,
        current_user.id
    )

    if roadmap is None:
        raise HTTPException(
            status_code=404,
            detail="No roadmap found. Generate your personalized roadmap first."
        )

    return roadmap_response(roadmap)


# UPDATE TASK PROGRESS
@router.patch("/tasks/{task_id}")
def update_task_progress(
    task_id: str,
    data: TaskProgressRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    roadmap = get_student_roadmap(
        db,
        current_user.id
    )

    if roadmap is None:
        raise HTTPException(
            status_code=404,
            detail="No learning roadmap found."
        )

    roadmap_data = deepcopy(roadmap.roadmap_data)

    task_found = False

    for week in roadmap_data.get("weeks", []):
        for task in week.get("tasks", []):

            if task["task_id"] == task_id:
                task["completed"] = data.completed
                task_found = True
                break

        if task_found:
            break

    if not task_found:
        raise HTTPException(
            status_code=404,
            detail="Task not found in your roadmap."
        )

    completed_count = sum(
        1
        for week in roadmap_data.get("weeks", [])
        for task in week.get("tasks", [])
        if task.get("completed", False)
    )

    roadmap.roadmap_data = roadmap_data
    roadmap.completed_tasks = completed_count

    try:
        db.commit()
        db.refresh(roadmap)

    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Unable to update task progress."
        )

    return {
        "message": "Task progress updated successfully.",
        "task_id": task_id,
        "completed": data.completed,
        "completed_tasks": roadmap.completed_tasks,
        "total_tasks": roadmap.total_tasks,
        "progress_percentage": round(
            roadmap.completed_tasks / roadmap.total_tasks * 100,
            1
        ) if roadmap.total_tasks else 0
    }
