// File: app/lib/firebase.js
import { initializeApp, getApps, getApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth } from "firebase/auth";
import { getStorage } from "firebase/storage";

const firebaseConfig = {
  apiKey: "AIzaSyDsXtfyrE4zhpunBWUkYz0q0WrDUaBX8KA",
  authDomain: "e4th-736af.firebaseapp.com",
  projectId: "e4th-736af",
  storageBucket: "e4th-736af.firebasestorage.app",
  messagingSenderId: "590533333864",
  appId: "1:590533333864:web:ca6b53097d3bc60cf8bcdd"
};

const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();

export const db = getFirestore(app);
export const auth = getAuth(app);
export const storage = getStorage(app);
