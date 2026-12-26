
from urllib.parse import quote


RESOURCE_MAP = {
    "python": {
        "name": "Python Official Tutorial",
        "url": "https://docs.python.org/3/tutorial/"
    },
    "sql": {
        "name": "SQLBolt Interactive Lessons",
        "url": "https://sqlbolt.com/"
    },
    "javascript": {
        "name": "MDN JavaScript Guide",
        "url": "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide"
    },
    "html": {
        "name": "MDN HTML Guide",
        "url": "https://developer.mozilla.org/en-US/docs/Web/HTML"
    },
    "css": {
        "name": "MDN CSS Guide",
        "url": "https://developer.mozilla.org/en-US/docs/Web/CSS"
    },
    "java": {
        "name": "Dev.java Learning Resources",
        "url": "https://dev.java/learn/"
    },
    "problem solving": {
        "name": "HackerRank Problem Solving",
        "url": "https://www.hackerrank.com/domains/algorithms"
    },
    "database management": {
        "name": "MySQL Documentation",
        "url": "https://dev.mysql.com/doc/"
    },
    "ui/ux design": {
        "name": "Figma Learning Resources",
        "url": "https://www.figma.com/resource-library/"
    },
    "networking": {
        "name": "Cisco Networking Academy",
        "url": "https://www.netacad.com/"
    },
    "machine learning": {
        "name": "Google Machine Learning Crash Course",
        "url": "https://developers.google.com/machine-learning/crash-course"
    },
    "statistics": {
        "name": "Khan Academy Statistics",
        "url": "https://www.khanacademy.org/math/statistics-probability"
    }
}


PROJECTS = {
    "full stack developer": "Build a Full Stack Student Marketplace",
    "frontend developer": "Build a Responsive Portfolio Website",
    "backend developer": "Build a REST API with Database Integration",
    "ai/ml engineer": "Build an AI-Based Prediction Application",
    "data scientist": "Build a Data Analysis and Visualization Project",
    "data analyst": "Build an Interactive Data Analytics Dashboard",
    "mobile app developer": "Build a Student Utility Mobile Application",
    "cybersecurity analyst": "Build a Cybersecurity Awareness and Analysis Tool",
    "cloud engineer": "Deploy a Web Application on Cloud Infrastructure",
    "devops engineer": "Build an Automated Application Deployment Pipeline",
    "ui/ux designer": "Design a Complete Student Application Prototype",
    "software tester": "Create a Software Testing and Automation Project"
}


def get_resource(skill):
    key = str(skill).lower().strip()

    if key in RESOURCE_MAP:
        return RESOURCE_MAP[key]

    return {
        "name": f"Learning resources for {skill}",
        "url": (
            "https://www.google.com/search?q="
            + quote(str(skill) + " beginner tutorial")
        )
    }


def make_task(
    task_id,
    title,
    description,
    resource,
    estimated_hours,
    deliverable
):
    return {
        "task_id": task_id,
        "title": title,
        "description": description,
        "resource_name": resource["name"],
        "resource_url": resource["url"],
        "estimated_hours": estimated_hours,
        "deliverable": deliverable,
        "completed": False
    }


def get_hours(total_hours, task_count):
    """
    Distribute weekly learning hours across tasks.
    Every task receives at least a small allocated time.
    """

    total_hours = max(float(total_hours), float(task_count))

    base = round(total_hours / task_count, 1)

    hours = [base] * task_count

    difference = round(total_hours - sum(hours), 1)

    hours[-1] = round(hours[-1] + difference, 1)

    return hours


def generate_roadmap(assessment, recommendation):

    career = recommendation["career"]
    career_key = career.lower().strip()

    missing_skills = recommendation.get("missing_skills", [])

    if not missing_skills:
        missing_skills = ["problem solving"]

    missing_skills = [
        str(skill).strip()
        for skill in missing_skills
        if str(skill).strip()
    ]

    if not missing_skills:
        missing_skills = ["problem solving"]

    project = PROJECTS.get(
        career_key,
        f"Build a practical {career} project"
    )

    weekly_hours = assessment.learning_hours_per_week or 7

    weekly_hours = max(float(weekly_hours), 1.0)

    interests = assessment.interests or []
    strengths = assessment.strengths or []

    weeks = []
    total_tasks = 0

    for week_number in range(1, 13):

        tasks = []

        if week_number <= 8:

            skill = missing_skills[
                (week_number - 1) % len(missing_skills)
            ]

            resource = get_resource(skill)

            if week_number <= 2:
                phase = "Foundation"
                focus = "Understand the fundamentals"

            elif week_number <= 4:
                phase = "Skill Development"
                focus = "Develop practical knowledge"

            elif week_number <= 6:
                phase = "Practical Learning"
                focus = "Apply concepts through exercises"

            else:
                phase = "Advanced Practice"
                focus = "Improve problem-solving ability"

            tasks = [
                {
                    "title": f"Learn {skill.title()}",
                    "description": (
                        f"Study the important concepts of {skill}. "
                        f"Focus on fundamentals and understand how "
                        f"they are used in {career}."
                    ),
                    "resource": resource,
                    "deliverable": f"Complete {skill} learning notes."
                },
                {
                    "title": f"Practice {skill.title()}",
                    "description": (
                        f"Complete practical exercises and "
                        f"solve problems related to {skill}."
                    ),
                    "resource": resource,
                    "deliverable": "Complete at least three exercises."
                },
                {
                    "title": f"Apply {skill.title()}",
                    "description": (
                        f"Build a small practical implementation "
                        f"using your knowledge of {skill}."
                    ),
                    "resource": resource,
                    "deliverable": "Complete one practical exercise."
                }
            ]

            goal = (
                f"{focus} in {skill} "
                f"to improve your readiness for {career}."
            )

        elif week_number == 9:

            phase = "Project Development"

            tasks = [
                {
                    "title": "Plan Your Career Project",
                    "description": (
                        f"Define the features, requirements, "
                        f"architecture and objectives of {project}."
                    ),
                    "resource": get_resource("problem solving"),
                    "deliverable": "Complete your project plan."
                },
                {
                    "title": "Set Up Development Environment",
                    "description": (
                        "Create the project structure, "
                        "configure development tools and "
                        "prepare your development environment."
                    ),
                    "resource": get_resource("python"),
                    "deliverable": "Create a working project structure."
                }
            ]

            goal = "Plan and prepare your career-focused project."

        elif week_number == 10:

            phase = "Project Development"

            tasks = [
                {
                    "title": "Build Core Project Features",
                    "description": (
                        f"Develop the essential functionality "
                        f"of {project}."
                    ),
                    "resource": get_resource("problem solving"),
                    "deliverable": "Complete the main project features."
                },
                {
                    "title": "Integrate Required Technologies",
                    "description": (
                        "Connect the required components and "
                        "implement the features needed by your project."
                    ),
                    "resource": get_resource("database management"),
                    "deliverable": "Integrate the main components."
                }
            ]

            goal = "Build the main functionality of your project."

        elif week_number == 11:

            phase = "Project Development"

            tasks = [
                {
                    "title": "Test Your Application",
                    "description": (
                        "Test your project, identify errors "
                        "and fix functionality issues."
                    ),
                    "resource": get_resource("problem solving"),
                    "deliverable": "Complete project testing."
                },
                {
                    "title": "Improve Project Quality",
                    "description": (
                        "Improve usability, performance, "
                        "design and code quality."
                    ),
                    "resource": get_resource("problem solving"),
                    "deliverable": "Complete project improvements."
                }
            ]

            goal = "Test and improve your career-focused project."

        else:

            phase = "Career Preparation"

            tasks = [
                {
                    "title": "Finalize Your Project",
                    "description": (
                        "Complete the remaining features, "
                        "documentation and final testing."
                    ),
                    "resource": get_resource("problem solving"),
                    "deliverable": "Complete your final project."
                },
                {
                    "title": "Build Your Portfolio",
                    "description": (
                        "Add your project to GitHub, write "
                        "a professional README and document "
                        "your contributions."
                    ),
                    "resource": get_resource("javascript"),
                    "deliverable": "Publish your project portfolio."
                },
                {
                    "title": "Prepare for Interviews",
                    "description": (
                        f"Practice technical questions, "
                        f"review your missing skills and "
                        f"prepare for {career} opportunities."
                    ),
                    "resource": get_resource("problem solving"),
                    "deliverable": "Complete interview preparation."
                }
            ]

            goal = (
                "Complete your project and prepare "
                "for professional opportunities."
            )

        allocated_hours = get_hours(
            weekly_hours,
            len(tasks)
        )

        formatted_tasks = []

        for index, task in enumerate(tasks):

            task_id = (
                f"week-{week_number}-task-{index + 1}"
            )

            formatted_tasks.append(
                make_task(
                    task_id=task_id,
                    title=task["title"],
                    description=task["description"],
                    resource=task["resource"],
                    estimated_hours=allocated_hours[index],
                    deliverable=task["deliverable"]
                )
            )

        total_tasks += len(formatted_tasks)

        weeks.append({
            "week": week_number,
            "phase": phase,
            "goal": goal,
            "estimated_hours": weekly_hours,
            "weekly_outcome": (
                formatted_tasks[-1]["deliverable"]
            ),
            "tasks": formatted_tasks
        })

    return {
        "duration_days": 90,
        "target_career": career,
        "compatibility_score": recommendation.get(
            "compatibility_score", 0
        ),
        "learning_hours_per_week": weekly_hours,
        "interests": interests,
        "strengths": strengths,
        "missing_skills": missing_skills,
        "project_title": project,
        "weeks": weeks,
        "total_tasks": total_tasks
    }
