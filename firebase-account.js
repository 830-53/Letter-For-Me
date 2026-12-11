import { getApps, initializeApp } from "https://www.gstatic.com/firebasejs/13.5.0/firebase-app.js";
import {
  browserLocalPersistence,
  getAuth,
  onAuthStateChanged,
  setPersistence,
  signInWithEmailAndPassword,
  signOut,
} from "https://www.gstatic.com/firebasejs/13.5.0/firebase-auth.js";
import { hasLetterSentToday, saveLetterToFirebase } from "./firebase-storage.js";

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
const auth = getAuth(app);
const accountDialog = document.getElementById("firebase-account-dialog");
const accountOpenButton = document.getElementById("firebase-account-open");
const accountStatus = document.getElementById("firebase-account-status");
const accountMessage = document.getElementById("firebase-account-message");
const loginForm = document.getElementById("firebase-account-login-form");
const loginButton = document.getElementById("firebase-account-login");
const signedInPanel = document.getElementById("firebase-account-signed-in");
const signedInEmail = document.getElementById("firebase-account-email-display");
const signOutButton = document.getElementById("firebase-account-sign-out");

let markAuthReady;
const authReady = new Promise((resolve) => {
  markAuthReady = resolve;
});

window.firebaseAccount = {
  authReady,
  getCurrentUser: () => auth.currentUser,
  hasSentLetterToday: async () => {
    await authReady;
    if (!auth.currentUser) {
      throw new Error("Sign in before checking today's letters.");
    }
    return hasLetterSentToday();
  },
  saveLetter: async (letter) => {
    await authReady;
    if (!auth.currentUser) {
      throw new Error("Sign in before saving a letter.");
    }
    return saveLetterToFirebase(letter);
  },
};

function showSignInError(error) {
  console.error("Firebase sign-in failed:", error);

  if (!accountMessage) {
    return;
  }

  if (error.code === "auth/invalid-credential" || error.code === "auth/user-not-found" || error.code === "auth/wrong-password") {
    accountMessage.textContent = "メールアドレスまたはパスワードを確認してください。";
  } else if (error.code === "auth/too-many-requests") {
    accountMessage.textContent = "ログイン試行が多すぎます。しばらくしてからお試しください。";
  } else {
    accountMessage.textContent = "ログインできませんでした。Firebase Authenticationの設定を確認してください。";
  }
}

accountOpenButton?.addEventListener("click", () => {
  accountDialog?.showModal();
});

loginForm?.addEventListener("submit", async (event) => {
  event.preventDefault();

  const emailInput = document.getElementById("firebase-account-email");
  const passwordInput = document.getElementById("firebase-account-password");
  if (!(emailInput instanceof HTMLInputElement) || !(passwordInput instanceof HTMLInputElement)) {
    return;
  }

  if (loginButton) {
    loginButton.disabled = true;
  }
  if (accountMessage) {
    accountMessage.textContent = "ログインしています...";
  }

  try {
    await setPersistence(auth, browserLocalPersistence);
    await signInWithEmailAndPassword(auth, emailInput.value.trim(), passwordInput.value);
    loginForm.reset();
  } catch (error) {
    showSignInError(error);
  } finally {
    if (loginButton) {
      loginButton.disabled = false;
    }
  }
});

signOutButton?.addEventListener("click", async () => {
  try {
    await signOut(auth);
  } catch (error) {
    console.error("Firebase sign-out failed:", error);
    if (accountMessage) {
      accountMessage.textContent = "ログアウトできませんでした。もう一度お試しください。";
    }
  }
});

onAuthStateChanged(
  auth,
  (user) => {
    markAuthReady();
    if (accountStatus) {
      accountStatus.textContent = user
        ? `${user.email} でログイン中`
        : "Firebase未ログイン";
    }
    if (accountMessage) {
      accountMessage.textContent = user
        ? "ログイン状態はこの端末に保持されます。"
        : "Firebase Authenticationに登録済みのアカウントでログインしてください。";
    }
    if (signedInEmail) {
      signedInEmail.textContent = user ? `${user.email} でログイン中です。` : "";
    }
    if (loginForm) {
      loginForm.hidden = Boolean(user);
    }
    if (signedInPanel) {
      signedInPanel.hidden = !user;
    }
  },
  (error) => {
    markAuthReady();
    console.error("Firebase auth state check failed:", error);
    if (accountStatus) {
      accountStatus.textContent = "Firebase認証を確認できません";
    }
    if (accountMessage) {
      accountMessage.textContent = "認証状態を確認できません。ネットワークを確認して再読み込みしてください。";
    }
  },
);
