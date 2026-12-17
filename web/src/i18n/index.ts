import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import enCommon from "./locales/en/common.json";
import viCommon from "./locales/vi/common.json";

const savedLang = typeof window !== "undefined" ? localStorage.getItem("baotrivn_lang") : null;

i18n.use(initReactI18next).init({
  resources: {
    en: { common: enCommon },
    vi: { common: viCommon },
  },
  lng: savedLang === "vi" ? "vi" : "en",
  fallbackLng: "en",
  defaultNS: "common",
  interpolation: {
    escapeValue: false,
  },
});

export function setAppLanguage(lang: "en" | "vi") {
  localStorage.setItem("baotrivn_lang", lang);
  void i18n.changeLanguage(lang);
}

export default i18n;
