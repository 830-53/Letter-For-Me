import { getApps, initializeApp } from "https://www.gstatic.com/firebasejs/13.5.0/firebase-app.js";
import {
  collection,
  doc,
  getDocs,
  getFirestore,
  query,
  runTransaction,
  where,
} from "https://www.gstatic.com/firebasejs/13.5.0/firebase-firestore.js";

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

function getLocalDateKey(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function createAlreadySentTodayError() {
  const error = new Error("A letter has already been sent today.");
  error.code = "letter/already-sent-today";
  return error;
}

export async function hasLetterSentToday() {
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).toISOString();
  const startOfTomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1).toISOString();
  const todayQuery = query(
    collection(db, "letters"),
    where("createdAt", ">=", startOfToday),
    where("createdAt", "<", startOfTomorrow),
  );
  const snapshot = await getDocs(todayQuery);

  return !snapshot.empty;
}

export async function saveLetterToFirebase({ createdAt, deliveryAt, body }) {
  if (typeof createdAt !== "string" || Number.isNaN(Date.parse(createdAt))) {
    throw new TypeError("createdAt must be a valid date string.");
  }
  if (typeof deliveryAt !== "string" || Number.isNaN(Date.parse(deliveryAt))) {
    throw new TypeError("deliveryAt must be a valid date string.");
  }
  if (typeof body !== "string" || !body.trim()) {
    throw new TypeError("body must be a non-empty string.");
  }

  if (await hasLetterSentToday()) {
    throw createAlreadySentTodayError();
  }

  const letterRef = doc(db, "letters", `daily-${getLocalDateKey(new Date())}`);
  await runTransaction(db, async (transaction) => {
    const existingLetter = await transaction.get(letterRef);
    if (existingLetter.exists()) {
      throw createAlreadySentTodayError();
    }

    transaction.set(letterRef, {
      createdAt,
      deliveryAt,
      body,
    });
  });

  return letterRef.id;
}
