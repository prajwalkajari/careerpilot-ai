
"""
CareerPilot AI - Career Recommendation Engine

Rule-based personalized career matching.
Scoring:
- Skills: 55%
- Interests: 30%
- Strengths: 15%
"""

def normalize(items):
    """Normalize values for consistent matching."""
    if not items:
        return set()

    if isinstance(items, str):
        items = [items]

    return {
        str(item).strip().lower()
        for item in items
        if item and str(item).strip()
    }


# Career database containing 12 career paths.
CAREERS = [
    {
        "career": "AI/ML Engineer",
        "category": "Artificial Intelligence",
        "description": "Build intelligent systems using machine learning and artificial intelligence.",
        "skills": ["python", "machine learning", "statistics", "mathematics", "problem solving"],
        "interests": ["artificial intelligence", "machine learning", "data science"],
        "strengths": ["analytical thinking", "problem solving", "logical thinking"]
    },
    {
        "career": "Full Stack Developer",
        "category": "Software Development",
        "description": "Build complete web applications including frontend and backend.",
        "skills": ["html", "css", "javascript", "python", "sql", "problem solving"],
        "interests": ["web development", "frontend development", "backend development"],
        "strengths": ["creativity", "problem solving", "logical thinking"]
    },
    {
        "career": "Frontend Developer",
        "category": "Software Development",
        "description": "Create attractive and interactive user interfaces for websites and applications.",
        "skills": ["html", "css", "javascript", "ui/ux design", "problem solving"],
        "interests": ["web development", "ui/ux design", "frontend development"],
        "strengths": ["creativity", "attention to detail", "communication"]
    },
    {
        "career": "Backend Developer",
        "category": "Software Development",
        "description": "Develop server-side applications, APIs, databases and application logic.",
        "skills": ["python", "sql", "java", "database management", "problem solving"],
        "interests": ["backend development", "web development", "database development"],
        "strengths": ["logical thinking", "problem solving", "analytical thinking"]
    },
    {
        "career": "Data Scientist",
        "category": "Data Science",
        "description": "Analyze complex data and develop models to discover useful insights.",
        "skills": ["python", "statistics", "machine learning", "sql", "data analysis"],
        "interests": ["data science", "data analysis", "machine learning"],
        "strengths": ["analytical thinking", "logical thinking", "problem solving"]
    },
    {
        "career": "Cybersecurity Analyst",
        "category": "Cybersecurity",
        "description": "Protect computer systems, networks and data from cyber threats.",
        "skills": ["networking", "linux", "cybersecurity", "python", "problem solving"],
        "interests": ["cybersecurity", "network security", "ethical hacking"],
        "strengths": ["analytical thinking", "attention to detail", "problem solving"]
    },
    {
        "career": "Cloud Engineer",
        "category": "Cloud Computing",
        "description": "Design, deploy and manage applications and infrastructure on cloud platforms.",
        "skills": ["cloud computing", "linux", "networking", "python", "devops"],
        "interests": ["cloud computing", "infrastructure", "technology"],
        "strengths": ["problem solving", "logical thinking", "analytical thinking"]
    },
    {
        "career": "UI/UX Designer",
        "category": "Design",
        "description": "Design user-friendly digital experiences, interfaces and prototypes.",
        "skills": ["ui/ux design", "wireframing", "prototyping", "css", "creativity"],
        "interests": ["ui/ux design", "graphic design", "web design"],
        "strengths": ["creativity", "communication", "attention to detail"]
    },
    {
        "career": "Data Analyst",
        "category": "Data Science",
        "description": "Interpret datasets and create reports and visualizations for decision-making.",
        "skills": ["sql", "python", "excel", "data analysis", "statistics"],
        "interests": ["data analysis", "data science", "business intelligence"],
        "strengths": ["analytical thinking", "attention to detail", "logical thinking"]
    },
    {
        "career": "Mobile App Developer",
        "category": "Application Development",
        "description": "Develop mobile applications for Android and iOS platforms.",
        "skills": ["javascript", "python", "java", "ui/ux design", "problem solving"],
        "interests": ["mobile development", "app development", "software development"],
        "strengths": ["creativity", "problem solving", "logical thinking"]
    },
    {
        "career": "DevOps Engineer",
        "category": "Cloud and Infrastructure",
        "description": "Automate software development, deployment and infrastructure operations.",
        "skills": ["linux", "python", "cloud computing", "docker", "devops"],
        "interests": ["automation", "cloud computing", "infrastructure"],
        "strengths": ["problem solving", "logical thinking", "analytical thinking"]
    },
    {
        "career": "Software Tester",
        "category": "Software Quality Assurance",
        "description": "Test software applications to identify bugs and ensure product quality.",
        "skills": ["python", "java", "attention to detail", "communication", "problem solving"],
        "interests": ["software testing", "quality assurance", "software development"],
        "strengths": ["attention to detail", "analytical thinking", "communication"]
    }
]


def calculate_match(student, career):
    """Calculate weighted compatibility for one career."""

    student_skills = normalize(student.get("skills", []))
    student_interests = normalize(student.get("interests", []))
    student_strengths = normalize(student.get("strengths", []))

    required_skills = normalize(career["skills"])
    required_interests = normalize(career["interests"])
    required_strengths = normalize(career["strengths"])

    matched_skills = sorted(student_skills & required_skills)
    missing_skills = sorted(required_skills - student_skills)

    matched_interests = student_interests & required_interests
    matched_strengths = student_strengths & required_strengths

    skill_match = (
        len(matched_skills) / len(required_skills) * 100
        if required_skills else 0
    )

    interest_match = (
        len(matched_interests) / len(required_interests) * 100
        if required_interests else 0
    )

    strength_match = (
        len(matched_strengths) / len(required_strengths) * 100
        if required_strengths else 0
    )

    compatibility_score = (
        skill_match * 0.55
        + interest_match * 0.30
        + strength_match * 0.15
    )

    return {
        "career": career["career"],
        "category": career["category"],
        "description": career["description"],
        "compatibility_score": round(compatibility_score, 1),
        "skill_match": round(skill_match, 1),
        "interest_match": round(interest_match, 1),
        "strength_match": round(strength_match, 1),
        "matched_skills": matched_skills,
        "missing_skills": missing_skills
    }


def recommend_careers(student, limit=5):
    """Generate and return the highest-matching careers."""

    recommendations = [
        calculate_match(student, career)
        for career in CAREERS
    ]

    recommendations.sort(
        key=lambda item: item["compatibility_score"],
        reverse=True
    )

    return recommendations[:limit]
