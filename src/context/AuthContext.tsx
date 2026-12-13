import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  reload,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import {
  auth,
  db,
  handleFirestoreError,
  OperationType,
  vitapGoogleProvider,
} from '../lib/firebase';
import {
  type BatchYear,
  type HostelBlock,
  isVitapEmailClient,
  type StudentProfile,
  VALIDATION_LIMITS,
} from '../types';

export type AuthGateStatus =
  | 'loading'
  | 'signed_out'
  | 'unverified_email'
  | 'needs_profile'
  | 'ready';

interface SignUpInput {
  email: string;
  password: string;
  displayName: string;
  hostelBlock: HostelBlock;
  batchYear: BatchYear;
}

interface AuthContextValue {
  user: User | null;
  profile: StudentProfile | null;
  status: AuthGateStatus;
  authError: string | null;
  clearAuthError: () => void;
  signUpWithEmail: (input: SignUpInput) => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  signInWithVitapGoogle: () => Promise<void>;
  requestPasswordReset: (email: string) => Promise<void>;
  resendVerificationEmail: () => Promise<void>;
  refreshVerificationStatus: () => Promise<boolean>;
  completeProfile: (displayName: string, hostelBlock: HostelBlock, batchYear: BatchYear) => Promise<void>;
  updateStudentProfile: (displayName: string, hostelBlock: HostelBlock, batchYear: BatchYear) => Promise<void>;
  logout: () => Promise<void>;
  getVerifiedIdToken: () => Promise<string>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const PENDING_PROFILE_KEY = 'vitap_pending_profile_draft';

interface PendingProfileDraft {
  displayName: string;
  hostelBlock: HostelBlock;
  batchYear: BatchYear;
}

async function checkDomainOnServer(email: string): Promise<string> {
  const res = await fetch('/api/auth/check-domain', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email }),
  });
  const data = (await res.json()) as { allowed?: boolean; normalizedEmail?: string; error?: string };
  if (!res.ok || !data.allowed || !data.normalizedEmail) {
    throw new Error(
      data.error ||
        'Only @vitapstudent.ac.in email addresses are permitted on V-Bazaar.',
    );
  }
  return data.normalizedEmail;
}

function mapFirebaseAuthError(err: unknown): string {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code)
      : '';
  switch (code) {
    case 'auth/email-already-in-use':
      return 'An account with this @vitapstudent.ac.in email already exists. Please sign in instead.';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Invalid email or password. Double-check your VIT-AP student credentials.';
    case 'auth/weak-password':
      return 'Choose a stronger password (at least 8 characters with letters and numbers).';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a moment before trying again.';
    case 'auth/popup-closed-by-user':
      return 'Google sign-in window was closed before completing login.';
    case 'auth/operation-not-allowed':
      return 'Email/password sign-in is not yet enabled in the Firebase Console for this project. Enable Email/Password in Firebase Authentication or use VIT-AP Google Sign-In.';
    default:
      return err instanceof Error ? err.message : 'Authentication failed. Please try again.';
  }
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [status, setStatus] = useState<AuthGateStatus>('loading');
  const [authError, setAuthError] = useState<string | null>(null);

  const clearAuthError = useCallback(() => setAuthError(null), []);

  const ensureAccountAndLoadProfile = useCallback(async (firebaseUser: User) => {
    const uid = firebaseUser.uid;
    const email = (firebaseUser.email || '').trim().toLowerCase();

    // Verify token & domain server-side before trusting session
    try {
      const idToken = await firebaseUser.getIdToken();
      const verifyRes = await fetch('/api/auth/verify-session', {
        headers: { Authorization: `Bearer ${idToken}` },
      });
      if (!verifyRes.ok) {
        const body = (await verifyRes.json().catch(() => ({}))) as { error?: string };
        if (verifyRes.status === 403 && !firebaseUser.emailVerified) {
          setUser(firebaseUser);
          setProfile(null);
          setStatus('unverified_email');
          return;
        }
        await signOut(auth);
        setUser(null);
        setProfile(null);
        setStatus('signed_out');
        setAuthError(
          body.error || 'Only verified @vitapstudent.ac.in student accounts may access this marketplace.',
        );
        return;
      }
    } catch {
      // Fallback to strict client + Firestore rule verification if transient network issue
      if (!isVitapEmailClient(email)) {
        await signOut(auth);
        setUser(null);
        setProfile(null);
        setStatus('signed_out');
        setAuthError('Only @vitapstudent.ac.in student accounts are allowed.');
        return;
      }
      if (!firebaseUser.emailVerified) {
        setUser(firebaseUser);
        setProfile(null);
        setStatus('unverified_email');
        return;
      }
    }

    // Ensure private owner-only account record exists (PII isolated in /accounts/{uid})
    const accountPath = `accounts/${uid}`;
    try {
      const accountRef = doc(db, 'accounts', uid);
      const accountSnap = await getDoc(accountRef);
      if (!accountSnap.exists()) {
        await setDoc(accountRef, {
          uid,
          email,
          createdAt: serverTimestamp(),
        });
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, accountPath);
    }

    // Load public profile (no email)
    const profilePath = `profiles/${uid}`;
    try {
      const profileRef = doc(db, 'profiles', uid);
      const profileSnap = await getDoc(profileRef);
      if (profileSnap.exists()) {
        setProfile(profileSnap.data() as StudentProfile);
        setUser(firebaseUser);
        setStatus('ready');
        return;
      }

      // Check if we stored a pending profile draft during email sign-up
      const rawDraft = sessionStorage.getItem(PENDING_PROFILE_KEY);
      if (rawDraft) {
        try {
          const draft = JSON.parse(rawDraft) as PendingProfileDraft;
          if (draft.displayName && draft.hostelBlock && draft.batchYear) {
            const cleanName = draft.displayName.trim().slice(0, VALIDATION_LIMITS.DISPLAY_NAME_MAX);
            await setDoc(profileRef, {
              uid,
              displayName: cleanName,
              hostelBlock: draft.hostelBlock,
              batchYear: draft.batchYear,
              updatedAt: serverTimestamp(),
            });
            sessionStorage.removeItem(PENDING_PROFILE_KEY);
            const createdSnap = await getDoc(profileRef);
            if (createdSnap.exists()) {
              setProfile(createdSnap.data() as StudentProfile);
              setUser(firebaseUser);
              setStatus('ready');
              return;
            }
          }
        } catch {
          sessionStorage.removeItem(PENDING_PROFILE_KEY);
        }
      }

      setUser(firebaseUser);
      setProfile(null);
      setStatus('needs_profile');
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, profilePath);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (!firebaseUser) {
        setUser(null);
        setProfile(null);
        setStatus('signed_out');
        return;
      }

      const email = (firebaseUser.email || '').trim().toLowerCase();
      if (!isVitapEmailClient(email)) {
        await signOut(auth);
        setUser(null);
        setProfile(null);
        setStatus('signed_out');
        setAuthError(
          'Access denied. Only accounts with the exact @vitapstudent.ac.in email domain are permitted.',
        );
        return;
      }

      if (!firebaseUser.emailVerified) {
        setUser(firebaseUser);
        setProfile(null);
        setStatus('unverified_email');
        return;
      }

      try {
        await ensureAccountAndLoadProfile(firebaseUser);
      } catch (err) {
        setAuthError(
          err instanceof Error
            ? 'Unable to verify your VIT-AP account permissions. Please sign in again.'
            : 'Unable to load your profile.',
        );
        setStatus('signed_out');
      }
    });

    return unsubscribe;
  }, [ensureAccountAndLoadProfile]);

  const signUpWithEmail = useCallback(async (input: SignUpInput) => {
    setAuthError(null);
    const normalizedEmail = await checkDomainOnServer(input.email);
    const cleanName = input.displayName.trim();
    if (
      cleanName.length < VALIDATION_LIMITS.DISPLAY_NAME_MIN ||
      cleanName.length > VALIDATION_LIMITS.DISPLAY_NAME_MAX
    ) {
      throw new Error('Display name must be between 2 and 60 characters.');
    }
    if (input.password.length < 8) {
      throw new Error('Password must be at least 8 characters long.');
    }

    try {
      const cred = await createUserWithEmailAndPassword(auth, normalizedEmail, input.password);
      await updateProfile(cred.user, { displayName: cleanName });
      const draft: PendingProfileDraft = {
        displayName: cleanName,
        hostelBlock: input.hostelBlock,
        batchYear: input.batchYear,
      };
      sessionStorage.setItem(PENDING_PROFILE_KEY, JSON.stringify(draft));
      await sendEmailVerification(cred.user);
      setUser(cred.user);
      setStatus('unverified_email');
    } catch (err) {
      const message = mapFirebaseAuthError(err);
      setAuthError(message);
      throw new Error(message);
    }
  }, []);

  const signInWithEmail = useCallback(async (email: string, password: string) => {
    setAuthError(null);
    const normalizedEmail = await checkDomainOnServer(email);
    try {
      const cred = await signInWithEmailAndPassword(auth, normalizedEmail, password);
      await reload(cred.user);
      if (!cred.user.emailVerified) {
        setUser(cred.user);
        setStatus('unverified_email');
      }
    } catch (err) {
      const message = mapFirebaseAuthError(err);
      setAuthError(message);
      throw new Error(message);
    }
  }, []);

  const signInWithVitapGoogle = useCallback(async () => {
    setAuthError(null);
    try {
      const cred = await signInWithPopup(auth, vitapGoogleProvider);
      const email = (cred.user.email || '').trim().toLowerCase();
      try {
        await checkDomainOnServer(email);
      } catch (domainErr) {
        await signOut(auth);
        const message =
          domainErr instanceof Error
            ? domainErr.message
            : 'Only @vitapstudent.ac.in Google accounts are permitted.';
        setAuthError(message);
        throw new Error(message);
      }
    } catch (err) {
      const message = mapFirebaseAuthError(err);
      setAuthError(message);
      throw new Error(message);
    }
  }, []);

  const requestPasswordReset = useCallback(async (email: string) => {
    setAuthError(null);
    const normalizedEmail = await checkDomainOnServer(email);
    try {
      await sendPasswordResetEmail(auth, normalizedEmail);
    } catch (err) {
      const message = mapFirebaseAuthError(err);
      setAuthError(message);
      throw new Error(message);
    }
  }, []);

  const resendVerificationEmail = useCallback(async () => {
    setAuthError(null);
    const current = auth.currentUser;
    if (!current) {
      throw new Error('Please sign in first to resend your verification email.');
    }
    try {
      await sendEmailVerification(current);
    } catch (err) {
      const message = mapFirebaseAuthError(err);
      setAuthError(message);
      throw new Error(message);
    }
  }, []);

  const refreshVerificationStatus = useCallback(async (): Promise<boolean> => {
    setAuthError(null);
    const current = auth.currentUser;
    if (!current) return false;
    await reload(current);
    await current.getIdToken(true);
    if (current.emailVerified) {
      await ensureAccountAndLoadProfile(current);
      return true;
    }
    return false;
  }, [ensureAccountAndLoadProfile]);

  const completeProfile = useCallback(
    async (displayName: string, hostelBlock: HostelBlock, batchYear: BatchYear) => {
      const current = auth.currentUser;
      if (!current) throw new Error('You must be signed in.');
      const cleanName = displayName.trim();
      if (
        cleanName.length < VALIDATION_LIMITS.DISPLAY_NAME_MIN ||
        cleanName.length > VALIDATION_LIMITS.DISPLAY_NAME_MAX
      ) {
        throw new Error('Display name must be between 2 and 60 characters.');
      }

      const path = `profiles/${current.uid}`;
      try {
        await setDoc(doc(db, 'profiles', current.uid), {
          uid: current.uid,
          displayName: cleanName,
          hostelBlock,
          batchYear,
          updatedAt: serverTimestamp(),
        });
        await updateProfile(current, { displayName: cleanName });
        const snap = await getDoc(doc(db, 'profiles', current.uid));
        if (snap.exists()) {
          setProfile(snap.data() as StudentProfile);
          setStatus('ready');
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, path);
      }
    },
    [],
  );

  const updateStudentProfile = useCallback(
    async (displayName: string, hostelBlock: HostelBlock, batchYear: BatchYear) => {
      const current = auth.currentUser;
      if (!current) throw new Error('You must be signed in.');
      const cleanName = displayName.trim();
      if (
        cleanName.length < VALIDATION_LIMITS.DISPLAY_NAME_MIN ||
        cleanName.length > VALIDATION_LIMITS.DISPLAY_NAME_MAX
      ) {
        throw new Error('Display name must be between 2 and 60 characters.');
      }

      const path = `profiles/${current.uid}`;
      try {
        await updateDoc(doc(db, 'profiles', current.uid), {
          displayName: cleanName,
          hostelBlock,
          batchYear,
          updatedAt: serverTimestamp(),
        });
        await updateProfile(current, { displayName: cleanName });
        const snap = await getDoc(doc(db, 'profiles', current.uid));
        if (snap.exists()) {
          setProfile(snap.data() as StudentProfile);
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      }
    },
    [],
  );

  const logout = useCallback(async () => {
    setAuthError(null);
    sessionStorage.removeItem(PENDING_PROFILE_KEY);
    await signOut(auth);
    setUser(null);
    setProfile(null);
    setStatus('signed_out');
  }, []);

  const getVerifiedIdToken = useCallback(async (): Promise<string> => {
    const current = auth.currentUser;
    if (!current) throw new Error('Authentication required.');
    return current.getIdToken();
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        status,
        authError,
        clearAuthError,
        signUpWithEmail,
        signInWithEmail,
        signInWithVitapGoogle,
        requestPasswordReset,
        resendVerificationEmail,
        refreshVerificationStatus,
        completeProfile,
        updateStudentProfile,
        logout,
        getVerifiedIdToken,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
