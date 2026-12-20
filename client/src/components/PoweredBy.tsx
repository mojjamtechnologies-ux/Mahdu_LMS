import { useTranslation } from "react-i18next";
// "Powered by CyberSpark IT Solutions", linked to the developer's website. Used in every footer.
export default function PoweredBy({ className = "" }: { className?: string }) {
  const { t } = useTranslation();
  return (
    <p className={`text-sm text-muted ${className}`}>
      {t("shared:x.designed_developed_by")}{" "}
      <a
        href="https://www.cybersparkit.site"
        target="_blank"
        rel="noopener noreferrer"
        className="font-medium text-brand-700 underline underline-offset-2 hover:no-underline"
      >
        {t("shared:x.cyberspark_it_solutions")}
        <span className="sr-only">{" "}{t("shared:x.opens_in_a_new_tab")}</span>
      </a>
    </p>
  );
}
