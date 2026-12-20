import { PageHeader } from '../../components/ui';
import ExplanationQueue from '../../components/attendance/ExplanationQueue';
import { AttendanceTabs } from '../../components/attendance/parts';
import { useTranslation } from "react-i18next";

export default function TeacherExplanations() {
  const { t } = useTranslation();
  return (
    <>
      <PageHeader title={t("teacher:x.absence_explanations")} intro={t("teacher:x.reasons_parents_have_sent_for_days_their_child")} />
      <AttendanceTabs role="teacher" />
      <ExplanationQueue />
    </>
  );
}
