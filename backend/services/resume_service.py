
import json
import logging
import re

import fitz

from services.ai_service import client, GEMINI_MODEL

logger = logging.getLogger(__name__)


def extract_resume_text(file_bytes: bytes) -> str:
    """
    Extract readable text from an uploaded PDF resume.
    """

    try:
        with fitz.open(stream=file_bytes, filetype="pdf") as document:

            if document.page_count == 0:
                raise ValueError("The uploaded PDF is empty.")

            if document.page_count > 15:
                raise ValueError("Resume PDF must not exceed 15 pages.")

            extracted_text = []

            for page in document:
                extracted_text.append(page.get_text("text"))

            resume_text = "\n".join(extracted_text).strip()

            if len(resume_text) < 50:
                raise ValueError(
                    "No readable text found. Please upload a text-based PDF."
                )

            return resume_text[:20000]

    except ValueError:
        raise

    except Exception as exc:
        logger.exception("Resume PDF extraction failed")
        raise ValueError("Unable to read this PDF file.") from exc


def analyze_resume_text(
    resume_text: str,
    target_career: str | None = None
) -> dict:

    if not client:
        raise RuntimeError("Gemini AI is not configured.")

    if not resume_text or len(resume_text.strip()) < 50:
        raise ValueError("Resume text is too short to analyze.")

    career = target_career or "General technology career"

    prompt = f"""
You are CareerPilot AI, an expert resume reviewer
and career guidance assistant for students and fresh graduates.

Analyze the following resume for this target career:
{career}

RESUME:
{resume_text[:20000]}

Return ONLY valid JSON using exactly this structure:

{{
    "resume_score": 0,
    "overall_feedback": "Short overall evaluation",
    "career_suitability": "Career suitability explanation",
    "detected_skills": ["Python", "HTML"],
    "missing_skills": ["SQL", "Git"],
    "strengths": [
        "A positive resume observation"
    ],
    "improvements": [
        "A specific improvement suggestion"
    ],
    "section_feedback": {{
        "education": "Education section feedback",
        "skills": "Skills section feedback",
        "projects": "Projects section feedback",
        "experience": "Experience section feedback"
    }},
    "recommended_projects": [
        "A relevant project suggestion"
    ]
}}

Rules:
- Resume score must be an integer from 0 to 100.
- Identify only skills actually supported by the resume.
- Missing skills must be relevant to the target career.
- Do not invent qualifications, experience or achievements.
- If a section is absent, clearly mention that.
- Give practical suggestions suitable for students and freshers.
- Keep feedback simple, specific and actionable.
- Return valid JSON only, without Markdown code fences.
"""

    try:
        response = client.models.generate_content(
            model=GEMINI_MODEL,
            contents=prompt
        )

        answer = response.text

        if not answer:
            raise RuntimeError("Gemini returned an empty response.")

        # Remove Markdown code fences if Gemini includes them.
        answer = re.sub(
            r"^```(?:json)?\s*|\s*```$",
            "",
            answer.strip(),
            flags=re.IGNORECASE
        )

        result = json.loads(answer)

        if not isinstance(result, dict):
            raise ValueError("Invalid AI analysis format.")

        score = result.get("resume_score")

        if not isinstance(score, (int, float)) or not 0 <= score <= 100:
            raise ValueError("Invalid resume score returned by AI.")

        result["resume_score"] = int(score)

        return result

    except (json.JSONDecodeError, ValueError):
        logger.exception("Invalid resume analysis response")
        raise RuntimeError("Could not process the AI analysis response.")

    except Exception as exc:
        logger.exception("Resume analysis failed")
        raise RuntimeError("AI resume analysis failed.") from exc
