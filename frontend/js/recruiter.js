
const API_URL = "http://127.0.0.1:8000";

// Dashboard elements
const jobForm = document.getElementById("jobForm");
const jobList = document.getElementById("postedJobs");
const applicantList = document.getElementById("applicants");

// Statistics
const postedJobsCount = document.getElementById("postedJobsCount");
const totalApplicants = document.getElementById("totalApplicants");
const shortlistedApplicants = document.getElementById("shortlistedApplicants");
const pendingApplicants = document.getElementById("pendingApplicants");

// Post a New Job
jobForm?.addEventListener("submit", postJob);

async function postJob(event) {
    event.preventDefault();

    const job = {
        title: document.getElementById("jobTitle").value.trim(),
        company: document.getElementById("company").value.trim(),
        location: document.getElementById("location").value.trim(),
        skills: document.getElementById("skills").value.trim(),
        description: document.getElementById("description").value.trim()
    };

    try {
        const response = await fetch(`${API_URL}/jobs`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(job)
        });

        const data = await response.json();

        if (!response.ok) {
            alert(data.detail || "Could not post job.");
            return;
        }

        alert(data.message || "Job posted successfully!");

        jobForm.reset();

        loadJobs();

    } catch (error) {
        alert("Could not post job. Check backend.");
    }
}

// Load Posted Jobs
async function loadJobs() {
    if (!jobList) return;

    try {
        const response = await fetch(`${API_URL}/jobs`);

        if (!response.ok) {
            throw new Error("Jobs could not load");
        }

        const jobs = await response.json();

        jobList.innerHTML = "";

        if (!Array.isArray(jobs) || jobs.length === 0) {
            jobList.textContent = "No jobs posted yet.";
            if (postedJobsCount) postedJobsCount.textContent = "0";
            return;
        }

        if (postedJobsCount) {
            postedJobsCount.textContent = jobs.length;
        }

        jobs.forEach(job => {
            const card = document.createElement("div");
            card.className = "rd-job-card";

            const title = document.createElement("h3");
            title.textContent = job.title || "Untitled Job";

            const company = document.createElement("p");
            company.textContent = "Organization: " + (job.company || "Not specified");

            const location = document.createElement("p");
            location.textContent = "Location: " + (job.location || "Not specified");

            const skills = document.createElement("p");
            skills.textContent = "Required Skills: " + (job.skills || "Not specified");

            card.append(title, company, location, skills);
            jobList.appendChild(card);
        });

    } catch (error) {
        jobList.textContent = "Could not load jobs. Check backend.";
    }
}

// Load Candidate Applications
async function loadApplicants() {
    if (!applicantList) return;

    try {
        const response = await fetch(`${API_URL}/applications`);

        if (!response.ok) {
            throw new Error("Applications could not load");
        }

        const applications = await response.json();

        applicantList.innerHTML = "";

        if (!Array.isArray(applications) || applications.length === 0) {
            applicantList.textContent = "No applicants yet.";

            updateStatistics([]);
            return;
        }

        updateStatistics(applications);

        applications.forEach(app => {
            const card = document.createElement("div");
            card.className = "rd-applicant-card";

            const title = document.createElement("h3");
            title.textContent = app.job_title || app.title || "Job Application";

            const email = document.createElement("p");
            email.textContent = "Candidate: " + (app.candidate_email || "Unknown");

            const company = document.createElement("p");
            company.textContent = "Organization: " + (app.company || app.organization || "Not specified");

            const match = document.createElement("p");
            const score = app.match_percentage ?? app.match_score;

            match.textContent = "AI Match Score: " +
                (score !== undefined && score !== null ? score + "%" : "Not available");

            const status = document.createElement("p");
            status.textContent = "Status: " + (app.status || "Pending");

            const buttons = document.createElement("div");
            buttons.className = "rd-action-buttons";

            ["Shortlisted", "Accepted", "Rejected"].forEach(newStatus => {
                const button = document.createElement("button");

                button.textContent = newStatus;
                button.type = "button";
                button.className = "rd-status-btn";

                button.addEventListener("click", () => {
                    updateStatus(app.id, newStatus);
                });

                buttons.appendChild(button);
            });

            card.append(title, email, company, match, status, buttons);
            applicantList.appendChild(card);
        });

    } catch (error) {
        applicantList.textContent = "Could not load applicants. Check backend.";
    }
}

// Update Dashboard Statistics
function updateStatistics(applications) {
    const total = applications.length;

    const shortlisted = applications.filter(app =>
        (app.status || "").toLowerCase() === "shortlisted"
    ).length;

    const pending = applications.filter(app =>
        !["shortlisted", "accepted", "rejected"].includes(
            (app.status || "pending").toLowerCase()
        )
    ).length;

    if (totalApplicants) {
        totalApplicants.textContent = total;
    }

    if (shortlistedApplicants) {
        shortlistedApplicants.textContent = shortlisted;
    }

    if (pendingApplicants) {
        pendingApplicants.textContent = pending;
    }
}

// Update Application Status
async function updateStatus(applicationId, newStatus) {
    if (!applicationId) {
        alert("Application ID is missing.");
        return;
    }

    try {
        const response = await fetch(
            `${API_URL}/applications/${applicationId}`,
            {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    status: newStatus
                })
            }
        );

        const data = await response.json();

        if (!response.ok) {
            alert(data.detail || "Could not update application status.");
            return;
        }

        alert(data.message || `Application ${newStatus.toLowerCase()}!`);

        loadApplicants();

    } catch (error) {
        alert("Could not update application status. Check backend.");
    }
}

// Load Dashboard Data
loadJobs();
loadApplicants();
