
const profileForm = document.getElementById("profileForm");

// Load saved profile
document.addEventListener("DOMContentLoaded", function() {
    document.getElementById("fullName").value =
        localStorage.getItem("profileName") || "";

    document.getElementById("email").value =
        localStorage.getItem("profileEmail") || "";

    document.getElementById("education").value =
        localStorage.getItem("profileEducation") || "";

    document.getElementById("skills").value =
        localStorage.getItem("profileSkills") || "";
});

// Save profile
profileForm.addEventListener("submit", function(event) {
    event.preventDefault();

    localStorage.setItem(
        "profileName",
        document.getElementById("fullName").value
    );

    localStorage.setItem(
        "profileEmail",
        document.getElementById("email").value
    );

    localStorage.setItem(
        "profileEducation",
        document.getElementById("education").value
    );

    localStorage.setItem(
        "profileSkills",
        document.getElementById("skills").value
    );

    document.getElementById("profileMessage").textContent =
        "Profile saved successfully!";

    document.getElementById("profileMessage").style.color = "green";
});
