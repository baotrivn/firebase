import type {
  AllowlistUser,
  AssetRecord,
  AssetTreeNode,
  CreateAssetInput,
  MaintenanceLogEntry,
  UserRole,
} from "@baotrivn/domain";
import { auth } from "./firebase";

export interface PortalUserProfile {
  uid: string;
  email: string;
  displayName?: string;
  photoURL?: string;
  role: UserRole;
}

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly code?: string
  ) {
    super(message);
  }
}

async function getAuthHeaders(): Promise<HeadersInit> {
  const user = auth.currentUser;
  if (!user) throw new ApiError("Not signed in", 401);
  const token = await user.getIdToken();
  return {
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json",
  };
}

async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const headers = await getAuthHeaders();
  const res = await fetch(`/api${path}`, {
    ...init,
    headers: {
      ...headers,
      ...(init?.headers || {}),
    },
  });

  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as { error?: string; code?: string };
    throw new ApiError(body.error || `Request failed (${res.status})`, res.status, body.code);
  }

  return (await res.json()) as T;
}

export const api = {
  getMe: () => apiFetch<{ user: PortalUserProfile }>("/me"),

  listAssets: () => apiFetch<{ assets: AssetRecord[]; tree: AssetTreeNode[] }>("/assets"),

  getAsset: (id: string) =>
    apiFetch<{ asset: AssetRecord; maintenance: MaintenanceLogEntry[] }>(
      `/assets/${encodeURIComponent(id)}`
    ),

  createAsset: (input: CreateAssetInput) =>
    apiFetch<{ asset: AssetRecord }>("/assets", {
      method: "POST",
      body: JSON.stringify(input),
    }),

  seedVault: () =>
    apiFetch<{ seeded: boolean }>("/vault/seed", {
      method: "POST",
    }),

  listAdminUsers: () => apiFetch<{ users: AllowlistUser[] }>("/admin/users"),

  upsertAdminUser: (email: string, role: UserRole) =>
    apiFetch<{ user: AllowlistUser }>("/admin/users", {
      method: "PUT",
      body: JSON.stringify({ email, role }),
    }),

  removeAdminUser: (email: string) =>
    apiFetch<{ removed: string }>(`/admin/users/${encodeURIComponent(email)}`, {
      method: "DELETE",
    }),

  async downloadVaultZip(): Promise<void> {
    const headers = await getAuthHeaders();
    const res = await fetch("/api/vault/export.zip", { headers });
    if (!res.ok) throw new ApiError("Failed to export vault ZIP", res.status);
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `baotrivn-vault-${new Date().toISOString().slice(0, 10)}.zip`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  },
};
