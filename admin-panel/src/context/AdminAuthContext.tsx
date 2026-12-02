import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  User,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
} from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { auth, db } from '../firebase/config';

const ACCESS_DENIED_MESSAGE = 'Access denied. You are not an administrator.';

interface AdminAuthContextValue {
  adminUser: User | null;
  isAdmin: boolean;
  initializing: boolean;
  authError: string | null;
  loginAdmin: (email: string, password: string) => Promise<void>;
  logoutAdmin: () => Promise<void>;
  clearAuthError: () => void;
}

const AdminAuthContext = createContext<AdminAuthContextValue | undefined>(undefined);

async function verifyAdminRole(uid: string): Promise<boolean> {
  const userSnap = await getDoc(doc(db, 'users', uid));
  if (!userSnap.exists()) return false;
  const data = userSnap.data();
  return data?.role === 'admin' && (data?.status === undefined || data?.status === 'active');
}

export const AdminAuthProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [adminUser, setAdminUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [initializing, setInitializing] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (firebaseUser) => {
      if (!firebaseUser) {
        setAdminUser(null);
        setIsAdmin(false);
        setInitializing(false);
        return;
      }

      try {
        const hasAdminRole = await verifyAdminRole(firebaseUser.uid);
        if (!hasAdminRole) {
          await signOut(auth);
          setAdminUser(null);
          setIsAdmin(false);
          setAuthError(ACCESS_DENIED_MESSAGE);
        } else {
          setAdminUser(firebaseUser);
          setIsAdmin(true);
          setAuthError(null);
        }
      } catch {
        await signOut(auth);
        setAdminUser(null);
        setIsAdmin(false);
        setAuthError(ACCESS_DENIED_MESSAGE);
      } finally {
        setInitializing(false);
      }
    });

    return unsub;
  }, []);

  const loginAdmin = async (email: string, password: string) => {
    setAuthError(null);
    const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
    const hasAdminRole = await verifyAdminRole(cred.user.uid);
    if (!hasAdminRole) {
      await signOut(auth);
      setAdminUser(null);
      setIsAdmin(false);
      setAuthError(ACCESS_DENIED_MESSAGE);
      throw new Error(ACCESS_DENIED_MESSAGE);
    }
    setAdminUser(cred.user);
    setIsAdmin(true);
  };

  const logoutAdmin = async () => {
    setAuthError(null);
    setIsAdmin(false);
    setAdminUser(null);
    await signOut(auth);
  };

  const clearAuthError = () => setAuthError(null);

  return (
    <AdminAuthContext.Provider
      value={{
        adminUser,
        isAdmin,
        initializing,
        authError,
        loginAdmin,
        logoutAdmin,
        clearAuthError,
      }}
    >
      {children}
    </AdminAuthContext.Provider>
  );
};

export function useAdminAuth(): AdminAuthContextValue {
  const ctx = useContext(AdminAuthContext);
  if (!ctx) {
    throw new Error('useAdminAuth must be used within AdminAuthProvider');
  }
  return ctx;
}
