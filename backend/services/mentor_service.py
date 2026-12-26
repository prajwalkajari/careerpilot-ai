
import os
import json
import logging

from dotenv import load_dotenv
from google import genai

load_dotenv()

logger = logging.getLogger(__name__)

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")
GEMINI_MODEL = os.getenv("GEMINI_MODEL", "gemini-2.5-flash")


def clean_value(value):
    """Convert missing or placeholder assessment data into safe values."""

    if value is None:
        return "Not provided"

    if isinstance(value, str):
        value = value.strip()

        if not value or value.lower() in {
            "string", "null", "none", "undefined"
        }:
            return "Not provided"

        return value

    if isinstance(value, (list, dict)):
        if not value:
            return "Not provided"
        return json.dumps(value, ensure_ascii=False)

    return str(value)


def generate_mentor_response(message: str, user_context: dict) -> str:
    """
    Generate personalized career guidance using Google Gemini.
    """

    if not GEMINI_API_KEY:
        raise RuntimeError("GEMINI_API_KEY is missing from the environment.")

    profile_fields = {
        "Student Name": user_context.get("name"),
        "Education Level": user_context.get("education_level"),
        "Branch": user_context.get("branch"),
        "Graduation Year": user_context.get("graduation_year"),
        "Interests": user_context.get("interests"),
        "Current Skills": user_context.get("skills"),
        "Strengths": user_context.get("strengths"),
        "Work Preferences": user_context.get("work_preferences"),
        "Career Goal": user_context.get("career_goals"),
        "Learning Hours Per Week": user_context.get(
            "learning_hours_per_week"
        ),
        "Learning Budget": user_context.get("budget_range")
    }

    context = "\n".join(
        f"{field}: {clean_value(value)}"
        for field, value in profile_fields.items()
    )

    prompt = f"""
You are CareerPilot AI, a professional AI career mentor.

Your goal is to provide accurate, personalized and practical
career guidance to college students and graduates.

VERIFIED STUDENT PROFILE:
{context}

STRICT PERSONALIZATION RULES:

1. Use only the information explicitly available in the profile.
2. Never invent a graduation year, age, qualification, experience,
   skills, interests or learning hours.
3. Treat "Not provided" as genuinely unknown information.
4. Never replace missing information with assumptions.
5. If learning hours are unavailable, ask the student.
6. If a profile value appears unusual or inconsistent,
   do not silently accept it as a fact. Ask for clarification.
7. Never claim that the student graduated in a particular year
   unless that year is explicitly provided.
8. Never describe placeholder values such as "string" as real data.
9. Do not assume the student is a beginner unless they say so.
10. Personalize recommendations using verified skills and interests.

RESPONSE GUIDELINES:

- Use simple and understandable English.
- Use headings and bullet points.
- Give practical, step-by-step guidance.
- Recommend relevant projects.
- Suggest free learning resources when appropriate.
- Be encouraging but realistic.
- Never guarantee jobs or salaries.
- Ask only relevant follow-up questions.
- Do not repeat the entire profile unnecessarily.

STUDENT QUESTION:
{message}

Generate a helpful answer based on the verified profile.
"""

    try:
        client = genai.Client(api_key=GEMINI_API_KEY)

        response = client.models.generate_content(
            model=GEMINI_MODEL,
            contents=prompt
        )

        answer = getattr(response, "text", None)

        if not answer or not answer.strip():
            raise RuntimeError("Gemini returned an empty response.")

        return answer.strip()

    except RuntimeError:
        raise

    except Exception as error:
        logger.exception("Gemini API generation failed.")

        raise RuntimeError(
            "Gemini API failed to generate a response."
        ) from error
