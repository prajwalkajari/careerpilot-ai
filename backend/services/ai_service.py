import logging

logger = logging.getLogger(__name__)
import os

from dotenv import load_dotenv
from google import genai

from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BASE_DIR / ".env")

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")
GEMINI_MODEL = os.getenv(
    "GEMINI_MODEL",
    "gemini-2.5-flash"
)

client = None

if GEMINI_API_KEY:
    client = genai.Client(api_key=GEMINI_API_KEY)



def generate_mentor_response(
    message: str,
    user_context: dict | None = None
) -> str:

    if not client:
        logger.error(
            "Gemini client unavailable. Check GEMINI_API_KEY in backend/.env"
        )
        raise RuntimeError("Gemini client is not configured.")

    context = user_context or {}

    prompt = f"""
You are CareerPilot AI Mentor, a friendly and professional AI career counsellor.

Help students with:
1. Career guidance
2. Technical skills
3. Learning roadmaps
4. Interview preparation
5. Project recommendations

Student profile:
{context}

Student message:
{message}

Give simple, personalized and actionable guidance.
Use headings and bullet points where useful.
"""

    try:
        response = client.models.generate_content(
            model=GEMINI_MODEL,
            contents=prompt
        )

        answer = response.text

        if not answer:
            raise RuntimeError("Gemini returned an empty response.")

        return answer

    except Exception as exc:
        logger.exception("Gemini API request failed")
        raise RuntimeError("Gemini generation failed.") from exc
