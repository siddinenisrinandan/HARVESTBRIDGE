/**
 * Firebase (Google sign-in) for the website.
 * The web config below is public by design — it ships in every Firebase website.
 * Fill it in frontend/.env (VITE_FIREBASE_*). No secret keys belong here.
 */
import { initializeApp, getApps, type FirebaseApp } from "firebase/app";
import { getAuth, GoogleAuthProvider, type Auth } from "firebase/auth";

const config = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY as string | undefined,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN as string | undefined,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID as string | undefined,
  appId: (import.meta.env.VITE_FIREBASE_APP_ID as string | undefined) || undefined,
};

/** true once the four VITE_FIREBASE_* values are filled in */
// appId is optional for sign-in; apiKey, authDomain and projectId are required
export const firebaseReady = Boolean(config.apiKey && config.authDomain && config.projectId);

const app: FirebaseApp | null = firebaseReady ? (getApps()[0] ?? initializeApp(config)) : null;
export const firebaseAuth: Auth | null = app ? getAuth(app) : null;

export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: "select_account" }); // let people pick which Google account
