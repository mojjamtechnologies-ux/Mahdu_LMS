import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import enCommon from "../locales/en/common.json";
import enNav from "../locales/en/nav.json";
import enAuth from "../locales/en/auth.json";
import enProfile from "../locales/en/profile.json";
import enIdcards from "../locales/en/idcards.json";
import enClasses from "../locales/en/classes.json";
import enPublic from "../locales/en/public.json";
import enAdmin from "../locales/en/admin.json";
import enStudent from "../locales/en/student.json";
import enTeacher from "../locales/en/teacher.json";
import enParent from "../locales/en/parent.json";
import enShared from "../locales/en/shared.json";
import arCommon from "../locales/ar/common.json";
import arNav from "../locales/ar/nav.json";
import arAuth from "../locales/ar/auth.json";
import arProfile from "../locales/ar/profile.json";
import arIdcards from "../locales/ar/idcards.json";
import arClasses from "../locales/ar/classes.json";
import arPublic from "../locales/ar/public.json";
import arAdmin from "../locales/ar/admin.json";
import arStudent from "../locales/ar/student.json";
import arTeacher from "../locales/ar/teacher.json";
import arParent from "../locales/ar/parent.json";
import arShared from "../locales/ar/shared.json";

export const LANGS = ["en", "ar"] as const;
export type Lang = (typeof LANGS)[number];
const KEY = "mr_lang"; // independent of the theme setting (mr_theme)
export const dirOf = (l: string) => (l === "ar" ? "rtl" : "ltr");
/** Locale for dates and numbers: Arabic month names with Western digits, the same as the ID cards. */
export const dateLocale = () =>
  i18n.language === "ar" ? "ar-EG-u-nu-latn" : "en-NG";

const slugOf = (msg: string) => {
  let s = msg
    .replace(/\{\{(\w+)\}\}/g, "$1")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
  if (s.length > 48) {
    const cut = s.slice(0, 48);
    const i = cut.lastIndexOf("_");
    s = i > 20 ? cut.slice(0, i) : cut;
  }
  return s || "text";
};
/** Translate a label that is stored as English text (a status, a day name, a list label) by looking up its slug. Falls back to the English text. */
export const tl = (english: string, ns = "shared") =>
  i18n.t(`${ns}:x.${slugOf(english)}`, { defaultValue: english });

export const SCHOOL_NAME = {
  en: "Rahmat El-Islamiy Institute",
  ar: "معهد الرحمة الإسلامي",
} as const;
export const schoolNameOf = (l: string) =>
  l === "ar" ? SCHOOL_NAME.ar : SCHOOL_NAME.en;

export const SCHOOL_ADDRESS = {
  en: "9A, Baale Street, Via Isolo-Mushin Road, Isolo, Lagos, Nigeria",
  ar: "٩أ، شارع بالي، عبر طريق إيصالو-موشين، إيصالو، لاجوس، نيجيريا",
} as const;
export const schoolAddressOf = (l: string) =>
  l === "ar" ? SCHOOL_ADDRESS.ar : SCHOOL_ADDRESS.en;

const stored = (): Lang => {
  try {
    const v = localStorage.getItem(KEY);
    return v === "ar" || v === "en" ? v : "en"; // English for first-time visitors
  } catch {
    return "en";
  }
};

// Sets <html lang> and <html dir>. Everything that needs to flip for Arabic (the layout, the sidebar, forms, tables) follows dir="rtl".
function applyDocument(l: string) {
  const root = document.documentElement;
  root.lang = l;
  root.dir = dirOf(l);
}

void i18n.use(initReactI18next).init({
  lng: stored(),
  fallbackLng: "en",
  fallbackNS: ["idcards", "classes", "profile", "common", "nav"],
  ns: [
    "common",
    "nav",
    "auth",
    "profile",
    "idcards",
    "classes",
    "public",
    "admin",
    "student",
    "teacher",
    "parent",
    "shared",
  ],
  defaultNS: "common",
  resources: {
    en: {
      common: enCommon,
      nav: enNav,
      auth: enAuth,
      profile: enProfile,
      idcards: enIdcards,
      classes: enClasses,
      public: enPublic,
      admin: enAdmin,
      student: enStudent,
      teacher: enTeacher,
      parent: enParent,
      shared: enShared,
    },
    ar: {
      common: arCommon,
      nav: arNav,
      auth: arAuth,
      profile: arProfile,
      idcards: arIdcards,
      classes: arClasses,
      public: arPublic,
      admin: arAdmin,
      student: arStudent,
      teacher: arTeacher,
      parent: arParent,
      shared: arShared,
    },
  },
  interpolation: { escapeValue: false }, // React already escapes
  returnNull: false,
});
applyDocument(i18n.language);
i18n.on("languageChanged", applyDocument);

export function setLanguage(l: Lang) {
  try {
    localStorage.setItem(KEY, l);
  } catch {
    /* private mode */
  }
  void i18n.changeLanguage(l);
}

export default i18n;

/** Translation key for a navigation label written in English, e.g. "Sessions and terms" -> "nav:sessions_and_terms". */
export const navKey = (label: string) =>
  `nav:${label
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_|_$/g, "")}`;
