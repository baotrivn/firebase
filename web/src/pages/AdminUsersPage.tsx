import type { AllowlistUser, UserRole } from "@baotrivn/domain";
import { ArrowLeft, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { api } from "../lib/api";

export function AdminUsersPage() {
  const { t } = useTranslation();
  const { profile } = useAuth();
  const [users, setUsers] = useState<AllowlistUser[]>([]);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<UserRole>("viewer");
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    try {
      const res = await api.listAdminUsers();
      setUsers(res.users);
    } catch (err) {
      setError(err instanceof Error ? err.message : t("common.error"));
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await api.upsertAdminUser(email, role);
      setEmail("");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : t("common.error"));
    }
  };

  const handleRemove = async (targetEmail: string) => {
    setError(null);
    try {
      await api.removeAdminUser(targetEmail);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : t("common.error"));
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 p-6">
      <div className="max-w-3xl mx-auto space-y-6">
        <Link
          to="/app"
          className="inline-flex items-center gap-1.5 text-sm text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="w-4 h-4" />
          {t("nav.assets")}
        </Link>

        <div>
          <h1 className="text-2xl font-bold text-slate-900">{t("admin.title")}</h1>
          <p className="text-sm text-slate-600 mt-1">{t("admin.subtitle")}</p>
        </div>

        {error && (
          <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">
            {error}
          </div>
        )}

        <form
          onSubmit={handleSave}
          className="bg-white p-5 rounded-xl border border-slate-200 flex flex-col sm:flex-row gap-3"
        >
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="user@gmail.com"
            className="flex-1 px-3 py-2 text-sm border border-slate-300 rounded-lg"
          />
          <select
            value={role}
            onChange={(e) => setRole(e.target.value as UserRole)}
            className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
          >
            <option value="viewer">{t("roles.viewer")}</option>
            <option value="editor">{t("roles.editor")}</option>
            <option value="admin">{t("roles.admin")}</option>
          </select>
          <button
            type="submit"
            className="px-4 py-2 text-sm font-medium text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg cursor-pointer"
          >
            {t("admin.addOrUpdate")}
          </button>
        </form>

        <div className="bg-white rounded-xl border border-slate-200 divide-y divide-slate-100">
          {users.length === 0 ? (
            <p className="p-5 text-sm text-slate-500">{t("admin.empty")}</p>
          ) : (
            users.map((u) => (
              <div key={u.email} className="p-4 flex items-center justify-between text-sm">
                <div>
                  <div className="font-medium text-slate-900">{u.email}</div>
                  <div className="text-xs text-slate-500">{t(`roles.${u.role}`)}</div>
                </div>
                {u.email !== profile?.email && (
                  <button
                    type="button"
                    onClick={() => void handleRemove(u.email)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-xs text-red-600 hover:bg-red-50 rounded-lg cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    {t("admin.remove")}
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
