
const API_URL = "http://127.0.0.1:8000";

const uploadButton = document.getElementById("uploadBtn");

uploadButton.addEventListener("click", uploadResume);

async function uploadResume() {

    const fileInput = document.getElementById("resumeFile");
    const message = document.getElementById("uploadMessage");
    const resultBox = document.getElementById("analysisResult");

    if (!fileInput.files.length) {
        message.textContent = "Please select a resume first.";
        return;
    }

    const file = fileInput.files[0];

    if (
        !file.name.toLowerCase().endsWith(".pdf") &&
        !file.name.toLowerCase().endsWith(".docx")
    ) {
        message.textContent = "Only PDF and DOCX files are allowed.";
        return;
    }

    const formData = new FormData();
    formData.append("file", file);

    message.textContent = "Uploading and analyzing resume...";
    resultBox.innerHTML = "";

    uploadButton.disabled = true;
    uploadButton.textContent = "Analyzing...";

    try {

        const response = await fetch(
            `${API_URL}/upload-resume`,
            {
                method: "POST",
                body: formData
            }
        );

        const data = await response.json();

        if (!response.ok || data.detail) {
            throw new Error(data.detail || "Resume analysis failed.");
        }

        message.textContent = "Resume analyzed successfully!";

        // Resume heading
        const heading = document.createElement("h3");
        heading.textContent = "Resume Analysis";

        // Filename
        const filename = document.createElement("p");
        filename.textContent = "Resume: " + data.filename;

        // Skills heading
        const skillsHeading = document.createElement("h3");
        skillsHeading.textContent = "Detected Skills";

        // Detected skills
        const skills = document.createElement("p");
        skills.textContent =
            data.detected_skills.length > 0
                ? data.detected_skills.join(", ")
                : "No predefined skills detected.";

        // Summary heading
        const summaryHeading = document.createElement("h3");
        summaryHeading.textContent = "AI Resume Summary";

        // General summary
        const summary = document.createElement("p");
        summary.textContent = data.summary;

        // Analysis source
        const source = document.createElement("p");
        source.textContent =
            "Analysis Source: " + data.analysis_source;

        resultBox.append(
            heading,
            filename,
            skillsHeading,
            skills,
            summaryHeading,
            summary,
            source
        );

    } catch (error) {

        console.error("Resume Analysis Error:", error);

        message.textContent =
            error.message || "Could not connect to backend.";

    } finally {

        uploadButton.disabled = false;
        uploadButton.textContent = "Upload Resume";

    }
}
