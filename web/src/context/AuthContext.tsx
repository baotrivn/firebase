import { onAuthStateChanged, type User as FirebaseUser } from "firebase/auth";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { api, ApiError, type PortalUserProfile } from "../lib/api";
import { auth, signInWithGoogle, signOutUser } from "../lib/firebase";

interface AuthContextValue {
  firebaseUser: FirebaseUser | null;
  profile: PortalUserProfile | null;
  unauthorized: boolean;
  loading: boolean;
  error: string | null;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [profile, setProfile] = useState<PortalUserProfile | null>(null);
  const [unauthorized, setUnauthorized] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    return onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      setUnauthorized(false);
      setError(null);

      if (!user) {
        setProfile(null);
        setLoading(false);
        return;
      }

      setLoading(true);
      try {
        const res = await api.getMe();
        setProfile(res.user);
      } catch (err) {
        setProfile(null);
        if (err instanceof ApiError && err.status === 403) {
          setUnauthorized(true);
        } else {
          setError(err instanceof Error ? err.message : "Failed to verify session.");
        }
      } finally {
        setLoading(false);
      }
    });
  }, []);

  const signIn = async () => {
    setError(null);
    await signInWithGoogle();
  };

  const signOut = async () => {
    await signOutUser();
    setProfile(null);
    setUnauthorized(false);
  };

  return (
    <AuthContext.Provider
      value={{ firebaseUser, profile, unauthorized, loading, error, signIn, signOut }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
