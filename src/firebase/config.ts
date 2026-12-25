import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import {
  collection,
  getDocsFromServer,
  getFirestore,
  limit,
  query,
  where,
} from 'firebase/firestore';
import { getStorage } from 'firebase/storage';

interface LocalFirebaseAppletConfig {
  apiKey?: string;
  authDomain?: string;
  projectId?: string;
  storageBucket?: string;
  messagingSenderId?: string;
  appId?: string;
  firestoreDatabaseId?: string;
}

// Optional local config fallback (excluded from GitHub via .gitignore).
// Uses import.meta.glob so fresh GitHub clones build cleanly using VITE_FIREBASE_* env vars alone.
const localConfigModules = import.meta.glob<{
  default: LocalFirebaseAppletConfig;
}>('../../firebase-applet-config.json', { eager: true });
const appletConfig: LocalFirebaseAppletConfig =
  Object.values(localConfigModules)[0]?.default ?? {};

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || appletConfig.apiKey || '',
  authDomain:
    import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || appletConfig.authDomain || '',
  projectId:
    import.meta.env.VITE_FIREBASE_PROJECT_ID || appletConfig.projectId || '',
  storageBucket:
    import.meta.env.VITE_FIREBASE_STORAGE_BUCKET ||
    appletConfig.storageBucket ||
    '',
  messagingSenderId:
    import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID ||
    appletConfig.messagingSenderId ||
    '',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || appletConfig.appId || '',
};

const databaseId =
  import.meta.env.VITE_FIREBASE_DATABASE_ID ||
  appletConfig.firestoreDatabaseId ||
  '(default)';

export const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app, databaseId);
export const storage = getStorage(app);

export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export const FIREBASE_PROJECT_ID = firebaseConfig.projectId;
export const FIREBASE_DATABASE_ID = databaseId;

async function testConnection() {
  if (!firebaseConfig.projectId || !firebaseConfig.apiKey) {
    console.error(
      'Missing Firebase configuration. Copy .env.example to .env and fill in your VITE_FIREBASE_* values.',
    );
    return;
  }
  try {
    await getDocsFromServer(
      query(
        collection(db, 'items'),
        where('itemType', 'in', ['lost', 'found']),
        limit(1),
      ),
    );
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error(
        'Firestore client is offline. Please verify your Firebase configuration and network connection.',
      );
    }
  }
}

void testConnection();
