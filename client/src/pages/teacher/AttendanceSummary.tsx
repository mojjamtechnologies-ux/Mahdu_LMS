import { DataState, PageHeader } from '../../components/ui';
import ClassSummary from '../../components/attendance/ClassSummary';
import { AttendanceTabs } from '../../components/attendance/parts';
import { NotFormTeacher, useFormClasses } from './Attendance';
import { useTranslation } from "react-i18next";

export default function TeacherAttendanceSummary() {
  const { t } = useTranslation();
  const classes = useFormClasses();
  return (
    <>
      <PageHeader title={t("teacher:x.class_attendance_summary")} intro={t("teacher:x.how_often_each_child_in_your_class_was_present")} />
      <AttendanceTabs role="teacher" />
      <DataState loading={classes.loading} error={classes.error}>
        {classes.data?.length ? <ClassSummary classes={classes.data} /> : <NotFormTeacher />}
      </DataState>
    </>
  );
}
