import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';

const OWNER_EMAIL = 'theshivammittal@gmail.com';
const UID_PATTERN = /^[a-zA-Z0-9_-]+$/;
const MAX_DISPLAY_NAME = 100;
const MAX_EMAIL = 254;
const MAX_PHOTO_URL = 2048;

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  photoURL?: string;
  role: 'member' | 'owner';
}

interface AuthContextValue {
  user: User | null;
  profile: UserProfile | null;
  authReady: boolean;
  signingIn: boolean;
  authError: string | null;
  signInWithGoogle: () => Promise<boolean>;
  logout: () => Promise<void>;
  clearAuthError: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function clampString(value: string, max: number): string {
  return value.trim().slice(0, max);
}

function getFriendlyAuthError(err: unknown): string {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code)
      : '';
  switch (code) {
    case 'auth/popup-closed-by-user':
      return 'Sign-in window was closed before completing login.';
    case 'auth/popup-blocked':
      return 'Popup was blocked by your browser. Please allow popups for this site and try again.';
    case 'auth/cancelled-popup-request':
      return 'Another sign-in window is already open.';
    case 'auth/network-request-failed':
      return 'Network error while contacting authentication service. Please check your connection.';
    case 'auth/unauthorized-domain':
      return 'This domain is not yet authorized for Google Sign-In in Firebase Auth settings.';
    default:
      return 'Could not sign in right now. Please try again.';
  }
}

async function syncUserProfile(user: User): Promise<UserProfile | null> {
  if (!user.emailVerified || !user.email || !UID_PATTERN.test(user.uid)) {
    return null;
  }

  const email = clampString(user.email, MAX_EMAIL);
  const displayName =
    clampString(user.displayName || email.split('@')[0] || 'User', MAX_DISPLAY_NAME) || 'User';
  const rawPhoto = user.photoURL?.trim() || '';
  const safePhoto =
    rawPhoto.startsWith('https://') && rawPhoto.length <= MAX_PHOTO_URL ? rawPhoto : undefined;
  const expectedRole: 'member' | 'owner' =
    email.toLowerCase() === OWNER_EMAIL ? 'owner' : 'member';

  const path = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);

  let snap;
  try {
    snap = await getDoc(ref);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  if (!snap.exists()) {
    const createPayload: Record<string, unknown> = {
      uid: user.uid,
      displayName,
      email,
      role: expectedRole,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (safePhoto) {
      createPayload.photoURL = safePhoto;
    }
    try {
      await setDoc(ref, createPayload);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
    return {
      uid: user.uid,
      displayName,
      email,
      photoURL: safePhoto,
      role: expectedRole,
    };
  }

  const data = snap.data() as {
    uid?: string;
    displayName?: string;
    email?: string;
    photoURL?: string;
    role?: 'member' | 'owner';
  };
  const nextPhoto = safePhoto ?? data.photoURL;
  const needsUpdate =
    data.displayName !== displayName ||
    (safePhoto !== undefined && data.photoURL !== safePhoto);

  if (needsUpdate) {
    const updatePayload: Record<string, unknown> = {
      displayName,
      updatedAt: serverTimestamp(),
    };
    if (safePhoto !== undefined) {
      updatePayload.photoURL = safePhoto;
    }
    try {
      await updateDoc(ref, updatePayload);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  }

  return {
    uid: user.uid,
    displayName,
    email: data.email || email,
    photoURL: nextPhoto,
    role: data.role === 'owner' ? 'owner' : 'member',
  };
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      if (!nextUser) {
        setProfile(null);
        setAuthReady(true);
        return;
      }

      try {
        const synced = await syncUserProfile(nextUser);
        setProfile(synced);
      } catch {
        // Keep session active even if optional profile sync hits a transient/quota issue
        setProfile({
          uid: nextUser.uid,
          displayName: nextUser.displayName || nextUser.email?.split('@')[0] || 'User',
          email: nextUser.email || '',
          photoURL: nextUser.photoURL || undefined,
          role:
            nextUser.emailVerified && nextUser.email?.toLowerCase() === OWNER_EMAIL
              ? 'owner'
              : 'member',
        });
      } finally {
        setAuthReady(true);
      }
    });
    return unsubscribe;
  }, []);

  const signInWithGoogle = useCallback(async (): Promise<boolean> => {
    setAuthError(null);
    setSigningIn(true);
    try {
      await signInWithPopup(auth, googleProvider);
      return true;
    } catch (err) {
      setAuthError(getFriendlyAuthError(err));
      return false;
    } finally {
      setSigningIn(false);
    }
  }, []);

  const logout = useCallback(async () => {
    setAuthError(null);
    await signOut(auth);
  }, []);

  const clearAuthError = useCallback(() => setAuthError(null), []);

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        authReady,
        signingIn,
        authError,
        signInWithGoogle,
        logout,
        clearAuthError,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider.');
  return ctx;
}
