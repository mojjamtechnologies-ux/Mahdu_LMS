import { DataState, PageHeader } from "../../components/ui";
import ClassSummary from "../../components/attendance/ClassSummary";
import { AttendanceTabs } from "../../components/attendance/parts";
import type { SchoolClass } from "../../lib/types";
import { useFetch } from "../../lib/useFetch";
import { useTranslation } from "react-i18next";

export default function AdminAttendanceSummary() {
  const { t } = useTranslation("admin");
  const classes = useFetch<SchoolClass[]>("/academic/classes");
  return (
    <>
      <PageHeader
        title={t("portal.attendanceOverview")}
        intro={t("portal.attendanceIntro")}
      />
      <AttendanceTabs role="admin" />
      <DataState loading={classes.loading} error={classes.error}>
        <ClassSummary
          classes={(classes.data ?? []).map((c) => ({
            classId: c.id,
            className: c.name,
          }))}
        />
      </DataState>
    </>
  );
}
