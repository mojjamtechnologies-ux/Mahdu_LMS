import { useState } from 'react';
import { Card, DataState, Empty, Field, PageHeader, Select } from '../../components/ui';
import RegisterEditor from '../../components/attendance/RegisterEditor';
import { AttendanceTabs } from '../../components/attendance/parts';
import { lagosToday } from '../../lib/format';
import { useFetch } from '../../lib/useFetch';
import { useTranslation } from "react-i18next";

export const useFormClasses = () => useFetch<{ classId: string; className: string }[]>('/teachers/me/form-classes');
const NotFormTeacher = () => { const { t } = useTranslation(); return <Card><Empty>{t("teacher:x.you_are_not_the_form_teacher_of_any_class_this")}</Empty></Card>; };
export { NotFormTeacher };

// The form teacher's daily register.
export default function Attendance() {
  const { t } = useTranslation();
  const today = lagosToday();
  const classes = useFormClasses();
  const [pick, setPick] = useState(''); const classId = pick || classes.data?.[0]?.classId || '';
  const [date, setDate] = useState(today);
  return (
    <>
      <PageHeader title={t("teacher:x.attendance")} intro={t("teacher:x.take_the_daily_register_for_your_class_everyone")} />
      <AttendanceTabs role="teacher" />
      <DataState loading={classes.loading} error={classes.error}>
        {!classes.data?.length ? <NotFormTeacher /> : (
          <>
            <div className="mb-6 grid gap-4 sm:max-w-xl sm:grid-cols-2">
              <Select label={t("teacher:x.class")} value={classId} onChange={(e) => setPick(e.target.value)}>{classes.data.map((c) => <option key={c.classId} value={c.classId}>{c.className}</option>)}</Select>
              <Field label={t("teacher:x.date")} type="date" max={today} value={date} onChange={(e) => setDate(e.target.value || today)} />
            </div>
            {classId && date && <RegisterEditor key={`${classId}-${date}`} classId={classId} date={date} />}
          </>
        )}
      </DataState>
    </>
  );
}
