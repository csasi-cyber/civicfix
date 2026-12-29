
import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";
import { getAuth } from "firebase/auth";

// Your Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyCa2iBjSlgsMtwkosOdtIdqf5Uc2aFQWio",
  authDomain: "civixfix-6fa28.firebaseapp.com",
  projectId: "civixfix-6fa28",
  storageBucket: "civixfix-6fa28.firebasestorage.app",
  messagingSenderId: "1054505637923",
  appId: "1:1054505637923:web:f1a17e408539c9aaadb996"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Firebase services
export const db = getFirestore(app);
export const storage = getStorage(app);
export const auth = getAuth(app);
