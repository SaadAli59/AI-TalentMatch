
import { auth } from "./firebase.js";

import {
    onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/13.5.0/firebase-auth.js";

const API_URL = "http://127.0.0.1:8000";

const jobsContainer = document.getElementById("jobsContainer");
const searchInput = document.getElementById("searchInput");

let allJobs = [];
let currentUser = null;

// Check logged-in user
onAuthStateChanged(auth, function(user) {
    currentUser = user;
    loadJobs();
});

// Escape HTML
function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, function(char) {
        const entities = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        };

        return entities[char];
    });
}

// Display jobs
function displayJobs(jobs) {

    if (jobs.length === 0) {
        jobsContainer.innerHTML = "<p>No jobs available right now.</p>";
        return;
    }

    jobsContainer.innerHTML = jobs.map(function(job) {

        return `
            <div class="feature-card">

                <h3>${escapeHTML(job.title)}</h3>

                <p><strong>Organization:</strong>
                    ${escapeHTML(job.company)}</p>

                <p><strong>Location:</strong>
                    ${escapeHTML(job.location)}</p>

                <p><strong>Required Skills:</strong>
                    ${escapeHTML(job.skills)}</p>

                <p>${escapeHTML(job.description)}</p>

                <button
                    class="btn btn-primary apply-btn"
                    data-job-id="${escapeHTML(job.id)}">
                    Apply Now
                </button>

                <div class="application-panel"
                    id="application-${escapeHTML(job.id)}">
                </div>

            </div>
        `;

    }).join("");
}

// Load jobs
async function loadJobs() {

    jobsContainer.innerHTML = "<p>Loading jobs...</p>";

    try {

        const response = await fetch(`${API_URL}/jobs`);

        if (!response.ok) {
            throw new Error("Could not load jobs.");
        }

        allJobs = await response.json();

        displayJobs(allJobs);

    } catch (error) {

        console.error(error);

        jobsContainer.innerHTML =
            "<p>Unable to load jobs. Check backend server.</p>";
    }
}

// Handle job buttons
jobsContainer.addEventListener("click", function(event) {

    const applyButton = event.target.closest(".apply-btn");

    if (applyButton) {
        openApplicationPanel(
            applyButton.dataset.jobId,
            applyButton
        );
        return;
    }

    const analyzeButton = event.target.closest(".analyze-btn");

    if (analyzeButton) {
        analyzeResumeForJob(
            analyzeButton.dataset.jobId,
            analyzeButton
        );
        return;
    }

    const confirmButton = event.target.closest(".confirm-btn");

    if (confirmButton) {
        confirmApplication(
            confirmButton.dataset.jobId,
            confirmButton.dataset.analysisId,
            confirmButton
        );
    }

});

// Open resume upload section
function openApplicationPanel(jobId, button) {

    if (!currentUser) {
        alert("Please login first to apply.");
        return;
    }

    const panel = document.getElementById(
        `application-${jobId}`
    );

    if (panel.innerHTML.trim() !== "") {
        panel.innerHTML = "";
        button.textContent = "Apply Now";
        return;
    }

    // Close other application panels
    document.querySelectorAll(".application-panel").forEach(
        function(item) {
            item.innerHTML = "";
        }
    );

    document.querySelectorAll(".apply-btn").forEach(
        function(item) {
            item.textContent = "Apply Now";
        }
    );

    button.textContent = "Close Application";

    panel.innerHTML = `
        <div style="
            margin-top: 20px;
            padding: 20px;
            border: 1px solid #cbd5e1;
            border-radius: 10px;
        ">

            <h3>AI Resume Matching</h3>

            <p>
                Upload your resume to check how well
                your skills match this job.
            </p>

            <input
                type="file"
                class="resume-file"
                accept=".pdf,.docx"
            >

            <br><br>

            <button
                class="btn btn-primary analyze-btn"
                data-job-id="${escapeHTML(jobId)}">
                Analyze My Resume
            </button>

            <div class="match-result"></div>

        </div>
    `;
}

// Analyze resume for selected job
async function analyzeResumeForJob(jobId, button) {

    const panel = document.getElementById(
        `application-${jobId}`
    );

    const fileInput = panel.querySelector(".resume-file");
    const resultBox = panel.querySelector(".match-result");

    if (!fileInput.files.length) {
        alert("Please select your resume first.");
        return;
    }

    const file = fileInput.files[0];

    if (
        !file.name.toLowerCase().endsWith(".pdf") &&
        !file.name.toLowerCase().endsWith(".docx")
    ) {
        alert("Only PDF and DOCX files are allowed.");
        return;
    }

    const formData = new FormData();
    formData.append("file", file);

    button.disabled = true;
    button.textContent = "Analyzing...";
    resultBox.textContent = "AI is analyzing your resume...";

    try {

        const response = await fetch(
            `${API_URL}/analyze-job-match/${encodeURIComponent(jobId)}`,
            {
                method: "POST",
                body: formData
            }
        );

        const data = await response.json();

        if (!response.ok || data.detail) {
            throw new Error(data.detail || "Resume analysis failed.");
        }

        resultBox.innerHTML = "";

        const heading = document.createElement("h3");
        heading.textContent = "AI Job Match Results";

        const percentage = document.createElement("h2");
        percentage.textContent =
            "Match Percentage: " + data.match_percentage + "%";

        const matched = document.createElement("p");
        matched.textContent =
            "Matched Skills: " +
            (data.matched_skills.join(", ") || "None");

        const missing = document.createElement("p");
        missing.textContent =
            "Missing Skills: " +
            (data.missing_skills.join(", ") || "None");

        const summaryHeading = document.createElement("h4");
        summaryHeading.textContent = "AI Assessment";

        const summary = document.createElement("p");
        summary.textContent = data.summary;

        const source = document.createElement("p");
        source.textContent =
            "Analysis Source: " + data.analysis_source;

        const confirmButton = document.createElement("button");
        confirmButton.className = "btn btn-primary confirm-btn";
        confirmButton.textContent = "Confirm Application";
        confirmButton.dataset.jobId = jobId;
        confirmButton.dataset.analysisId = data.analysis_id;

        resultBox.append(
            heading,
            percentage,
            matched,
            missing,
            summaryHeading,
            summary,
            source,
            confirmButton
        );

    } catch (error) {

        console.error(error);

        resultBox.textContent =
            error.message || "Could not analyze your resume.";

    } finally {

        button.disabled = false;
        button.textContent = "Analyze My Resume";

    }
}

// Confirm application
async function confirmApplication(
    jobId,
    analysisId,
    button
) {

    if (!currentUser || !currentUser.email) {
        alert("Please login first.");
        return;
    }

    button.disabled = true;
    button.textContent = "Submitting...";

    try {

        const response = await fetch(
            `${API_URL}/apply/${encodeURIComponent(jobId)}`,
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    email: currentUser.email,
                    analysis_id: analysisId
                })
            }
        );

        const data = await response.json();

        if (!response.ok || data.message !==
            "Application submitted successfully") {
            throw new Error(
                data.message || data.detail || "Application failed."
            );
        }

        button.textContent = "Application Submitted";

        alert("Your application has been submitted successfully!");

    } catch (error) {

        console.error(error);

        button.disabled = false;
        button.textContent = "Confirm Application";

        alert(error.message || "Could not submit application.");

    }
}

// Search jobs
searchInput.addEventListener("input", function() {

    const searchText = searchInput.value.toLowerCase();

    const filteredJobs = allJobs.filter(function(job) {

        return (
            job.title.toLowerCase().includes(searchText) ||
            job.company.toLowerCase().includes(searchText) ||
            job.location.toLowerCase().includes(searchText) ||
            job.skills.toLowerCase().includes(searchText)
        );

    });

    displayJobs(filteredJobs);

});
