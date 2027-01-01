import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

function resolveFirebaseApiKey(raw?: string): string {
  const fallback = 'AIzaSyDVdbfHXHTXh_p9phxAmQIqHWYp8Pa5hqs';
  if (!raw) return fallback;
  const trimmed = raw.trim().replace(/^["']|["']$/g, '');
  if (/^AIza[0-9A-Za-z_-]{30,}$/.test(trimmed)) {
    return trimmed;
  }
  // Handle case where the full Firebase JS config snippet was pasted into VITE_FIREBASE_API_KEY
  const snippetMatch = trimmed.match(/apiKey\s*:\s*["']?(AIza[0-9A-Za-z_-]{30,})["']?/);
  if (snippetMatch?.[1]) {
    return snippetMatch[1];
  }
  const bareMatch = trimmed.match(/(AIza[0-9A-Za-z_-]{30,})/);
  if (bareMatch?.[1]) {
    return bareMatch[1];
  }
  return fallback;
}

function cleanEnvValue(raw: string | undefined, fallback: string): string {
  if (!raw) return fallback;
  const trimmed = raw.trim().replace(/^["']|["']$/g, '');
  return trimmed && !trimmed.includes('import {') && !trimmed.includes('\n') ? trimmed : fallback;
}

export const firebaseConfig = {
  apiKey: resolveFirebaseApiKey(import.meta.env.VITE_FIREBASE_API_KEY),
  authDomain: cleanEnvValue(import.meta.env.VITE_FIREBASE_AUTH_DOMAIN, 'sr-earn-pro.firebaseapp.com'),
  projectId: cleanEnvValue(import.meta.env.VITE_FIREBASE_PROJECT_ID, 'sr-earn-pro'),
  storageBucket: cleanEnvValue(import.meta.env.VITE_FIREBASE_STORAGE_BUCKET, 'sr-earn-pro.firebasestorage.app'),
  messagingSenderId: cleanEnvValue(import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID, '546034357745'),
  appId: cleanEnvValue(import.meta.env.VITE_FIREBASE_APP_ID, '1:546034357745:web:856906b543f7526186e050'),
  measurementId: cleanEnvValue(import.meta.env.VITE_FIREBASE_MEASUREMENT_ID, 'G-3VSP51X9BM'),
};

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
  };
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    operationType,
    path,
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
    },
  };
  console.error('Firestore Error:', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}
