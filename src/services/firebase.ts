import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyA6iMmDJHLFYYqEwL_lVDvikVRkvTzr06w",
  authDomain: "studnet-99cac.firebaseapp.com",
  projectId: "studnet-99cac",
  storageBucket: "studnet-99cac.firebasestorage.app",
  messagingSenderId: "767682043722",
  appId: "1:767682043722:web:02d6531f616096539cabb3",
  measurementId: "G-6518FJRD78"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);
const auth = getAuth(app);
const db = getFirestore(app);
const storage = getStorage(app);

export { app, analytics, auth, db, storage };
