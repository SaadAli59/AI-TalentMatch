
from fastapi import FastAPI, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Literal
from uuid import uuid4
from pathlib import Path
import hashlib
import secrets

import firebase_admin
from firebase_admin import credentials, firestore

from resume_processor import extract_text
from skill_extractor import extract_skills
from gemini_analyzer import analyze_resume, analyze_general_resume


# =========================================
# 1. FIREBASE CONNECTION
# =========================================

BASE_DIR = Path(__file__).resolve().parent
KEY_PATH = BASE_DIR / "firebase-key.json"

if not KEY_PATH.exists():
    raise FileNotFoundError(
        "firebase-key.json not found inside backend folder."
    )

if not firebase_admin._apps:
    credential = credentials.Certificate(str(KEY_PATH))
    firebase_admin.initialize_app(credential)

db = firestore.client()

users_ref = db.collection("users")
jobs_ref = db.collection("jobs")
resumes_ref = db.collection("resumes")
applications_ref = db.collection("applications")
pending_ref = db.collection("pending_analyses")


# =========================================
# 2. FASTAPI APPLICATION
# =========================================

app = FastAPI(title="AI TalentMatch API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"]
)


# =========================================
# 3. PASSWORD SECURITY
# =========================================

def hash_password(password):
    salt = secrets.token_hex(16)

    hashed = hashlib.pbkdf2_hmac(
        "sha256",
        password.encode(),
        salt.encode(),
        100000
    ).hex()

    return salt + ":" + hashed


def check_password(password, saved_password):
    try:
        salt, old_hash = saved_password.split(":")

        new_hash = hashlib.pbkdf2_hmac(
            "sha256",
            password.encode(),
            salt.encode(),
            100000
        ).hex()

        return secrets.compare_digest(new_hash, old_hash)

    except (ValueError, AttributeError):
        return False


# =========================================
# 4. DATA MODELS
# =========================================

class RegisterData(BaseModel):
    name: str
    email: str
    password: str
    role: Literal["candidate", "recruiter"]


class LoginData(BaseModel):
    email: str
    password: str
    role: Literal["candidate", "recruiter"]


class JobData(BaseModel):
    title: str
    company: str
    location: str
    skills: str
    description: str


class ApplyData(BaseModel):
    email: str
    analysis_id: str


class StatusData(BaseModel):
    status: Literal[
        "Pending",
        "Shortlisted",
        "Accepted",
        "Rejected"
    ]


# =========================================
# 5. HELPER FUNCTIONS
# =========================================

def normalize_email(email):
    return email.strip().lower()


def get_resume_data(file_bytes, filename):

    if not filename:
        raise ValueError("Please select a resume file.")

    filename = filename.lower()

    if not filename.endswith((".pdf", ".docx")):
        raise ValueError("Only PDF and DOCX files are allowed.")

    if len(file_bytes) > 5 * 1024 * 1024:
        raise ValueError("File size must be less than 5 MB.")

    resume_text = extract_text(file_bytes, filename)

    if not resume_text.strip():
        raise ValueError("No readable text found in this resume.")

    candidate_skills = extract_skills(resume_text)

    return resume_text, candidate_skills


def get_all_documents(collection):
    return [
        {**doc.to_dict(), "id": doc.id}
        for doc in collection.stream()
    ]


# =========================================
# 6. HOME AND HEALTH
# =========================================

@app.get("/")
def home():
    return {
        "message": "Welcome to AI TalentMatch API"
    }


@app.get("/health")
def health():
    return {
        "status": "healthy",
        "database": "Firestore connected"
    }


# =========================================
# 7. REGISTER
# =========================================

@app.post("/register")
def register(data: RegisterData):

    email = normalize_email(data.email)

    user_document = users_ref.document(email)
    existing_user = user_document.get()

    if existing_user.exists:
        return {
            "message": "Email already registered"
        }

    user_document.set({
        "name": data.name,
        "email": email,
        "password": hash_password(data.password),
        "role": data.role
    })

    return {
        "message": "Registration successful"
    }


# =========================================
# 8. LOGIN
# =========================================

@app.post("/login")
def login(data: LoginData):

    email = normalize_email(data.email)

    user_document = users_ref.document(email).get()

    if not user_document.exists:
        return {
            "detail": "Account not found"
        }

    user = user_document.to_dict()

    if not check_password(data.password, user["password"]):
        return {
            "detail": "Incorrect password"
        }

    if data.role != user["role"]:
        return {
            "detail": "Incorrect account type"
        }

    return {
        "message": "Login successful",
        "role": user["role"]
    }


# =========================================
# 9. CREATE JOB
# =========================================

@app.post("/jobs")
def create_job(data: JobData):

    job_id = str(uuid4())

    new_job = {
        "id": job_id,
        "title": data.title,
        "company": data.company,
        "location": data.location,
        "skills": data.skills,
        "description": data.description
    }

    jobs_ref.document(job_id).set(new_job)

    return {
        "message": "Job published successfully"
    }


# =========================================
# 10. GET ALL JOBS
# =========================================

@app.get("/jobs")
def get_jobs():
    return get_all_documents(jobs_ref)


# =========================================
# 11. GENERAL RESUME ANALYSIS
# =========================================

@app.post("/upload-resume")
async def upload_resume(file: UploadFile = File(...)):

    try:
        file_bytes = await file.read()

        resume_text, candidate_skills = get_resume_data(
            file_bytes,
            file.filename
        )

        analysis = analyze_general_resume(
            resume_text,
            candidate_skills
        )

        resume_id = str(uuid4())

        record = {
            "id": resume_id,
            "filename": file.filename,
            "skills": candidate_skills,

            "summary": analysis["summary"],
            "professional_summary": analysis["professional_summary"],

            "education_analysis": analysis["education_analysis"],
            "experience_analysis": analysis["experience_analysis"],
            "skills_analysis": analysis["skills_analysis"],

            "skills_categories": analysis["skills_categories"],
            "strengths": analysis["strengths"],
            "improvement_areas": analysis["improvement_areas"],
            "recommendations": analysis["recommendations"],
            "career_summary": analysis["career_summary"],

            "analysis_source": analysis["analysis_source"]
        }

        resumes_ref.document(resume_id).set(record)

        return {
            "message": "Resume analyzed successfully",
            "resume_id": resume_id,
            "filename": file.filename,
            "detected_skills": candidate_skills,

            "summary": analysis["summary"],
            "professional_summary": analysis["professional_summary"],

            "education_analysis": analysis["education_analysis"],
            "experience_analysis": analysis["experience_analysis"],
            "skills_analysis": analysis["skills_analysis"],

            "skills_categories": analysis["skills_categories"],
            "strengths": analysis["strengths"],
            "improvement_areas": analysis["improvement_areas"],
            "recommendations": analysis["recommendations"],
            "career_summary": analysis["career_summary"],

            "analysis_source": analysis["analysis_source"]
        }

    except Exception as error:
        return {
            "detail": str(error)
        }


# =========================================
# 12. JOB-SPECIFIC RESUME ANALYSIS
# =========================================

@app.post("/analyze-job-match/{job_id}")
async def analyze_job_match(
    job_id: str,
    file: UploadFile = File(...)
):

    job_document = jobs_ref.document(job_id).get()

    if not job_document.exists:
        return {
            "detail": "Job not found."
        }

    job = job_document.to_dict()

    try:
        file_bytes = await file.read()

        resume_text, candidate_skills = get_resume_data(
            file_bytes,
            file.filename
        )

        required_skills = [
            skill.strip()
            for skill in job["skills"].split(",")
            if skill.strip()
        ]

        analysis = analyze_resume(
            candidate_skills,
            required_skills,
            job["title"],
            job["description"],
            resume_text
        )

        analysis_id = str(uuid4())

        pending = {
            "job_id": job_id,
            "filename": file.filename,
            "skills": candidate_skills,
            "analysis": analysis
        }

        pending_ref.document(analysis_id).set(pending)

        return {
            "message": "Job-specific analysis completed",
            "analysis_id": analysis_id,
            "filename": file.filename,
            "detected_skills": candidate_skills,
            "job_title": job["title"],

            "match_percentage": analysis["match_percentage"],
            "matched_skills": analysis["matched_skills"],
            "missing_skills": analysis["missing_skills"],

            "summary": analysis["summary"],
            "job_summary": analysis["job_summary"],
            "relevant_experience": analysis["relevant_experience"],
            "strengths_for_job": analysis["strengths_for_job"],

            "missing_skills_explanation": analysis[
                "missing_skills_explanation"
            ],

            "improvement_suggestions": analysis[
                "improvement_suggestions"
            ],

            "learning_areas": analysis["learning_areas"],
            "resume_recommendations": analysis[
                "resume_recommendations"
            ],

            "analysis_source": analysis["analysis_source"]
        }

    except Exception as error:
        return {
            "detail": str(error)
        }


# =========================================
# 13. APPLY FOR A JOB
# =========================================

@app.post("/apply/{job_id}")
def apply_job(job_id: str, data: ApplyData):

    email = normalize_email(data.email)

    job_document = jobs_ref.document(job_id).get()

    if not job_document.exists:
        return {
            "message": "Job not found"
        }

    job = job_document.to_dict()

    pending_document = pending_ref.document(data.analysis_id).get()

    if not pending_document.exists:
        return {
            "message": "Please analyze your resume first."
        }

    pending = pending_document.to_dict()

    if pending["job_id"] != job_id:
        return {
            "message": "Please analyze your resume first."
        }

    user_document = users_ref.document(email).get()

    if not user_document.exists:
        return {
            "message": "Candidate account not found."
        }

    user = user_document.to_dict()

    if user["role"] != "candidate":
        return {
            "message": "Only candidates can apply."
        }

    existing_applications = get_all_documents(
        applications_ref
    )

    for app_item in existing_applications:

        if (
            app_item["job_id"] == job_id
            and normalize_email(app_item["candidate_email"]) == email
        ):
            return {
                "message": "You have already applied for this job."
            }

    analysis = pending["analysis"]

    application_id = str(uuid4())

    application = {
        "id": application_id,
        "job_id": job_id,
        "candidate_email": email,
        "job_title": job["title"],
        "company": job["company"],
        "status": "Pending",

        "resume_filename": pending["filename"],
        "detected_skills": pending["skills"],

        "match_percentage": analysis["match_percentage"],
        "matched_skills": analysis["matched_skills"],
        "missing_skills": analysis["missing_skills"],

        "ai_summary": analysis["summary"],
        "analysis_source": analysis["analysis_source"],

        # Detailed job-specific analysis
        "job_summary": analysis.get("job_summary", ""),
        "relevant_experience": analysis.get("relevant_experience", ""),
        "strengths_for_job": analysis.get("strengths_for_job", []),

        "missing_skills_explanation": analysis.get(
            "missing_skills_explanation", ""
        ),

        "improvement_suggestions": analysis.get(
            "improvement_suggestions", []
        ),

        "learning_areas": analysis.get("learning_areas", []),

        "resume_recommendations": analysis.get(
            "resume_recommendations", []
        )
    }

    applications_ref.document(application_id).set(application)

    pending_ref.document(data.analysis_id).delete()

    return {
        "message": "Application submitted successfully",
        "application": application
    }


# =========================================
# 14. GET ALL APPLICATIONS
# =========================================

@app.get("/applications")
def get_applications():
    return get_all_documents(applications_ref)


# =========================================
# 15. UPDATE APPLICATION STATUS
# =========================================

@app.put("/applications/{application_id}")
def update_application(
    application_id: str,
    data: StatusData
):

    application_document = applications_ref.document(
        application_id
    ).get()

    if not application_document.exists:
        return {
            "message": "Application not found"
        }

    applications_ref.document(application_id).update({
        "status": data.status
    })

    updated_application = applications_ref.document(
        application_id
    ).get().to_dict()

    return {
        "message": "Application status updated successfully",
        "application": updated_application
    }
