import type { NextFunction, Request, Response } from "express";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";
import type { AllowlistUser, UserRole } from "@baotrivn/domain";

export interface AuthenticatedUser {
  uid: string;
  email: string;
  displayName?: string;
  photoURL?: string;
  role: UserRole;
}

export interface AuthenticatedRequest extends Request {
  user?: AuthenticatedUser;
}

const ROLE_WEIGHT: Record<UserRole, number> = {
  viewer: 1,
  editor: 2,
  admin: 3,
};

const USERS_COLLECTION = "allowlist_users";

function getBootstrapAdminEmails(): Set<string> {
  const raw = process.env.INITIAL_ADMIN_EMAILS || "";
  return new Set(
    raw
      .split(",")
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean)
  );
}

export async function resolveUserRole(email: string): Promise<UserRole | null> {
  const normalized = email.trim().toLowerCase();
  const db = getFirestore();
  const docRef = db.collection(USERS_COLLECTION).doc(normalized);
  const snap = await docRef.get();

  if (snap.exists) {
    const data = snap.data() as Partial<AllowlistUser>;
    if (data.role === "admin" || data.role === "editor" || data.role === "viewer") {
      return data.role;
    }
  }

  // Bootstrap admin seeding via INITIAL_ADMIN_EMAILS (ADR-0001)
  if (getBootstrapAdminEmails().has(normalized)) {
    const seeded: AllowlistUser = {
      email: normalized,
      role: "admin",
      addedAt: new Date().toISOString(),
      addedBy: "system:bootstrap",
    };
    await docRef.set(seeded, { merge: true });
    return "admin";
  }

  return null;
}

export async function listAllowlistUsers(): Promise<AllowlistUser[]> {
  const db = getFirestore();
  const snapshot = await db.collection(USERS_COLLECTION).orderBy("email").get();
  return snapshot.docs.map((d) => d.data() as AllowlistUser);
}

export async function upsertAllowlistUser(
  email: string,
  role: UserRole,
  addedBy: string,
  displayName?: string
): Promise<AllowlistUser> {
  const normalized = email.trim().toLowerCase();
  if (!normalized || !normalized.includes("@")) {
    throw new Error("Invalid email address.");
  }

  const record: AllowlistUser = {
    email: normalized,
    role,
    ...(displayName ? { displayName } : {}),
    addedAt: new Date().toISOString(),
    addedBy,
  };

  await getFirestore().collection(USERS_COLLECTION).doc(normalized).set(record, { merge: true });
  return record;
}

export async function removeAllowlistUser(email: string): Promise<void> {
  const normalized = email.trim().toLowerCase();
  await getFirestore().collection(USERS_COLLECTION).doc(normalized).delete();
}

/**
 * Verifies the Firebase ID token and checks the allowlist + RBAC role.
 */
export function authenticate(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) {
    res.status(401).json({ error: "Missing or invalid Authorization header." });
    return;
  }

  const idToken = header.slice("Bearer ".length).trim();

  getAuth()
    .verifyIdToken(idToken)
    .then(async (decoded) => {
      const email = decoded.email?.toLowerCase();
      if (!email) {
        res.status(403).json({ error: "Authenticated account has no email address." });
        return;
      }

      const role = await resolveUserRole(email);
      if (!role) {
        res.status(403).json({
          error: "Account is not on the BaoTriVN allowlist.",
          code: "NOT_ALLOWLISTED",
          email,
        });
        return;
      }

      req.user = {
        uid: decoded.uid,
        email,
        displayName: decoded.name,
        photoURL: decoded.picture,
        role,
      };
      next();
    })
    .catch((err) => {
      console.error("Auth verification failed:", err instanceof Error ? err.message : err);
      res.status(401).json({ error: "Invalid or expired authentication token." });
    });
}

export function requireRole(minRole: UserRole) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ error: "Unauthenticated." });
      return;
    }
    if (ROLE_WEIGHT[req.user.role] < ROLE_WEIGHT[minRole]) {
      res.status(403).json({
        error: `Insufficient permissions. Requires "${minRole}" role.`,
        currentRole: req.user.role,
      });
      return;
    }
    next();
  };
}
