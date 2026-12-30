import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  type User,
} from 'firebase/auth';
import { auth, isFirebaseConfigured, isLocalDevSandbox } from '../lib/firebase';

const DEV_SESSION_KEY = 'up_pharmacy_dev_admin_session';

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function createDevMockUser(email: string): User {
  return { email, uid: 'local-dev-admin' } as User;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState<boolean>(isFirebaseConfigured);

  useEffect(() => {
    if (isLocalDevSandbox) {
      const savedEmail = sessionStorage.getItem(DEV_SESSION_KEY);
      setUser(savedEmail ? createDevMockUser(savedEmail) : null);
      setLoading(false);
      return;
    }

    if (!isFirebaseConfigured || !auth) {
      setUser(null);
      setLoading(false);
      return;
    }

    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setLoading(false);
    });
    return unsub;
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      loading,
      login: async (email: string, password: string) => {
        if (isLocalDevSandbox) {
          const cleanEmail = email.trim().toLowerCase();
          if (cleanEmail === 'demo@pharmacy.local' && password === 'Demo@1234') {
            sessionStorage.setItem(DEV_SESSION_KEY, cleanEmail);
            setUser(createDevMockUser(cleanEmail));
            return;
          }
          const err = new Error('Invalid email or password.') as Error & { code: string };
          err.code = 'auth/invalid-credential';
          throw err;
        }

        if (!auth) {
          throw new Error('Unable to sign in right now. Please try again later.');
        }
        await signInWithEmailAndPassword(auth, email.trim(), password);
      },
      logout: async () => {
        if (isLocalDevSandbox) {
          sessionStorage.removeItem(DEV_SESSION_KEY);
          setUser(null);
          return;
        }
        if (!auth) return;
        await signOut(auth);
      },
    }),
    [user, loading]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
