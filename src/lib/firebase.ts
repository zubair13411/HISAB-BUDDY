import { initializeApp, type FirebaseApp } from 'firebase/app';
import {
  browserLocalPersistence,
  getAuth,
  setPersistence,
  type Auth,
} from 'firebase/auth';
import type { Firestore } from 'firebase/firestore';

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

  // The repository intentionally does not contain a generated Firebase config file.
  // Production and local deployments supply their public Firebase web-app settings via VITE_* variables.
  return {
    config: {
      apiKey: apiKey ?? '',
      authDomain: authDomain ?? '',
      projectId: projectId ?? '',
      storageBucket: storageBucket ?? '',
      messagingSenderId: messagingSenderId ?? '',
      appId: appId ?? '',
    },
    databaseId: databaseId || undefined,
  };
}

const { config: firebaseConfig, databaseId } = readEnvConfig();

export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey &&
    firebaseConfig.authDomain &&
    firebaseConfig.projectId &&
    firebaseConfig.appId,
);

export function assertFirebaseConfigured(): void {
  if (!isFirebaseConfigured) {
    throw new Error(
      'Firebase is not configured. Add VITE_FIREBASE_API_KEY, VITE_FIREBASE_AUTH_DOMAIN, VITE_FIREBASE_PROJECT_ID and VITE_FIREBASE_APP_ID to the hosting environment, then rebuild and redeploy.',
    );
  }
}

export const app: FirebaseApp = initializeApp(firebaseConfig);

export const auth: Auth = getAuth(app);
export const authPersistenceReady: Promise<void> = setPersistence(
  auth,
  browserLocalPersistence,
).catch(() => {
  // Persistence falls back automatically in private browsing modes.
});

let dbPromise: Promise<Firestore> | null = null;

/**
 * Lazy-loads the Firestore SDK only after authentication is ready or a database
 * operation is needed, keeping /login strictly on React + Router + Firebase Auth.
 */
export async function getDb(): Promise<Firestore> {
  assertFirebaseConfigured();
  if (!dbPromise) {
    dbPromise = import('firebase/firestore')
      .then(
        ({ initializeFirestore, persistentLocalCache, persistentMultipleTabManager }) =>
          initializeFirestore(
            app,
            {
              localCache: persistentLocalCache({
                tabManager: persistentMultipleTabManager(),
              }),
              experimentalAutoDetectLongPolling: true,
            },
            databaseId,
          ),
      )
      .catch((error: unknown) => {
        // Allow a later retry after a transient initialisation failure.
        dbPromise = null;
        throw error;
      });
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
      userId: auth.currentUser?.uid ?? null,
      email: auth.currentUser?.email ?? null,
      emailVerified: auth.currentUser?.emailVerified ?? null,
      isAnonymous: auth.currentUser?.isAnonymous ?? null,
      tenantId: auth.currentUser?.tenantId ?? null,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) ?? [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error:', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}
