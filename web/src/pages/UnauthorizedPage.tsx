import { ShieldAlert } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export function UnauthorizedPage() {
  const { t } = useTranslation();
  const { firebaseUser, signOut } = useAuth();

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 px-6">
      <div className="max-w-md w-full bg-white p-8 rounded-2xl border border-slate-200 shadow-sm text-center">
        <ShieldAlert className="w-10 h-10 text-amber-500 mx-auto mb-4" />
        <h1 className="text-xl font-bold text-slate-900 mb-2">{t("unauthorized.title")}</h1>
        <p className="text-sm text-slate-600 mb-6">
          {t("unauthorized.message", { email: firebaseUser?.email || "" })}
        </p>
        <div className="flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => void signOut()}
            className="px-4 py-2 text-sm font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition cursor-pointer"
          >
            {t("nav.signOut")}
          </button>
          <Link
            to="/"
            className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition"
          >
            {t("unauthorized.backHome")}
          </Link>
        </div>
      </div>
    </div>
  );
}
