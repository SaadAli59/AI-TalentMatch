
const API_URL = "http://127.0.0.1:8000";

const resumeFile = document.getElementById("resumeFile");
const browseBtn = document.getElementById("browseBtn");
const uploadBox = document.getElementById("uploadBox");
const selectedFile = document.getElementById("selectedFile");
const uploadBtn = document.getElementById("uploadBtn");
const uploadMessage = document.getElementById("uploadMessage");
const analysisResult = document.getElementById("analysisResult");

const jobSelect = document.getElementById("jobSelect");
const jobResumeName = document.getElementById("jobResumeName");
const jobAnalyzeBtn = document.getElementById("jobAnalyzeBtn");
const jobMessage = document.getElementById("jobMessage");
const jobAnalysisResult = document.getElementById("jobAnalysisResult");

let selectedResume = null;
let generalAnalysisCompleted = false;

// --------------------------------------------------
// SAFE HTML ELEMENT HELPERS
// --------------------------------------------------

function createElement(tag, className, content) {
    const element = document.createElement(tag);

    if (className) {
        element.className = className;
    }

    if (content !== undefined && content !== null) {
        element.textContent = String(content);
    }

    return element;
}

function addSection(container, heading, content) {
    const section = createElement("section", "analysis-card");
    const title = createElement("h3", "analysis-card-title", heading);
    const paragraph = createElement("p", "analysis-card-text", content || "No information available.");

    section.append(title, paragraph);
    container.appendChild(section);
}

function addListSection(container, heading, items) {
    const section = createElement("section", "analysis-card");
    const title = createElement("h3", "analysis-card-title", heading);
    const list = createElement("ul", "analysis-list");

    const values = Array.isArray(items) ? items : [];

    if (values.length === 0) {
        list.appendChild(
            createElement("li", "", "No information available.")
        );
    } else {
        values.forEach(item => {
            list.appendChild(createElement("li", "", item));
        });
    }

    section.append(title, list);
    container.appendChild(section);
}

function addSkillSection(container, heading, skills) {
    const section = createElement("section", "analysis-card");
    const title = createElement("h3", "analysis-card-title", heading);
    const wrapper = createElement("div", "skill-tags");

    const values = Array.isArray(skills) ? skills : [];

    if (values.length === 0) {
        wrapper.appendChild(
            createElement("span", "skill-tag", "None identified")
        );
    } else {
        values.forEach(skill => {
            wrapper.appendChild(
                createElement("span", "skill-tag", skill)
            );
        });
    }

    section.append(title, wrapper);
    container.appendChild(section);
}

function showMessage(element, message, type = "info") {
    if (!element) return;

    element.textContent = message;
    element.className = `message ${type}`;
}

// --------------------------------------------------
// FILE SELECTION
// --------------------------------------------------

browseBtn.addEventListener("click", () => {
    resumeFile.click();
});

uploadBox.addEventListener("click", event => {
    if (event.target !== browseBtn) {
        resumeFile.click();
    }
});

resumeFile.addEventListener("change", handleFileSelection);

function handleFileSelection() {
    const file = resumeFile.files[0];

    if (!file) return;

    const extension = file.name.split(".").pop().toLowerCase();

    if (!["pdf", "docx"].includes(extension)) {
        showMessage(
            uploadMessage,
            "Please select a PDF or DOCX file.",
            "error"
        );

        resumeFile.value = "";
        return;
    }

    if (file.size > 5 * 1024 * 1024) {
        showMessage(
            uploadMessage,
            "File size must not exceed 5 MB.",
            "error"
        );

        resumeFile.value = "";
        return;
    }

    selectedResume = file;
    generalAnalysisCompleted = false;

    selectedFile.textContent = file.name;
    jobResumeName.textContent = file.name;

    uploadBtn.disabled = false;
    jobAnalyzeBtn.disabled = false;

    analysisResult.replaceChildren();
    jobAnalysisResult.replaceChildren();

    showMessage(
        uploadMessage,
        "Resume selected successfully. Click Analyze Resume.",
        "success"
    );

    showMessage(jobMessage, "");
}

// --------------------------------------------------
// GENERAL RESUME ANALYSIS
// --------------------------------------------------

uploadBtn.addEventListener("click", uploadResume);

async function uploadResume() {
    if (!selectedResume) {
        showMessage(
            uploadMessage,
            "Please select a resume first.",
            "error"
        );
        return;
    }

    const formData = new FormData();
    formData.append("file", selectedResume);

    uploadBtn.disabled = true;
    uploadBtn.textContent = "Analyzing...";

    showMessage(
        uploadMessage,
        "AI is analyzing your resume. Please wait...",
        "info"
    );

    analysisResult.replaceChildren();

    try {
        const response = await fetch(`${API_URL}/upload-resume`, {
            method: "POST",
            body: formData
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.detail || "Resume analysis failed.");
        }

        renderGeneralAnalysis(data);

        generalAnalysisCompleted = true;

        showMessage(
            uploadMessage,
            "Your resume analysis is ready!",
            "success"
        );

    } catch (error) {
        console.error("Resume upload error:", error);

        showMessage(
            uploadMessage,
            error.message || "Could not connect to the backend.",
            "error"
        );

    } finally {
        uploadBtn.disabled = false;
        uploadBtn.textContent = "Analyze Resume";
    }
}

// --------------------------------------------------
// DISPLAY GENERAL ANALYSIS
// --------------------------------------------------

function renderGeneralAnalysis(data) {
    analysisResult.replaceChildren();

    const heading = createElement(
        "h2",
        "result-heading",
        "Your Resume Analysis"
    );

    const description = createElement(
        "p",
        "result-description",
        "A detailed review of your resume, skills, strengths and improvement opportunities."
    );

    analysisResult.append(heading, description);

    addSection(
        analysisResult,
        "Professional Summary",
        data.professional_summary || data.summary
    );

    addSection(
        analysisResult,
        "Education Analysis",
        data.education_analysis
    );

    addSection(
        analysisResult,
        "Experience Analysis",
        data.experience_analysis
    );

    addSection(
        analysisResult,
        "Skills Analysis",
        data.skills_analysis
    );

    addListSection(
        analysisResult,
        "Strengths",
        data.strengths
    );

    addListSection(
        analysisResult,
        "Areas to Improve",
        data.improvement_areas
    );

    addListSection(
        analysisResult,
        "Resume Improvement Recommendations",
        data.recommendations
    );

    addSection(
        analysisResult,
        "Career Summary",
        data.career_summary
    );

    addSection(
        analysisResult,
        "Analysis Source",
        data.analysis_source || "AI-assisted analysis"
    );
}

// --------------------------------------------------
// LOAD AVAILABLE JOBS
// --------------------------------------------------

async function loadJobs() {
    try {
        const response = await fetch(`${API_URL}/jobs`);

        if (!response.ok) {
            throw new Error("Could not load jobs.");
        }

        const result = await response.json();

        const jobs = Array.isArray(result)
            ? result
            : (result.jobs || []);

        jobSelect.replaceChildren();

        const defaultOption = createElement(
            "option",
            "",
            "Select a job"
        );

        defaultOption.value = "";
        jobSelect.appendChild(defaultOption);

        jobs.forEach(job => {
            const option = createElement(
                "option",
                "",
                `${job.title || "Untitled Job"} - ${job.organization || job.company || "Organization"}`
            );

            option.value = job.job_id || job.id;

            jobSelect.appendChild(option);
        });

    } catch (error) {
        console.error("Jobs loading error:", error);

        showMessage(
            jobMessage,
            "Could not load jobs. Please check that the backend is running.",
            "error"
        );
    }
}

// --------------------------------------------------
// JOB-SPECIFIC RESUME ANALYSIS
// --------------------------------------------------

jobAnalyzeBtn.addEventListener("click", analyzeJobMatch);

async function analyzeJobMatch() {
    if (!selectedResume) {
        showMessage(
            jobMessage,
            "Please select a resume first.",
            "error"
        );
        return;
    }

    if (!jobSelect.value) {
        showMessage(
            jobMessage,
            "Please select a job first.",
            "error"
        );
        return;
    }

    if (!generalAnalysisCompleted) {
        showMessage(
            jobMessage,
            "Please complete your general resume analysis first.",
            "error"
        );
        return;
    }

    const formData = new FormData();
    formData.append("file", selectedResume);

    jobAnalyzeBtn.disabled = true;
    jobAnalyzeBtn.textContent = "Analyzing Job Match...";

    jobAnalysisResult.replaceChildren();

    showMessage(
        jobMessage,
        "AI is comparing your resume with the selected job...",
        "info"
    );

    try {
        const jobId = encodeURIComponent(jobSelect.value);

        const response = await fetch(
            `${API_URL}/analyze-job-match/${jobId}`,
            {
                method: "POST",
                body: formData
            }
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.detail || "Job analysis failed.");
        }

        renderJobAnalysis(data);

        showMessage(
            jobMessage,
            "Job-specific analysis completed successfully!",
            "success"
        );

    } catch (error) {
        console.error("Job analysis error:", error);

        showMessage(
            jobMessage,
            error.message || "Could not analyze this job.",
            "error"
        );

    } finally {
        jobAnalyzeBtn.disabled = false;
        jobAnalyzeBtn.textContent = "Analyze Job Match";
    }
}

// --------------------------------------------------
// DISPLAY JOB-SPECIFIC ANALYSIS
// --------------------------------------------------

function renderJobAnalysis(data) {
    jobAnalysisResult.replaceChildren();

    const heading = createElement(
        "h2",
        "result-heading",
        "Job-Specific AI Analysis"
    );

    const description = createElement(
        "p",
        "result-description",
        "See how your resume matches the selected job and what you can improve."
    );

    jobAnalysisResult.append(heading, description);

    // Match percentage

    const score = Number(data.match_percentage);

    const scoreCard = createElement("div", "match-score-card");

    scoreCard.appendChild(
        createElement("span", "match-label", "Resume Match Score")
    );

    scoreCard.appendChild(
        createElement(
            "strong",
            "match-percentage",
            Number.isFinite(score) ? `${score}%` : "N/A"
        )
    );

    jobAnalysisResult.appendChild(scoreCard);

    // Skills

    addSkillSection(
        jobAnalysisResult,
        "Matched Skills",
        data.matched_skills
    );

    addSkillSection(
        jobAnalysisResult,
        "Missing Skills",
        data.missing_skills
    );

    // Detailed AI analysis

    addSection(
        jobAnalysisResult,
        "Job-Tailored Professional Summary",
        data.job_summary
    );

    addSection(
        jobAnalysisResult,
        "Relevant Experience",
        data.relevant_experience
    );

    addListSection(
        jobAnalysisResult,
        "Your Strengths for This Job",
        data.strengths_for_job
    );

    addSection(
        jobAnalysisResult,
        "Missing Skills Explanation",
        data.missing_skills_explanation
    );

    addListSection(
        jobAnalysisResult,
        "How to Improve Your Resume for This Job",
        data.improvement_suggestions
    );

    addListSection(
        jobAnalysisResult,
        "Recommended Learning Areas",
        data.learning_areas
    );

    addListSection(
        jobAnalysisResult,
        "Job-Specific Resume Recommendations",
        data.resume_recommendations
    );

    addSection(
        jobAnalysisResult,
        "Analysis Source",
        data.analysis_source || "AI-assisted analysis"
    );
}

// --------------------------------------------------
// INITIALIZE PAGE
// --------------------------------------------------

document.addEventListener("DOMContentLoaded", () => {
    uploadBtn.disabled = true;
    jobAnalyzeBtn.disabled = true;

    loadJobs();
});
