
import { auth, db } from "./firebase.js";

import {
    createUserWithEmailAndPassword,
    signInWithEmailAndPassword,
    signOut,
    updateProfile,
    sendPasswordResetEmail,
    setPersistence,
    browserLocalPersistence,
    browserSessionPersistence
} from "https://www.gstatic.com/firebasejs/13.5.0/firebase-auth.js";

import {
    doc,
    setDoc,
    getDoc,
    serverTimestamp
} from "https://www.gstatic.com/firebasejs/13.5.0/firebase-firestore.js";

const API_URL = "http://127.0.0.1:8000";

// Show messages
function showMessage(text, isSuccess = false) {

    const box = document.getElementById("formMsg");

    if (!box) {
        alert(text);
        return;
    }

    box.textContent = text;
    box.className = isSuccess ? "form-msg ok" : "form-msg";
}

// Loading button
function setLoading(form, isLoading, loadingText) {

    const button = form.querySelector("button[type='submit']");

    if (!button) return;

    if (isLoading) {
        button.dataset.label = button.textContent;
        button.textContent = loadingText;
        button.disabled = true;
    } else {
        button.textContent = button.dataset.label || button.textContent;
        button.disabled = false;
    }
}

// Synchronize Firebase account with backend
async function syncBackendAccount(name, email, password, role) {

    const response = await fetch(`${API_URL}/register`, {

        method: "POST",

        headers: {
            "Content-Type": "application/json"
        },

        body: JSON.stringify({
            name: name,
            email: email,
            password: password,
            role: role
        })

    });

    if (!response.ok) {
        throw new Error("Backend account synchronization failed.");
    }

    const result = await response.json();

    if (
        result.message !== "Registration successful" &&
        result.message !== "Email already registered"
    ) {
        throw new Error(result.message || "Account synchronization failed.");
    }

    return result;
}


// ===================================
// REGISTRATION
// ===================================

const registerForm = document.getElementById("registerForm");

if (registerForm) {

    registerForm.addEventListener("submit", async function(event) {

        event.preventDefault();

        const name = document.getElementById("name").value.trim();

        const email = document.getElementById("email").value.trim();

        const password = document.getElementById("password").value;

        const role = document.getElementById("role").value.toLowerCase();

        if (!["candidate", "recruiter"].includes(role)) {

            showMessage("Please select a valid account role.");
            return;

        }

        setLoading(registerForm, true, "Creating account...");

        showMessage("");

        try {

            // Create Firebase account
            const userCredential = await createUserWithEmailAndPassword(
                auth,
                email,
                password
            );

            const user = userCredential.user;

            // Save user's name
            await updateProfile(user, {
                displayName: name
            });

            // Save information in Firestore
            await setDoc(doc(db, "users", user.uid), {

                name: name,
                email: email,
                role: role,
                createdAt: serverTimestamp()

            });

            // Register account in backend
            try {

                await syncBackendAccount(
                    name,
                    email,
                    password,
                    role
                );

            } catch (backendError) {

                console.error("Backend sync pending:", backendError);

            }

            await signOut(auth);

            showMessage(
                "Registration successful! Redirecting to login...",
                true
            );

            setTimeout(function() {

                window.location.href = "login.html";

            }, 1500);

        } catch (error) {

            console.error(error);

            setLoading(registerForm, false);

            if (error.code === "auth/email-already-in-use") {

                showMessage("This email is already registered.");

            } else if (error.code === "auth/weak-password") {

                showMessage("Please use a stronger password.");

            } else {

                showMessage("Registration failed: " + error.message);

            }

        }

    });

}


// ===================================
// LOGIN
// ===================================

const loginForm = document.getElementById("loginForm");

if (loginForm) {

    loginForm.addEventListener("submit", async function(event) {

        event.preventDefault();

        const email = document.getElementById("email").value.trim();

        const password = document.getElementById("password").value;

        const selectedRole = document.getElementById("role").value.toLowerCase();

        setLoading(loginForm, true, "Signing in...");

        showMessage("");

        try {

            // Remember me
            const remember = document.getElementById("remember");

            await setPersistence(
                auth,
                remember && remember.checked
                    ? browserLocalPersistence
                    : browserSessionPersistence
            );

            // Firebase login
            const userCredential = await signInWithEmailAndPassword(
                auth,
                email,
                password
            );

            const user = userCredential.user;

            // Get user information from Firestore
            const userDoc = await getDoc(doc(db, "users", user.uid));

            if (!userDoc.exists()) {

                await signOut(auth);

                setLoading(loginForm, false);

                showMessage("User profile not found. Please register again.");

                return;

            }

            const userData = userDoc.data();

            const actualRole = userData.role;

            // Check selected role
            if (selectedRole !== actualRole) {

                await signOut(auth);

                setLoading(loginForm, false);

                showMessage("Incorrect account role selected.");

                return;

            }

            // Synchronize Firebase user with backend
            await syncBackendAccount(
                userData.name || user.displayName || email,
                email,
                password,
                actualRole
            );

            // Redirect according to role
            if (actualRole === "candidate") {

                showMessage("Login successful! Redirecting...", true);

                window.location.href = "candidate.html";

            } else if (actualRole === "recruiter") {

                showMessage("Login successful! Redirecting...", true);

                window.location.href = "recruiter.html";

            } else {

                await signOut(auth);

                setLoading(loginForm, false);

                showMessage("Invalid account role.");

            }

        } catch (error) {

            console.error("Login Error:", error);

            setLoading(loginForm, false);

            if (error.code === "auth/invalid-credential") {

                showMessage("Incorrect email or password.");

            } else if (
                error.message &&
                error.message.includes("Backend")
            ) {

                showMessage(
                    "Backend is not responding. Please check that the backend server is running."
                );

            } else {

                showMessage("Login failed: " + error.message);

            }

        }

    });

}


// ===================================
// FORGOT PASSWORD
// ===================================

const forgotLink = document.getElementById("forgotLink");

if (forgotLink) {

    forgotLink.addEventListener("click", async function(event) {

        event.preventDefault();

        const email = document.getElementById("email").value.trim();

        if (!email) {

            showMessage(
                "Enter your email first, then click Forgot password."
            );

            return;

        }

        try {

            await sendPasswordResetEmail(auth, email);

            showMessage(
                "Password reset email sent. Check your inbox.",
                true
            );

        } catch (error) {

            console.error(error);

            if (error.code === "auth/invalid-email") {

                showMessage("Please enter a valid email address.");

            } else {

                showMessage(
                    "Could not send reset email: " + error.message
                );

            }

        }

    });

}
