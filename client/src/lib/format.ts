import i18n, { dateLocale } from "../i18n";
export const fmtDateTime = (iso: string | null) =>
  iso
    ? new Date(iso).toLocaleString(dateLocale(), {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "numeric",
        minute: "2-digit",
      })
    : "";

// <input type="datetime-local"> works in the browser's own time zone, so convert both ways.
export const toLocalInput = (iso: string | null) => {
  if (!iso) return "";
  const d = new Date(iso);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
};
export const fromLocalInput = (v: string) =>
  v ? new Date(v).toISOString() : null;

export const fileSize = (b: number) =>
  b > 1024 * 1024
    ? i18n.t("shared:x.size_mb", { size: (b / 1024 / 1024).toFixed(1) })
    : i18n.t("shared:x.size_kb", { size: Math.max(1, Math.round(b / 1024)) });

export function dueText(iso: string) {
  const ms = new Date(iso).getTime() - Date.now();
  const days = Math.round(Math.abs(ms) / 864e5);
  if (ms < 0)
    return days < 1
      ? i18n.t("shared:x.overdue")
      : i18n.t("shared:x.overdue_by_days", { count: days });
  return ms < 864e5
    ? i18n.t("shared:x.due_in_less_than_a_day")
    : i18n.t("shared:x.due_in_days", { count: days });
}

const OK_EXT = ["pdf", "doc", "docx", "ppt", "pptx", "jpg", "jpeg", "png"];
export function checkFile(f: File): string | null {
  const ext = f.name.split(".").pop()?.toLowerCase() ?? "";
  if (!OK_EXT.includes(ext))
    return i18n.t("shared:x.this_file_type_is_not_allowed_use_pdf_word");
  if (f.size > 10 * 1024 * 1024)
    return i18n.t("shared:x.that_file_is_larger_than_10_mb_please_choose_a");
  return null;
}

export function timeAgo(iso: string) {
  const s = Math.max(
    0,
    Math.round((Date.now() - new Date(iso).getTime()) / 1000),
  );
  if (s < 60) return i18n.t("shared:x.just_now");
  if (s < 3600) return i18n.t("shared:x.minutes_ago", { count: Math.floor(s / 60) });
  if (s < 86400) {
    const h = Math.floor(s / 3600);
    return i18n.t("shared:x.hours_ago", { count: h });
  }
  if (s < 7 * 86400) {
    const d = Math.floor(s / 86400);
    return i18n.t("shared:x.days_ago", { count: d });
  }
  return fmtDateTime(iso);
}

// Money is whole kobo everywhere except what people type and read.
export const naira = (kobo: number) =>
  `₦${(kobo / 100).toLocaleString(dateLocale(), { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
export const toKobo = (text: string): number | null => {
  const t = text.replace(/[₦,\s]/g, "");
  if (!/^\d+(\.\d{1,2})?$/.test(t)) return null;
  return Math.round(parseFloat(t) * 100);
};
export const nairaInput = (kobo: number) => (kobo / 100).toFixed(2);
export const fmtDate = (d: string | null) =>
  d
    ? new Date(d + (d.length === 10 ? "T00:00:00" : "")).toLocaleDateString(
        dateLocale(),
        { day: "numeric", month: "short", year: "numeric" },
      )
    : "";

export function checkImage(f: File): string | null {
  const ext = f.name.split(".").pop()?.toLowerCase() ?? "";
  if (!["jpg", "jpeg", "png"].includes(ext))
    return i18n.t("shared:x.website_pictures_must_be_jpg_or_png");
  if (f.size > 10 * 1024 * 1024)
    return i18n.t("shared:x.that_picture_is_larger_than_10_mb_please_choose");
  return null;
}

export const ordinal = (n: number | null) => {
  if (n === null) return "-";
  if (i18n.language === "ar") return String(n);
  const v = n % 100;
  const s = ["th", "st", "nd", "rd"];
  return `${n}${s[(v - 20) % 10] || s[v] || s[0]}`;
};
export const gradeFor = (
  bands: { minPercent: number; grade: string }[],
  percent: number,
) => {
  const p = Math.round(percent * 100) / 100;
  return (
    [...bands]
      .sort((a, b) => b.minPercent - a.minPercent)
      .find((b) => b.minPercent <= p)?.grade ?? null
  );
};
export const num = (n: number | null | undefined, digits = 2) =>
  n === null || n === undefined
    ? "-"
    : String(Math.round(n * 10 ** digits) / 10 ** digits);

// Attendance dates are Lagos calendar days (YYYY-MM-DD), the same as the API.
export const lagosToday = () =>
  new Date().toLocaleDateString("en-CA", { timeZone: "Africa/Lagos" });
export const fmtDay = (d: string) =>
  new Date(d + "T12:00:00").toLocaleDateString(dateLocale(), {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
export const fmtDayLong = (d: string) =>
  new Date(d + "T12:00:00").toLocaleDateString(dateLocale(), {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
