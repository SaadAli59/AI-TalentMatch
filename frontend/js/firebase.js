
import { initializeApp } from "https://www.gstatic.com/firebasejs/13.5.0/firebase-app.js";

import { getAuth } from "https://www.gstatic.com/firebasejs/13.5.0/firebase-auth.js";

import { getFirestore } from "https://www.gstatic.com/firebasejs/13.5.0/firebase-firestore.js";

// Firebase project configuration
const firebaseConfig = {
    apiKey: "AIzaSyDUDY21_VgAyVEw5uu448poDcNgb_Ok_xo",
    authDomain: "p4ai-semister-projectect.firebaseapp.com",
    projectId: "p4ai-semister-projectect",
    storageBucket: "p4ai-semister-projectect.firebasestorage.app",
    messagingSenderId: "282674175561",
    appId: "1:282674175561:web:6da188613f86a7f35ca998"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Authentication
const auth = getAuth(app);

// Initialize Firestore
const db = getFirestore(app);

// Export Firebase services
export { app, auth, db };
