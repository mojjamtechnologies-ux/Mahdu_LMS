import { useSearchParams } from "react-router-dom";
import {
  Card,
  DataState,
  Empty,
  Field,
  PageHeader,
  Select,
} from "../../components/ui";
import RegisterEditor from "../../components/attendance/RegisterEditor";
import { AttendanceTabs } from "../../components/attendance/parts";
import { lagosToday } from "../../lib/format";
import type { SchoolClass } from "../../lib/types";
import { useFetch } from "../../lib/useFetch";
import { useTranslation } from "react-i18next";

// The administrator can take a register for any class and correct one of any age (form teachers are limited to 7 days).
export default function AttendanceRegister() {
  const { t } = useTranslation("admin");
  const today = lagosToday();
  const [sp, setSp] = useSearchParams();
  const classes = useFetch<SchoolClass[]>("/academic/classes");
  const classId = sp.get("classId") || classes.data?.[0]?.id || "";
  const date = sp.get("date") || today;
  const set = (k: "classId" | "date", v: string) => {
    const n = new URLSearchParams(sp);
    n.set("classId", classId);
    n.set("date", date);
    n.set(k, v);
    setSp(n, { replace: true });
  };
  return (
    <>
      <PageHeader
        title={t("portal.attendanceRegister")}
        intro={t("portal.attendanceRegisterIntro")}
      />
      <AttendanceTabs role="admin" />
      <DataState loading={classes.loading} error={classes.error}>
        {!classes.data?.length ? (
          <Card>
            <Empty>{t("portal.noClasses")}</Empty>
          </Card>
        ) : (
          <>
            <div className="mb-6 grid gap-4 sm:max-w-xl sm:grid-cols-2">
              <Select
                label={t("Class")}
                value={classId}
                onChange={(e) => set("classId", e.target.value)}
              >
                {classes.data.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </Select>
              <Field
                label={t("Date")}
                type="date"
                max={today}
                value={date}
                onChange={(e) => set("date", e.target.value || today)}
              />
            </div>
            {classId && (
              <RegisterEditor
                key={`${classId}-${date}`}
                classId={classId}
                date={date}
              />
            )}
          </>
        )}
      </DataState>
    </>
  );
}
