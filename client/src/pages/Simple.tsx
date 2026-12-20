import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";

export function NotFound() {
  const { t } = useTranslation();
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 p-8 text-center">
      <h1 className="font-display text-3xl font-bold">{t("shared:x.page_not_found")}</h1>
      <p className="text-muted">
        {t("shared:x.the_page_you_asked_for_does_not_exist_or_has")}
      </p>
      <Link to="/" className="font-medium text-brand-700 underline">
        {t("shared:x.go_to_the_home_page")}
      </Link>
    </div>
  );
}
