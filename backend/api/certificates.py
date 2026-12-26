
import secrets

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from database import get_db
from models.user import User
from models.roadmap import CareerRoadmap
from models.certificate import Certificate
from api.auth import get_current_user


router = APIRouter(
    prefix="/api/certificates",
    tags=["Certificate Verification"]
)


def check_roadmap_completion(roadmap):
    """Verify completion using the actual roadmap tasks."""

    roadmap_data = roadmap.roadmap_data or {}
    weeks = roadmap_data.get("weeks", [])

    tasks = [
        task
        for week in weeks
        for task in week.get("tasks", [])
    ]

    if not tasks:
        return False

    return all(task.get("completed", False) for task in tasks)


@router.post("/issue")
def issue_certificate(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    roadmap = db.query(CareerRoadmap).filter(
        CareerRoadmap.user_id == current_user.id
    ).first()

    if roadmap is None:
        raise HTTPException(
            status_code=404,
            detail="Please generate your learning roadmap first."
        )

    if not check_roadmap_completion(roadmap):
        raise HTTPException(
            status_code=403,
            detail="Complete all roadmap tasks before requesting your certificate."
        )

    # Return an existing valid certificate instead of creating duplicates.
    existing = db.query(Certificate).filter(
        Certificate.user_id == current_user.id,
        Certificate.is_valid == True
    ).first()

    if existing:
        return {
            "message": "Your certificate is already issued.",
            "certificate_id": existing.certificate_id,
            "student_name": current_user.full_name,
            "target_career": existing.target_career,
            "issued_at": existing.issued_at.isoformat(),
            "verification_url": (
                f"{'http' if not False else 'http'}://"
                f"{'127.0.0.1:8000'}/verify-certificate.html"
                f"?id={existing.certificate_id}"
            )
        }

    certificate_id = f"CPAI-{secrets.token_hex(8).upper()}"

    certificate = Certificate(
        certificate_id=certificate_id,
        user_id=current_user.id,
        target_career=roadmap.target_career,
        is_valid=True
    )

    try:
        db.add(certificate)
        db.commit()
        db.refresh(certificate)
    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Unable to issue your certificate."
        )

    return {
        "message": "Certificate issued successfully!",
        "certificate_id": certificate.certificate_id,
        "student_name": current_user.full_name,
        "target_career": certificate.target_career,
        "issued_at": certificate.issued_at.isoformat(),
        "verification_url": (
            f"http://127.0.0.1:8000/verify-certificate.html"
            f"?id={certificate.certificate_id}"
        )
    }


@router.get("/verify/{certificate_id}")
def verify_certificate(
    certificate_id: str,
    db: Session = Depends(get_db)
):
    certificate = db.query(Certificate).filter(
        Certificate.certificate_id == certificate_id
    ).first()

    if certificate is None or not certificate.is_valid:
        return {
            "valid": False,
            "message": "This certificate is invalid or does not exist."
        }

    student = db.query(User).filter(
        User.id == certificate.user_id
    ).first()

    if student is None:
        return {
            "valid": False,
            "message": "This certificate is invalid or does not exist."
        }

    return {
        "valid": True,
        "message": "Certificate verified successfully.",
        "certificate_id": certificate.certificate_id,
        "student_name": student.full_name,
        "target_career": certificate.target_career,
        "issued_at": certificate.issued_at.isoformat()
    }
