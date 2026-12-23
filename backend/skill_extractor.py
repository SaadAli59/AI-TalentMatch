
# List of skills
SKILLS = [
    "Python",
    "Java",
    "C++",
    "JavaScript",
    "HTML",
    "CSS",
    "SQL",
    "Machine Learning",
    "Deep Learning",
    "Artificial Intelligence",
    "Data Science",
    "FastAPI",
    "Flask",
    "React",
    "Firebase",
    "Git",
    "Communication",
    "Problem Solving"
]


def extract_skills(text):

    found_skills = []

    text = text.lower()

    for skill in SKILLS:
        if skill.lower() in text:
            found_skills.append(skill)

    return found_skills
