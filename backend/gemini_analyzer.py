
import os
from pathlib import Path
from dotenv import load_dotenv
from google import genai
from google.genai import types

# Load API settings
env_path = Path(__file__).resolve().parent / ".env"
load_dotenv(env_path)

API_KEY = os.getenv("GEMINI_API_KEY")
MODEL_NAME = os.getenv("GEMINI_MODEL", "gemini-3.8-flash")


def generate_ai_text(prompt):
    """Generate AI text with a short timeout."""

    if not API_KEY:
        print("Gemini API key not found.")
        return None

    try:
        client = genai.Client(
            api_key=API_KEY,
            http_options=types.HttpOptions(
                timeout=12000,
                retry_options=types.HttpRetryOptions(
                    attempts=1
                )
            )
        )

        response = client.models.generate_content(
            model=MODEL_NAME,
            contents=prompt,
            config=types.GenerateContentConfig(
                max_output_tokens=150,
                temperature=0.3
            )
        )

        if response.text:
            return response.text.strip()

    except Exception as error:
        print("Gemini API error:", error)

    return None


def analyze_general_resume(resume_text, resume_skills):
    """Generate a general resume summary."""

    skills_text = ", ".join(resume_skills)

    summary = (
        "Detected skills: "
        + (skills_text if skills_text else "No predefined skills detected.")
        + " These skills provide an overview of the candidate's abilities."
    )

    prompt = f"""
    Analyze this resume and write a short summary in 2 to 3 sentences.

    Skills: {skills_text}
    Resume: {resume_text[:4000]}

    Mention only supported qualifications and experience.
    Do not compare with a job.
    Do not invent information.
    """

    ai_summary = generate_ai_text(prompt)

    if ai_summary:
        summary = ai_summary
        source = "Gemini AI"
    else:
        source = "Rule-based fallback"

    return {
        "summary": summary,
        "analysis_source": source
    }


def analyze_resume(
    resume_skills,
    required_skills,
    job_title="",
    job_description=""
):
    """Compare resume skills with a specific job."""

    resume_skills = [
        skill.lower().strip()
        for skill in resume_skills
    ]

    required_skills = [
        skill.lower().strip()
        for skill in required_skills
        if skill.strip()
    ]

    matched = [
        skill for skill in required_skills
        if skill in resume_skills
    ]

    missing = [
        skill for skill in required_skills
        if skill not in resume_skills
    ]

    score = (
        len(matched) / len(required_skills) * 100
        if required_skills else 0
    )

    summary = (
        f"The resume matches {len(matched)} out of "
        f"{len(required_skills)} required skills for this job."
    )

    prompt = f"""
    Write a short recruitment assessment in 2 sentences.

    Job: {job_title}
    Candidate skills: {resume_skills}
    Required skills: {required_skills}
    Matched skills: {matched}
    Missing skills: {missing}
    Match: {round(score, 2)}%

    Explain relevant strengths and missing skills.
    Do not invent candidate experience.
    Do not change the match percentage.
    """

    ai_summary = generate_ai_text(prompt)

    if ai_summary:
        summary = ai_summary
        source = "Gemini AI"
    else:
        source = "Rule-based fallback"

    return {
        "match_percentage": round(score, 2),
        "matched_skills": matched,
        "missing_skills": missing,
        "summary": summary,
        "analysis_source": source
    }
