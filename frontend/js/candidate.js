
import { auth } from "./firebase.js";

import {
    onAuthStateChanged,
    signOut
} from "https://www.gstatic.com/firebasejs/13.5.0/firebase-auth.js";

const API_URL = "http://127.0.0.1:8000";

const candidateName = document.getElementById("candidateName");
const topUserName = document.getElementById("topUserName");
const userAvatar = document.getElementById("userAvatar");

const totalJobs = document.getElementById("totalJobs");
const totalApplications = document.getElementById("totalApplications");
const shortlistedCount = document.getElementById("shortlistedCount");

const jobList = document.getElementById("jobList");
const applicationList = document.getElementById("applicationList");

const overallMatchScore = document.getElementById("overallMatchScore");
const matchScoreCircle = document.querySelector(".cd-match-circle");

const logoutBtn = document.getElementById("logoutBtn");

let currentUser = null;

// Safe text display
function safeText(value) {
    return String(value ?? "").replace(/[&<>"']/g, function(char) {
        return {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        }[char];
    });
}

// Format status
function formatStatus(status) {
    return String(status || "Pending")
        .replace(/_/g, " ")
        .replace(/\b\w/g, letter => letter.toUpperCase());
}

// Load candidate information
function loadCandidate(user) {
    currentUser = user;

    const name =
        user.displayName ||
        user.email?.split("@")[0] ||
        "Candidate";

    candidateName.textContent = name;
    topUserName.textContent = name;
    userAvatar.textContent = name.charAt(0).toUpperCase();
}

// Fetch jobs
async function loadJobs() {
    try {
        const response = await fetch(`${API_URL}/jobs`);

        if (!response.ok) {
            throw new Error("Unable to load jobs");
        }

        const data = await response.json();

        const jobs = Array.isArray(data)
            ? data
            : data.jobs || [];

        totalJobs.textContent = jobs.length;

        if (jobs.length === 0) {
            jobList.innerHTML =
                '<p class="cd-loading">No jobs available right now.</p>';
            return;
        }

        jobList.innerHTML = jobs.slice(0, 4).map(job => `
            <div class="cd-job-item">
                <div class="cd-item-icon">✦</div>
                <div class="cd-item-content">
                    <h3>${safeText(job.title || "Untitled Job")}</h3>
                    <p>${safeText(job.company || job.organization || "Organization")} 
                    · ${safeText(job.location || "Location not specified")}</p>
                    <span>${safeText(job.job_type || "Job Opportunity")}</span>
                </div>
                <a href="jobs.html" class="cd-item-link">View →</a>
            </div>
        `).join("");

    } catch (error) {
        console.error("Jobs error:", error);
        totalJobs.textContent = "0";
        jobList.innerHTML =
            '<p class="cd-loading">Could not load jobs. Check backend connection.</p>';
    }
}

// Load applications
async function loadApplications() {
    try {
        const response = await fetch(`${API_URL}/applications`);

        if (!response.ok) {
            throw new Error("Unable to load applications");
        }

        const data = await response.json();

        const allApplications = Array.isArray(data)
            ? data
            : data.applications || [];

        const applications = allApplications.filter(app =>
            String(app.candidate_email || "").toLowerCase() ===
            String(currentUser.email || "").toLowerCase()
        );

        totalApplications.textContent = applications.length;

        const shortlisted = applications.filter(app =>
            String(app.status || "").toLowerCase() === "shortlisted"
        );

        shortlistedCount.textContent = shortlisted.length;

        // Calculate average real AI match score
        const scores = applications
            .map(app => Number(
                app.match_percentage ?? app.match_score
            ))
            .filter(score => Number.isFinite(score) && score >= 0 && score <= 100);

        if (scores.length > 0) {
            const average = Math.round(
                scores.reduce((sum, score) => sum + score, 0) / scores.length
            );

            overallMatchScore.textContent = average + "%";

            if (matchScoreCircle) {
                matchScoreCircle.style.background =
                    `conic-gradient(#53c8ff ${average * 3.6}deg, #806bff ${average * 3.6}deg, #273550 ${average * 3.6}deg)`;
            }
        } else {
            overallMatchScore.textContent = "—";
        }

        if (applications.length === 0) {
            applicationList.innerHTML =
                '<p class="cd-loading">You have not applied for any jobs yet.</p>';
            return;
        }

        applicationList.innerHTML = applications
            .slice(-4)
            .reverse()
            .map(app => {
                const status = formatStatus(app.status);
                const score = app.match_percentage ?? app.match_score;

                return `
                    <div class="cd-application-item">
                        <div class="cd-item-icon application-icon">▤</div>

                        <div class="cd-item-content">
                            <h3>${safeText(app.job_title || app.title || "Job Application")}</h3>
                            <p>${safeText(app.company || app.organization || "Organization")}</p>
                            <span class="cd-status">${safeText(status)}</span>
                        </div>

                        <div class="cd-application-score">
                            <strong>${score !== undefined && score !== null && score !== ""
                                ? safeText(score) + "%"
                                : "—"}</strong>
                            <small>AI Match</small>
                        </div>
                    </div>
                `;
            }).join("");

    } catch (error) {
        console.error("Applications error:", error);

        applicationList.innerHTML =
            '<p class="cd-loading">Could not load applications.</p>';
    }
}

// Add styles for job and application rows
const extraStyles = document.createElement("style");

extraStyles.textContent = `
.cd-job-item,
.cd-application-item {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 13px 0;
    border-bottom: 1px solid #24334e;
}

.cd-job-item:last-child,
.cd-application-item:last-child {
    border-bottom: none;
}

.cd-item-icon {
    width: 37px;
    height: 37px;
    min-width: 37px;
    border-radius: 10px;
    display: grid;
    place-items: center;
    background: #1d3863;
    color: #8dbaff;
}

.application-icon {
    background: #302b60;
    color: #b4a3ff;
}

.cd-item-content {
    flex: 1;
    min-width: 0;
}

.cd-item-content h3 {
    color: #edf3ff;
    font-size: 12px;
    margin: 0 0 5px;
}

.cd-item-content p {
    color: #8595b0;
    font-size: 10px;
    margin: 0 0 6px;
}

.cd-item-content span {
    display: inline-block;
    color: #83b5ff;
    background: #1a3153;
    padding: 4px 7px;
    border-radius: 5px;
    font-size: 9px;
}

.cd-item-link {
    color: #82adff !important;
    font-size: 10px;
    white-space: nowrap;
}

.cd-application-score {
    text-align: right;
    min-width: 48px;
}

.cd-application-score strong {
    display: block;
    color: #70d8d2;
    font-size: 13px;
}

.cd-application-score small {
    color: #8292ad;
    font-size: 9px;
}

.cd-status {
    color: #9bd9bd !important;
    background: #173b35 !important;
}
`;

document.head.appendChild(extraStyles);

// Sign out
logoutBtn.addEventListener("click", async function() {
    try {
        await signOut(auth);
        window.location.href = "login.html";
    } catch (error) {
        alert("Unable to sign out. Please try again.");
        console.error(error);
    }
});

// Check Firebase login
onAuthStateChanged(auth, async function(user) {
    if (!user) {
        window.location.href = "login.html";
        return;
    }

    loadCandidate(user);

    await Promise.all([
        loadJobs(),
        loadApplications()
    ]);
});
