
const API_URL = "http://127.0.0.1:8000";

const jobForm = document.getElementById("jobForm");

jobForm.addEventListener("submit", async function(event) {

    event.preventDefault();

    const jobData = {
        title: document.getElementById("jobTitle").value,
        company: document.getElementById("company").value,
        location: document.getElementById("location").value,
        skills: document.getElementById("skills").value,
        description: document.getElementById("description").value
    };

    const message = document.getElementById("jobMessage");

    message.textContent = "Publishing job...";

    try {

        const response = await fetch(`${API_URL}/jobs`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(jobData)
        });

        const data = await response.json();

        if (!response.ok) {
            message.textContent = data.detail || "Could not publish job.";
            return;
        }

        message.textContent = "Job published successfully!";
        message.style.color = "green";

        jobForm.reset();

    } catch (error) {

        message.textContent =
            "Backend connection failed. Please check your server.";

    }

});