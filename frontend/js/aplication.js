
import { auth } from "./firebase.js";

import {
    onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/13.5.0/firebase-auth.js";

const API_URL = "http://127.0.0.1:8000";

const container = document.getElementById("applicationsContainer");

// Check logged-in candidate
onAuthStateChanged(auth, function(user) {

    if (!user) {
        container.textContent = "Please login to view your applications.";
        return;
    }

    if (!user.email) {
        container.textContent = "Your account email could not be found.";
        return;
    }

    loadApplications(user.email);

});

// Load applications
async function loadApplications(email) {

    container.textContent = "Loading your applications...";

    try {

        const response = await fetch(`${API_URL}/applications`);

        if (!response.ok) {
            throw new Error("Backend request failed.");
        }

        const applications = await response.json();

        const myApplications = applications.filter(function(app) {

            return app.candidate_email &&
                app.candidate_email.trim().toLowerCase() ===
                email.trim().toLowerCase();

        });

        container.innerHTML = "";

        if (myApplications.length === 0) {
            container.textContent = "You have not applied for any jobs yet.";
            return;
        }

        // Display candidate applications
        myApplications.forEach(function(app) {

            const card = document.createElement("div");
            card.className = "feature-card";
            card.style.marginBottom = "20px";

            const title = document.createElement("h3");
            title.textContent = app.job_title;

            const organization = document.createElement("p");
            organization.textContent =
                "Organization: " + app.company;

            const filename = document.createElement("p");
            filename.textContent =
                "Resume: " + (app.resume_filename || "Not available");

            const matchHeading = document.createElement("h3");
            matchHeading.textContent = "AI Resume Match";

            const percentage = document.createElement("h2");
            percentage.textContent =
                app.match_percentage !== undefined
                    ? app.match_percentage + "%"
                    : "Not available";

            const matched = document.createElement("p");
            matched.textContent =
                "Matched Skills: " +
                (app.matched_skills?.join(", ") || "None");

            const missing = document.createElement("p");
            missing.textContent =
                "Missing Skills: " +
                (app.missing_skills?.join(", ") || "None");

            const summaryHeading = document.createElement("h4");
            summaryHeading.textContent = "AI Assessment";

            const summary = document.createElement("p");
            summary.textContent =
                app.ai_summary || "No AI assessment available.";

            const source = document.createElement("p");
            source.textContent =
                "Analysis Source: " +
                (app.analysis_source || "Not available");

            const status = document.createElement("p");
            status.textContent =
                "Application Status: " + app.status;

            card.append(
                title,
                organization,
                filename,
                matchHeading,
                percentage,
                matched,
                missing,
                summaryHeading,
                summary,
                source,
                status
            );

            container.appendChild(card);

        });

    } catch (error) {

        console.error("Applications Error:", error);

        container.textContent =
            "Could not load applications. Please check your backend connection.";

    }

}
