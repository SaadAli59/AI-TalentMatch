
const organizationForm =
    document.getElementById("organizationForm");

// Load saved organization information
document.addEventListener("DOMContentLoaded", function() {

    document.getElementById("organizationName").value =
        localStorage.getItem("organizationName") || "";

    document.getElementById("organizationType").value =
        localStorage.getItem("organizationType") || "";

    document.getElementById("organizationLocation").value =
        localStorage.getItem("organizationLocation") || "";

    document.getElementById("organizationWebsite").value =
        localStorage.getItem("organizationWebsite") || "";

    document.getElementById("organizationDescription").value =
        localStorage.getItem("organizationDescription") || "";

});

// Save organization information
organizationForm.addEventListener("submit", function(event) {

    event.preventDefault();

    localStorage.setItem(
        "organizationName",
        document.getElementById("organizationName").value
    );

    localStorage.setItem(
        "organizationType",
        document.getElementById("organizationType").value
    );

    localStorage.setItem(
        "organizationLocation",
        document.getElementById("organizationLocation").value
    );

    localStorage.setItem(
        "organizationWebsite",
        document.getElementById("organizationWebsite").value
    );

    localStorage.setItem(
        "organizationDescription",
        document.getElementById("organizationDescription").value
    );

    const message =
        document.getElementById("organizationMessage");

    message.textContent =
        "Organization profile saved successfully!";

    message.style.color = "green";

});
