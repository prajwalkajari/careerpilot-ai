
import logging

from fastapi import (
    APIRouter,
    Depends,
    File,
    Form,
    HTTPException,
    UploadFile,
    status
)

from models.user import User
from api.assessment import get_current_user
from services.resume_service import (
    extract_resume_text,
    analyze_resume_text
)

logger = logging.getLogger(__name__)

router = APIRouter(
    prefix="/api/resume",
    tags=["Resume Analyzer"]
)

MAX_FILE_SIZE = 5 * 1024 * 1024  # 5 MB


@router.post("/analyze")
def analyze_uploaded_resume(
    file: UploadFile = File(...),
    target_career: str = Form(
        default="General technology career"
    ),
    current_user: User = Depends(get_current_user)
):
    # Validate filename
    if not file.filename or not file.filename.lower().endswith(".pdf"):
        raise HTTPException(
            status_code=400,
            detail="Please upload a PDF resume."
        )

    # Validate content type
    if file.content_type != "application/pdf":
        raise HTTPException(
            status_code=400,
            detail="Only PDF files are supported."
        )

    # Read file with size protection
    try:
        file_bytes = file.file.read(MAX_FILE_SIZE + 1)

        if len(file_bytes) > MAX_FILE_SIZE:
            raise HTTPException(
                status_code=413,
                detail="Resume file must not exceed 5 MB."
            )

        # Check PDF file signature
        if not file_bytes.startswith(b"%PDF-"):
            raise HTTPException(
                status_code=400,
                detail="The uploaded file is not a valid PDF."
            )

        if not target_career.strip():
            target_career = "General technology career"

        # Extract resume text
        resume_text = extract_resume_text(file_bytes)

        # Analyze using Gemini
        analysis = analyze_resume_text(
            resume_text=resume_text,
            target_career=target_career.strip()
        )

        return {
            "message": "Resume analyzed successfully!",
            "filename": file.filename,
            "target_career": target_career,
            "analysis": analysis
        }

    except HTTPException:
        raise

    except ValueError as exc:
        raise HTTPException(
            status_code=400,
            detail=str(exc)
        )

    except RuntimeError:
        logger.exception("Resume AI analysis failed")

        raise HTTPException(
            status_code=503,
            detail="Resume analysis is temporarily unavailable."
        )

    except Exception:
        logger.exception("Unexpected resume upload error")

        raise HTTPException(
            status_code=500,
            detail="Unable to analyze this resume."
        )
