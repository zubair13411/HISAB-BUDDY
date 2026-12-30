import { initializeApp, type FirebaseApp } from 'firebase/app';
import {
  browserLocalPersistence,
  getAuth,
  setPersistence,
  type Auth,
} from 'firebase/auth';
import type { Firestore } from 'firebase/firestore';

interface AppletFirebaseConfig {
  apiKey?: string;
  authDomain?: string;
  projectId?: string;
  storageBucket?: string;
  messagingSenderId?: string;
  appId?: string;
  firestoreDatabaseId?: string;
}

const localConfigModules = import.meta.glob<AppletFirebaseConfig>(
  '../../firebase-applet-config.json',
  { eager: true, import: 'default' },
);
const appletConfig: AppletFirebaseConfig =
  Object.values(localConfigModules)[0] ?? {};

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
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

function readEnvConfig() {
  const apiKey = import.meta.env.VITE_FIREBASE_API_KEY?.trim();
  const authDomain = import.meta.env.VITE_FIREBASE_AUTH_DOMAIN?.trim();
  const projectId = import.meta.env.VITE_FIREBASE_PROJECT_ID?.trim();
  const storageBucket = import.meta.env.VITE_FIREBASE_STORAGE_BUCKET?.trim();
  const messagingSenderId = import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID?.trim();
  const appId = import.meta.env.VITE_FIREBASE_APP_ID?.trim();
  const databaseId = import.meta.env.VITE_FIREBASE_DATABASE_ID?.trim();

  if (apiKey && authDomain && projectId && storageBucket && messagingSenderId && appId) {
    return {
      config: {
        apiKey,
        authDomain,
        projectId,
        storageBucket,
        messagingSenderId,
        appId,
      },
      databaseId: databaseId || undefined,
    };
  }

  return {
    config: {
      apiKey: appletConfig.apiKey ?? '',
      authDomain: appletConfig.authDomain ?? '',
      projectId: appletConfig.projectId ?? '',
      storageBucket: appletConfig.storageBucket ?? '',
      messagingSenderId: appletConfig.messagingSenderId ?? '',
      appId: appletConfig.appId ?? '',
    },
    databaseId: appletConfig.firestoreDatabaseId || undefined,
  };
}

const { config: firebaseConfig, databaseId } = readEnvConfig();

export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey && firebaseConfig.projectId && firebaseConfig.appId,
);

let initializedApp: FirebaseApp | null = null;
let initializedAuth: Auth | null = null;

if (isFirebaseConfigured) {
  try {
    initializedApp = initializeApp(firebaseConfig);
    initializedAuth = getAuth(initializedApp);
    setPersistence(initializedAuth, browserLocalPersistence).catch(() => {
      // Persistence falls back automatically in private browsing modes
    });
  } catch {
    initializedApp = null;
    initializedAuth = null;
  }
}

export const app: FirebaseApp | null = initializedApp;
export const auth: Auth | null = initializedAuth;

let dbPromise: Promise<Firestore> | null = null;

/**
 * Lazy-loads the Firestore SDK only after authentication is ready or a database
 * operation is needed, keeping /login strictly on React + Router + Firebase Auth.
 */
export function getDb(): Promise<Firestore> {
  if (!app) {
    return Promise.reject(new Error('Firebase is not configured.'));
  }
  const activeApp = app;
  if (!dbPromise) {
    dbPromise = import('firebase/firestore').then(
      ({
        initializeFirestore,
        persistentLocalCache,
        persistentMultipleTabManager,
      }) => {
        const db = initializeFirestore(
          activeApp,
          {
            localCache: persistentLocalCache({
              tabManager: persistentMultipleTabManager(),
            }),
            experimentalAutoDetectLongPolling: true,
          },
          databaseId,
        );
        return db;
      },
    );
  }
  return dbPromise;
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth?.currentUser?.uid ?? null,
      email: auth?.currentUser?.email ?? null,
      emailVerified: auth?.currentUser?.emailVerified ?? null,
      isAnonymous: auth?.currentUser?.isAnonymous ?? null,
      tenantId: auth?.currentUser?.tenantId ?? null,
      providerInfo:
        auth?.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) ?? [],
    },
    operationType,
    path,
  };
  if (import.meta.env.DEV) {
    console.error('Firestore Error:', JSON.stringify(errInfo));
  }
  throw new Error(JSON.stringify(errInfo));
}
