import { useState } from "react";
import { Link } from "react-router-dom";
import {
  Badge,
  Card,
  DataState,
  Empty,
  Field,
  PageHeader,
  Table,
  Td,
  Th,
} from "../../components/ui";
import { AttendanceTabs, Stat } from "../../components/attendance/parts";
import { fmtDayLong, lagosToday } from "../../lib/format";
import type { DayStatusRow } from "../../lib/types";
import { useFetch } from "../../lib/useFetch";
import { useTranslation } from "react-i18next";

// Which classes have had their register taken on a day, and the counts.
export default function AttendanceOverview() {
  const { t } = useTranslation("admin");
  const today = lagosToday();
  const [date, setDate] = useState(today);
  const rows = useFetch<DayStatusRow[]>(`/attendance/status?date=${date}`);
  const list = rows.data ?? [];
  const taken = list.filter((r) => r.taken);
  const sum = (k: "present" | "late" | "absent") =>
    taken.reduce((n, r) => n + r[k], 0);
  return (
    <>
      <PageHeader
        title={t("portal.attendanceOverview")}
        intro={t("portal.attendanceIntro")}
      />
      <AttendanceTabs role="admin" />
      <div className="mb-6 sm:max-w-xs">
        <Field
          label={t("portal.date")}
          type="date"
          max={today}
          value={date}
          onChange={(e) => setDate(e.target.value || today)}
        />
      </div>
      <DataState loading={rows.loading && !rows.data} error={rows.error}>
        {!list.length ? (
          <Card>
            <Empty>{t("portal.noClassRows")}</Empty>
          </Card>
        ) : (
          <div className="space-y-6">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <Stat
                label={t("attendance.registersTaken")}
                value={`${taken.length} ${t("common.of")} ${list.length}`}
                hint={t("admin:x.classes")}
              />
              <Stat
                label={t("attendance.present")}
                value={sum("present")}
                hint={t("attendance.onTime")}
              />
              <Stat label={t("attendance.late")} value={sum("late")} />
              <Stat label={t("attendance.absent")} value={sum("absent")} />
            </div>
            <Card title={fmtDayLong(date)}>
              <Table>
                <thead>
                  <tr>
                    <Th>{t("attendance.class")}</Th>
                    <Th>{t("attendance.formTeacher")}</Th>
                    <Th>{t("attendance.register")}</Th>
                    <Th>{t("attendance.present")}</Th>
                    <Th>{t("attendance.late")}</Th>
                    <Th>{t("attendance.absent")}</Th>
                    <Th />
                  </tr>
                </thead>
                <tbody>
                  {list.map((r) => (
                    <tr key={r.classId}>
                      <Td className="font-medium">{r.className}</Td>
                      <Td>
                        {r.formTeacher ?? (
                          <Badge tone="warn">
                            {t("attendance.noneAssigned")}
                          </Badge>
                        )}
                      </Td>
                      <Td>
                        {r.taken ? (
                          <Badge tone="good">{t("attendance.taken")}</Badge>
                        ) : (
                          <Badge tone="warn">{t("attendance.notTaken")}</Badge>
                        )}
                      </Td>
                      <Td>{r.taken ? r.present : "-"}</Td>
                      <Td>{r.taken ? r.late : "-"}</Td>
                      <Td>{r.taken ? r.absent : "-"}</Td>
                      <Td className="whitespace-nowrap text-right">
                        <Link
                          className="font-medium text-brand-700 underline"
                          to={`/admin/attendance/register?classId=${r.classId}&date=${date}`}
                        >
                          {r.taken
                            ? t("attendance.correct")
                            : t("attendance.takeRegister")}
                        </Link>
                      </Td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            </Card>
          </div>
        )}
      </DataState>
    </>
  );
}
