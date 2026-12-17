import { FolderTree, Globe, ShieldCheck, Archive } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { setAppLanguage } from "../i18n";

export function WelcomePage() {
  const { t, i18n } = useTranslation();
  const { profile, loading, signIn, error } = useAuth();
  const currentLang = i18n.language === "vi" ? "vi" : "en";

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-b from-slate-50 to-slate-100">
      <header className="border-b border-slate-200 bg-white/80 backdrop-blur">
        <div className="max-w-5xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2 font-semibold text-lg text-slate-900">
            <FolderTree className="w-5 h-5 text-emerald-600" />
            <span>{t("brand.name")}</span>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setAppLanguage(currentLang === "en" ? "vi" : "en")}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition cursor-pointer"
            >
              <Globe className="w-4 h-4" />
              {currentLang === "en" ? "EN / VI" : "VI / EN"}
            </button>

            {profile ? (
              <Link
                to="/app"
                className="px-4 py-2 text-sm font-medium text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition"
              >
                {t("nav.openPortal")}
              </Link>
            ) : (
              <button
                type="button"
                disabled={loading}
                onClick={() => void signIn()}
                className="px-4 py-2 text-sm font-medium text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-50 rounded-lg transition cursor-pointer"
              >
                {t("nav.signIn")}
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-5xl mx-auto px-6 py-16 flex flex-col justify-center">
        <div className="max-w-2xl">
          <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200 mb-6">
            {t("welcome.badge")}
          </span>
          <h1 className="text-4xl sm:text-5xl font-bold tracking-tight text-slate-900 mb-5">
            {t("welcome.headline")}
          </h1>
          <p className="text-lg text-slate-600 mb-8 leading-relaxed">
            {t("welcome.subheadline")}
          </p>

          {error && (
            <div className="mb-6 p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">
              {error}
            </div>
          )}

          {profile ? (
            <Link
              to="/app"
              className="inline-flex items-center px-6 py-3 text-base font-medium text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl shadow-sm transition"
            >
              {t("nav.openPortal")}
            </Link>
          ) : (
            <button
              type="button"
              disabled={loading}
              onClick={() => void signIn()}
              className="inline-flex items-center px-6 py-3 text-base font-medium text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-50 rounded-xl shadow-sm transition cursor-pointer"
            >
              {t("welcome.cta")}
            </button>
          )}
        </div>

        <div className="grid sm:grid-cols-3 gap-6 mt-16">
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
            <FolderTree className="w-6 h-6 text-emerald-600 mb-3" />
            <h2 className="font-semibold text-slate-900 mb-1.5">
              {t("welcome.features.hierarchyTitle")}
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              {t("welcome.features.hierarchyDesc")}
            </p>
          </div>
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
            <Archive className="w-6 h-6 text-emerald-600 mb-3" />
            <h2 className="font-semibold text-slate-900 mb-1.5">
              {t("welcome.features.obsidianTitle")}
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              {t("welcome.features.obsidianDesc")}
            </p>
          </div>
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
            <ShieldCheck className="w-6 h-6 text-emerald-600 mb-3" />
            <h2 className="font-semibold text-slate-900 mb-1.5">
              {t("welcome.features.rbacTitle")}
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              {t("welcome.features.rbacDesc")}
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
