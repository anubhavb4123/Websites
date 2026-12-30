import { initializeApp, getApps, type FirebaseApp } from 'firebase/app';
import { getAuth, type Auth } from 'firebase/auth';
import { getDatabase, type Database } from 'firebase/database';

const env = import.meta.env;

const firebaseConfig = {
  apiKey: env.VITE_FIREBASE_API_KEY?.trim() || '',
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN?.trim() || '',
  databaseURL: env.VITE_FIREBASE_DATABASE_URL?.trim() || '',
  projectId: env.VITE_FIREBASE_PROJECT_ID?.trim() || '',
  storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET?.trim() || '',
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID?.trim() || '',
  appId: env.VITE_FIREBASE_APP_ID?.trim() || '',
};

const placeholderValues = new Set([
  '',
  'your-api-key-here',
  'your-project-id',
  'your-project-id.firebaseapp.com',
]);

export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey &&
    !placeholderValues.has(firebaseConfig.apiKey) &&
    firebaseConfig.databaseURL &&
    firebaseConfig.databaseURL.startsWith('https://') &&
    !firebaseConfig.databaseURL.includes('your-project-id') &&
    firebaseConfig.projectId &&
    !placeholderValues.has(firebaseConfig.projectId) &&
    firebaseConfig.authDomain &&
    firebaseConfig.appId
);

// Active only when Firebase credentials are NOT configured AND either running locally in Vite dev
// or explicitly built as a standalone client-demo showcase (`VITE_DEMO_MODE=true`).
// Always false for real customer production builds.
export const isLocalDevSandbox =
  !isFirebaseConfigured &&
  (import.meta.env.DEV || env.VITE_DEMO_MODE?.trim().toLowerCase() === 'true');

let app: FirebaseApp | null = null;
let auth: Auth | null = null;
let db: Database | null = null;
let initError: string | null = null;

if (isFirebaseConfigured) {
  try {
    app = getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig);
    auth = getAuth(app);
    db = getDatabase(app);
  } catch (err) {
    initError = err instanceof Error ? err.message : 'Failed to initialize Firebase.';
  }
}

export { app, auth, db, initError };
