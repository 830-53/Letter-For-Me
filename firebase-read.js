import { getApps, initializeApp } from "https://www.gstatic.com/firebasejs/13.5.0/firebase-app.js";
import { collection, getDocs, getFirestore } from "https://www.gstatic.com/firebasejs/13.5.0/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyCYK-TY_zr9VRnfBMSj8lXluwzY044K8G0",
  authDomain: "letter-for-me.firebaseapp.com",
  projectId: "letter-for-me",
  storageBucket: "letter-for-me.firebasestorage.app",
  messagingSenderId: "95171780609",
  appId: "1:95171780609:web:cd76c3e9d5ac69b3bd6000",
  measurementId: "G-4XTGYT8YS1",
};

const appName = "letter-for-me-storage";
const app = getApps().find((existingApp) => existingApp.name === appName)
  || initializeApp(firebaseConfig, appName);
const db = getFirestore(app);

export async function loadLettersFromFirebase() {
  const snapshot = await getDocs(collection(db, "letters"));

  return snapshot.docs.map((document) => ({
    ...document.data(),
    id: document.id,
  }));
}
