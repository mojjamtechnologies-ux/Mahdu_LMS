import { useState } from "react";
import {
  Badge,
  Card,
  DataState,
  Empty,
  PageHeader,
  Select,
  Table,
  Td,
  Th,
} from "../../components/ui";
import { Stat } from "../../components/attendance/parts";
import { fmtDay } from "../../lib/format";
import type { AttendanceSummary } from "../../lib/types";
import { useFetch } from "../../lib/useFetch";
import { useTerms } from "../../lib/useTerms";
import i18n from "../../i18n";

// Read only: the student's own record for a term. Explaining an absence is for parents.
export default function StudentAttendance() {
  const t = useTerms();
  const [pick, setPick] = useState("");
  const termId = pick || t.defaultId;
  const data = useFetch<{
    summary: AttendanceSummary;
    days: { date: string; status: "late" | "absent" }[];
  }>(termId ? `/students/me/attendance?termId=${termId}` : null);
  const s = data.data?.summary;
  const days = data.data?.days ?? [];
  return (
    <>
      <PageHeader
        title={i18n.t("student:x.my_attendance")}
        intro={i18n.t("student:x.your_daily_attendance_for_each_term_if_a_day_is")}
      />
      <DataState loading={t.loading} error={t.error}>
        {!t.terms.length ? (
          <Card>
            <Empty>{i18n.t("student:x.the_school_has_not_set_up_its_semesters_yet")}</Empty>
          </Card>
        ) : (
          <>
            <div className="mb-6 sm:max-w-xs">
              <Select
                label={i18n.t("student:x.semester")}
                value={termId}
                onChange={(e) => setPick(e.target.value)}
              >
                {t.terms.map((x) => (
                  <option key={x.id} value={x.id}>
                    {t.label(x)}
                  </option>
                ))}
              </Select>
            </div>
            <DataState loading={data.loading && !data.data} error={data.error}>
              {s && !s.opened ? (
                <Card>
                  <Empty>
                    {i18n.t("student:x.no_attendance_has_been_recorded_for_you_in_this")}
                  </Empty>
                </Card>
              ) : (
                s && (
                  <div className="space-y-6">
                    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                      <Stat
                        label={i18n.t("student:x.school_days")}
                        value={s.opened}
                        hint={i18n.t("student:x.register_taken")}
                      />
                      <Stat
                        label={i18n.t("student:x.present")}
                        value={s.present}
                        hint={s.late ? i18n.t("student:x.including_late_late", { late: s.late }) : undefined}
                      />
                      <Stat label={i18n.t("student:x.late")} value={s.late} />
                      <Stat
                        label={i18n.t("student:x.absent")}
                        value={s.absent}
                        hint={s.excused ? i18n.t("student:x.excused_excused", { excused: s.excused }) : undefined}
                      />
                      <Stat
                        label={i18n.t("student:x.attendance")}
                        value={
                          s.percentPresent === null
                            ? "-"
                            : `${s.percentPresent}%`
                        }
                      />
                    </div>
                    <Card title={i18n.t("student:x.days_missed_or_late")}>
                      {days.length ? (
                        <Table>
                          <thead>
                            <tr>
                              <Th>{i18n.t("student:x.day")}</Th>
                              <Th>{i18n.t("student:x.recorded_as")}</Th>
                            </tr>
                          </thead>
                          <tbody>
                            {days.map((d) => (
                              <tr key={d.date}>
                                <Td className="whitespace-nowrap font-medium">
                                  {fmtDay(d.date)}
                                </Td>
                                <Td>
                                  <Badge
                                    tone={
                                      d.status === "absent" ? "bad" : "warn"
                                    }
                                  >
                                    {d.status === "absent" ? i18n.t("student:x.absent") : i18n.t("student:x.late")}
                                  </Badge>
                                </Td>
                              </tr>
                            ))}
                          </tbody>
                        </Table>
                      ) : (
                        <Empty>
                          {i18n.t("student:x.you_have_no_absences_or_late_arrivals_this_term")}
                        </Empty>
                      )}
                    </Card>
                  </div>
                )
              )}
            </DataState>
          </>
        )}
      </DataState>
    </>
  );
}
