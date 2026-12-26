
"""
CareerPilot AI - What-If Career Simulator

Simulates how learning additional skills can affect
a student's compatibility with a selected career.

Uses the existing career recommendation scoring engine.
Does not modify the student's saved assessment.
"""

from services.career_engine import (
    CAREERS,
    normalize,
    calculate_match
)


def find_career(career_name: str):
    """Find a career by its exact name."""

    if not career_name:
        return None

    normalized_name = career_name.strip().lower()

    for career in CAREERS:
        if career["career"].lower() == normalized_name:
            return career

    return None


def simulate_career(student: dict, career_name: str, additional_skills: list):
    """
    Simulate career compatibility after learning additional skills.

    Original student profile remains unchanged.
    """

    career = find_career(career_name)

    if not career:
        raise ValueError("Selected career was not found.")

    if not isinstance(additional_skills, list):
        raise ValueError("Additional skills must be a list.")

    # Normalize existing and hypothetical skills.
    existing_skills = normalize(student.get("skills", []))
    selected_skills = normalize(additional_skills)

    # Keep only skills required by the selected career.
    required_skills = normalize(career["skills"])

    relevant_selected_skills = selected_skills & required_skills

    # Calculate current career compatibility.
    current_result = calculate_match(student, career)

    # Create a temporary student profile.
    simulated_student = {
        "skills": list(existing_skills | relevant_selected_skills),
        "interests": student.get("interests", []),
        "strengths": student.get("strengths", [])
    }

    # Calculate hypothetical compatibility.
    simulated_result = calculate_match(
        simulated_student,
        career
    )

    current_score = current_result["compatibility_score"]
    simulated_score = simulated_result["compatibility_score"]

    improvement = round(
        simulated_score - current_score,
        1
    )

    return {
        "career": career["career"],
        "category": career["category"],

        "current_score": current_score,
        "simulated_score": simulated_score,
        "score_improvement": improvement,

        "current_skill_match": current_result["skill_match"],
        "simulated_skill_match": simulated_result["skill_match"],

        "current_missing_skills": current_result["missing_skills"],
        "simulated_missing_skills": simulated_result["missing_skills"],

        "skills_to_learn": sorted(relevant_selected_skills),

        "ignored_skills": sorted(
            selected_skills - required_skills
        ),

        "message": (
            "Your simulated career compatibility has improved."
            if improvement > 0
            else "These selected skills do not improve your current career match."
        )
    }
