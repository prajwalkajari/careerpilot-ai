
from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from database import Base, engine
from models.user import User
from models.certificate import Certificate
from api.auth import router as auth_router
from api.assessment import router as assessment_router
from api.careers import router as careers_router
from models.roadmap import CareerRoadmap
from api.roadmap import router as roadmap_router
from api.ai_mentor import router as ai_mentor_router
from api.resume import router as resume_router
from api.whatif import router as whatif_router
from api.certificates import router as certificates_router

BASE_DIR = Path(__file__).resolve().parent
FRONTEND_DIR = BASE_DIR.parent / "frontend"

app = FastAPI(
    title="CareerPilot AI",
    description="AI-powered personalized career counselling platform",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://127.0.0.1:8000", "http://localhost:8000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"]
)

# Register API routes
app.include_router(auth_router)
app.include_router(assessment_router)
app.include_router(careers_router)
app.include_router(roadmap_router)
app.include_router(ai_mentor_router)
app.include_router(resume_router)
app.include_router(whatif_router)
app.include_router(certificates_router)

@app.get("/api/health")
def health_check():
    return {
        "status": "success",
        "message": "CareerPilot AI backend is running"
    }



# Create database tables for registered models
Base.metadata.create_all(bind=engine)

# Serve frontend after registering API routes
app.mount(
    "/",
    StaticFiles(directory=str(FRONTEND_DIR), html=True),
    name="frontend"
)
