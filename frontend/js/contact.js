
const contactForm = document.getElementById("contactForm");

contactForm.addEventListener("submit", function(event) {
    event.preventDefault();

    const name = document.getElementById("name").value;
    const email = document.getElementById("email").value;
    const message = document.getElementById("message").value;

    const formMessage = document.getElementById("formMessage");

    if (name && email && message) {
        formMessage.textContent =
            "Thank you! Your message has been received in this demo.";

        formMessage.style.color = "green";

        contactForm.reset();
    }
});
