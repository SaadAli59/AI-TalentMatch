
const API_URL = "http://127.0.0.1:8000";

const container = document.getElementById("applicantsContainer");

async function loadApplicants() {

    container.textContent = "Loading applicants...";

    try {

        const response = await fetch(`${API_URL}/applications`);

        if (!response.ok) {
            throw new Error("Unable to load applications.");
        }

        const applications = await response.json();

        container.innerHTML = "";

        if (applications.length === 0) {
            container.textContent = "No applicants found yet.";
            return;
        }

        applications.forEach(function(app) {

            const card = document.createElement("div");
            card.className = "feature-card";
            card.style.marginBottom = "20px";

            // Job title
            const title = document.createElement("h3");
            title.textContent = app.job_title;

            // Candidate email
            const email = document.createElement("p");
            email.textContent =
                "Candidate Email: " + app.candidate_email;

            // Organization
            const company = document.createElement("p");
            company.textContent =
                "Organization: " + app.company;

            // Resume filename
            const filename = document.createElement("p");
            filename.textContent =
                "Resume: " + (app.resume_filename || "Not available");

            // AI match percentage
            const matchHeading = document.createElement("h3");
            matchHeading.textContent = "AI Resume Match";

            const percentage = document.createElement("h2");
            percentage.textContent =
                (app.match_percentage ?? "N/A") +
                (app.match_percentage !== undefined ? "%" : "");

            // Matched skills
            const matched = document.createElement("p");
            matched.textContent =
                "Matched Skills: " +
                (app.matched_skills?.join(", ") || "None");

            // Missing skills
            const missing = document.createElement("p");
            missing.textContent =
                "Missing Skills: " +
                (app.missing_skills?.join(", ") || "None");

            // AI assessment
            const summaryHeading = document.createElement("h4");
            summaryHeading.textContent = "AI Assessment";

            const summary = document.createElement("p");
            summary.textContent =
                app.ai_summary || "No AI assessment available.";

            // Analysis source
            const source = document.createElement("p");
            source.textContent =
                "Analysis Source: " +
                (app.analysis_source || "Not available");

            // Application status
            const status = document.createElement("p");
            status.textContent =
                "Application Status: " + app.status;

            // Status buttons
            const buttons = document.createElement("div");
            buttons.style.marginTop = "15px";
            buttons.style.display = "flex";
            buttons.style.gap = "10px";
            buttons.style.flexWrap = "wrap";

            ["Shortlisted", "Accepted", "Rejected"].forEach(
                function(newStatus) {

                    const button = document.createElement("button");

                    button.textContent = newStatus;
                    button.className = "btn btn-primary";

                    button.addEventListener("click", function() {
                        updateStatus(app.id, newStatus);
                    });

                    buttons.appendChild(button);

                }
            );

            card.append(
                title,
                email,
                company,
                filename,
                matchHeading,
                percentage,
                matched,
                missing,
                summaryHeading,
                summary,
                source,
                status,
                buttons
            );

            container.appendChild(card);

        });

    } catch (error) {

        console.error(error);

        container.textContent =
            "Could not load applicants. Check your backend server.";

    }
}

// Update application status
async function updateStatus(applicationId, newStatus) {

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
            throw new Error(
                data.detail || data.message || "Status update failed."
            );
        }

        alert("Application status updated to " + newStatus);

        loadApplicants();

    } catch (error) {

        console.error(error);

        alert("Could not update application status.");

    }
}

loadApplicants();
