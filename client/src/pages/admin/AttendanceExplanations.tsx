import { PageHeader } from "../../components/ui";
import ExplanationQueue from "../../components/attendance/ExplanationQueue";
import { AttendanceTabs } from "../../components/attendance/parts";
import { useTranslation } from "react-i18next";

export default function AdminExplanations() {
  const { t } = useTranslation("admin");

  return (
    <>
      <PageHeader
        title={t("portal.absenceExplanations")}
        intro={t("portal.absenceIntro")}
      />
      <AttendanceTabs role="admin" />
      <ExplanationQueue />
    </>
  );
}
