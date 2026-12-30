import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  reload,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { COLLECTION_BUSINESSES } from '../constants';
import { useT } from '../i18n/LanguageProvider';
import {
  auth,
  authPersistenceReady,
  assertFirebaseConfigured,
  getDb,
  handleFirestoreError,
  isFirebaseConfigured,
  OperationType,
} from '../lib/firebase';
import { editWithHistory } from '../lib/history';
import type { BusinessProfile, Language } from '../types';

const PENDING_PROFILE_KEY = 'hisab_buddy_pending_profile';

interface PendingProfileDraft {
  uid: string;
  businessName: string;
  ownerName: string;
  preferredLanguage: Language;
}

interface AuthContextValue {
  user: User | null;
  business: BusinessProfile | null;
  authReady: boolean;
  emailVerified: boolean;
  signUp: (input: {
    businessName: string;
    ownerName: string;
    email: string;
    password: string;
  }) => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  logout: (force?: boolean) => Promise<'signed_out' | 'unsynced'>;
  sendResetEmail: (email: string) => Promise<void>;
  resendVerificationEmail: () => Promise<void>;
  refreshVerificationState: () => Promise<void>;
  updateAccountDetails: (input: { businessName: string; ownerName: string }) => Promise<boolean>;
  syncPreferredLanguage: (nextLang: Language) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function toDate(value: unknown): Date {
  if (value instanceof Date) return value;
  if (
    value &&
    typeof value === 'object' &&
    'toDate' in value &&
    typeof (value as { toDate: unknown }).toDate === 'function'
  ) {
    return (value as { toDate: () => Date }).toDate();
  }
  return new Date();
}

function readPendingProfile(uid: string): PendingProfileDraft | null {
  try {
    const raw = window.sessionStorage.getItem(PENDING_PROFILE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PendingProfileDraft;
    if (parsed && parsed.uid === uid) {
      return parsed;
    }
  } catch {
    // Ignore storage issues
  }
  return null;
}

function savePendingProfile(draft: PendingProfileDraft) {
  try {
    window.sessionStorage.setItem(PENDING_PROFILE_KEY, JSON.stringify(draft));
  } catch {
    // Ignore storage issues
  }
}

function clearPendingProfile() {
  try {
    window.sessionStorage.removeItem(PENDING_PROFILE_KEY);
  } catch {
    // Ignore storage issues
  }
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { lang, setLang } = useT();
  const [user, setUser] = useState<User | null>(null);
  const [business, setBusiness] = useState<BusinessProfile | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [emailVerified, setEmailVerified] = useState(false);

  const adoptedLangUidRef = useRef<string | null>(null);
  const inFlightEnsureRef = useRef<Map<string, Promise<void>>>(new Map());
  const signingUpActiveRef = useRef<boolean>(false);

  const ensureBusinessProfile = useCallback(
    async (
      firebaseUser: User,
      explicitMeta?: { businessName: string; ownerName: string; preferredLanguage: Language },
    ) => {
      const uid = firebaseUser.uid;
      const existingPromise = inFlightEnsureRef.current.get(uid);
      if (existingPromise) {
        await existingPromise;
        return;
      }

      const run = (async () => {
        const [{ doc, getDoc, getDocFromServer, serverTimestamp, setDoc }, db] = await Promise.all([
          import('firebase/firestore'),
          getDb(),
        ]);

        const businessRef = doc(db, COLLECTION_BUSINESSES, uid);
        const path = `${COLLECTION_BUSINESSES}/${uid}`;
        try {
          await firebaseUser.getIdToken();

          let exists = false;
          try {
            const serverSnap = await getDocFromServer(businessRef);
            exists = serverSnap.exists();
          } catch {
            const cacheSnap = await getDoc(businessRef);
            exists = cacheSnap.exists();
          }

          if (exists) {
            clearPendingProfile();
            return;
          }

          const pending = explicitMeta ?? readPendingProfile(uid);
          const fallbackEmail = firebaseUser.email ?? 'owner@hisab-buddy.app';
          const fallbackName =
            pending?.ownerName?.trim() ||
            firebaseUser.displayName?.trim() ||
            fallbackEmail.split('@')[0]?.slice(0, 60) ||
            'Owner';
          const safeOwnerName =
            fallbackName.length >= 2 ? fallbackName.slice(0, 60) : `${fallbackName} User`;
          const rawBizName = pending?.businessName?.trim() || `${safeOwnerName}'s Shop`;
          const safeBizName =
            rawBizName.length >= 2 ? rawBizName.slice(0, 80) : `${rawBizName} Shop`;
          const prefLang: Language = pending?.preferredLanguage ?? lang;

          await setDoc(businessRef, {
            ownerId: uid,
            businessName: safeBizName,
            ownerName: safeOwnerName,
            email: fallbackEmail,
            preferredLanguage: prefLang,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          clearPendingProfile();
        } catch (error) {
          try {
            const checkSnap = await getDocFromServer(businessRef);
            if (checkSnap.exists()) {
              clearPendingProfile();
              return;
            }
          } catch {
            // Ignore secondary check error
          }

          if (explicitMeta) {
            savePendingProfile({
              uid,
              businessName: explicitMeta.businessName,
              ownerName: explicitMeta.ownerName,
              preferredLanguage: explicitMeta.preferredLanguage,
            });
          }
          handleFirestoreError(error, OperationType.CREATE, path);
        } finally {
          inFlightEnsureRef.current.delete(uid);
        }
      })();

      inFlightEnsureRef.current.set(uid, run);
      await run;
    },
    [lang],
  );

  useEffect(() => {
    if (!isFirebaseConfigured) {
      setUser(null);
      setBusiness(null);
      setEmailVerified(false);
      setAuthReady(true);
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setEmailVerified(Boolean(nextUser?.emailVerified));
      if (!nextUser) {
        setBusiness(null);
        adoptedLangUidRef.current = null;
      }
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    if (!user) return;
    let active = true;
    let unsubscribe: (() => void) | undefined;
    const uid = user.uid;
    const path = `${COLLECTION_BUSINESSES}/${uid}`;

    void Promise.all([import('firebase/firestore'), getDb()]).then(
      ([{ doc, onSnapshot }, db]) => {
        if (!active) return;
        const businessRef = doc(db, COLLECTION_BUSINESSES, uid);

        unsubscribe = onSnapshot(
          businessRef,
          (snap) => {
            if (!snap.exists()) {
              if (signingUpActiveRef.current) return;
              void ensureBusinessProfile(user).catch(() => {
                // Will retry automatically when connectivity resumes
              });
              return;
            }

            const data = snap.data({ serverTimestamps: 'estimate' });
            const prefLang: Language = data.preferredLanguage === 'bn' ? 'bn' : 'en';
            const profile: BusinessProfile = {
              id: snap.id,
              ownerId: String(data.ownerId ?? uid),
              businessName: String(data.businessName ?? ''),
              ownerName: String(data.ownerName ?? ''),
              email: String(data.email ?? user.email ?? ''),
              preferredLanguage: prefLang,
              createdAt: toDate(data.createdAt),
              updatedAt: toDate(data.updatedAt),
            };
            setBusiness(profile);

            if (adoptedLangUidRef.current !== uid) {
              adoptedLangUidRef.current = uid;
              setLang(prefLang);
            }
          },
          (error) => {
            console.error('Business profile listener failed:', { path, error });
          },
        );
      },
    ).catch((error: unknown) => {
      if (active) {
        console.error('Unable to initialise business profile listener:', { path, error });
      }
    });

    return () => {
      active = false;
      unsubscribe?.();
    };
  }, [user, ensureBusinessProfile, setLang]);

  const signUp = useCallback(
    async (input: {
      businessName: string;
      ownerName: string;
      email: string;
      password: string;
    }) => {
      assertFirebaseConfigured();
      await authPersistenceReady;
      const { businessName, ownerName, email, password } = input;
      signingUpActiveRef.current = true;
      try {
        const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
        savePendingProfile({
          uid: cred.user.uid,
          businessName: businessName.trim(),
          ownerName: ownerName.trim(),
          preferredLanguage: lang,
        });

        await updateProfile(cred.user, { displayName: ownerName.trim() });

        try {
          await ensureBusinessProfile(cred.user, {
            businessName: businessName.trim(),
            ownerName: ownerName.trim(),
            preferredLanguage: lang,
          });
        } catch {
          // Pending profile saved in sessionStorage; retry happens automatically
        }

        auth.languageCode = lang;
        try {
          await sendEmailVerification(cred.user);
        } catch {
          // Non-blocking verification email send
        }
      } finally {
        signingUpActiveRef.current = false;
      }
    },
    [ensureBusinessProfile, lang],
  );

  const login = useCallback(async (email: string, password: string) => {
    assertFirebaseConfigured();
    await authPersistenceReady;
    await signInWithEmailAndPassword(auth, email.trim(), password);
  }, []);

  const logout = useCallback(async (force = false): Promise<'signed_out' | 'unsynced'> => {
    if (!force) {
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        return 'unsynced';
      }
      const [{ waitForPendingWrites }, db] = await Promise.all([
        import('firebase/firestore'),
        getDb(),
      ]);
      const timeout = new Promise<'timeout'>((resolve) => {
        window.setTimeout(() => resolve('timeout'), 8000);
      });
      const result = await Promise.race([
        waitForPendingWrites(db).then(() => 'synced' as const),
        timeout,
      ]);
      if (result === 'timeout') {
        return 'unsynced';
      }
    }
    await signOut(auth);
    return 'signed_out';
  }, []);

  const sendResetEmail = useCallback(
    async (email: string) => {
      assertFirebaseConfigured();
      await authPersistenceReady;
      auth.languageCode = lang;
      await sendPasswordResetEmail(auth, email.trim());
    },
    [lang],
  );

  const resendVerificationEmail = useCallback(async () => {
    assertFirebaseConfigured();
    await authPersistenceReady;
    if (!auth.currentUser) return;
    auth.languageCode = lang;
    await sendEmailVerification(auth.currentUser);
  }, [lang]);

  const refreshVerificationState = useCallback(async () => {
    if (!auth.currentUser) return;
    await reload(auth.currentUser);
    setEmailVerified(Boolean(auth.currentUser.emailVerified));
  }, []);

  const updateAccountDetails = useCallback(
    async (input: { businessName: string; ownerName: string }): Promise<boolean> => {
      if (!user || !business) return false;
      const changed = await editWithHistory({
        collectionPath: COLLECTION_BUSINESSES,
        id: user.uid,
        ownerId: user.uid,
        editorUid: user.uid,
        before: {
          businessName: business.businessName,
          ownerName: business.ownerName,
        },
        changes: {
          businessName: input.businessName.trim(),
          ownerName: input.ownerName.trim(),
        },
      });
      if (changed && auth.currentUser && input.ownerName.trim() !== auth.currentUser.displayName) {
        await updateProfile(auth.currentUser, { displayName: input.ownerName.trim() }).catch(() => {
          // Non-critical auth display name sync
        });
      }
      return changed;
    },
    [user, business],
  );

  const syncPreferredLanguage = useCallback(
    async (nextLang: Language) => {
      if (!user || !business) return;
      const path = `${COLLECTION_BUSINESSES}/${user.uid}`;
      try {
        const [{ doc, serverTimestamp, updateDoc }, db] = await Promise.all([
          import('firebase/firestore'),
          getDb(),
        ]);
        await updateDoc(doc(db, COLLECTION_BUSINESSES, user.uid), {
          preferredLanguage: nextLang,
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      }
    },
    [user, business],
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      business,
      authReady,
      emailVerified,
      signUp,
      login,
      logout,
      sendResetEmail,
      resendVerificationEmail,
      refreshVerificationState,
      updateAccountDetails,
      syncPreferredLanguage,
    }),
    [
      user,
      business,
      authReady,
      emailVerified,
      signUp,
      login,
      logout,
      sendResetEmail,
      resendVerificationEmail,
      refreshVerificationState,
      updateAccountDetails,
      syncPreferredLanguage,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
