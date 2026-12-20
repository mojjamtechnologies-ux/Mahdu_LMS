import { useState } from "react";
import { Card, DataState, Empty, Select, Table, Td, Th } from "../ui";
import type { ClassSummaryData } from "../../lib/types";
import { useFetch } from "../../lib/useFetch";
import { useTerms } from "../../lib/useTerms";
import i18n from "../../i18n";

// A term's attendance for one class, one row per student. "Present" includes late arrivals, as on the parent's page.
export default function ClassSummary({
  classes,
}: {
  classes: { classId: string; className: string }[];
}) {
  const t = useTerms();
  const [classPick, setClassPick] = useState("");
  const [termPick, setTermPick] = useState("");
  const classId = classPick || classes[0]?.classId || "";
  const termId = termPick || t.defaultId;
  const data = useFetch<ClassSummaryData>(
    classId && termId
      ? `/attendance/class-summary?classId=${classId}&termId=${termId}`
      : null,
  );
  const d = data.data;
  return (
    <DataState loading={t.loading} error={t.error}>
      {!t.terms.length ? (
        <Card>
          <Empty>{i18n.t("shared:x.the_school_has_not_set_up_its_semesters_yet")}</Empty>
        </Card>
      ) : (
        <>
          <div className="mb-6 grid gap-4 sm:max-w-xl sm:grid-cols-2">
            <Select
              label={i18n.t("shared:x.class")}
              value={classId}
              onChange={(e) => setClassPick(e.target.value)}
            >
              {classes.map((c) => (
                <option key={c.classId} value={c.classId}>
                  {c.className}
                </option>
              ))}
            </Select>
            <Select
              label={i18n.t("shared:x.semester")}
              value={termId}
              onChange={(e) => setTermPick(e.target.value)}
            >
              {t.terms.map((x) => (
                <option key={x.id} value={x.id}>
                  {t.label(x)}
                </option>
              ))}
            </Select>
          </div>
          <DataState loading={data.loading && !d} error={data.error}>
            {d && (
              <Card
                title={`${classes.find((c) => c.classId === classId)?.className ?? ""} · ${i18n.t("shared:x.registers_taken", { count: d.registersTaken })}`}
              >
                {d.students.length ? (
                  <Table>
                    <thead>
                      <tr>
                        <Th>{i18n.t("shared:x.student")}</Th>
                        <Th>{i18n.t("shared:x.school_days")}</Th>
                        <Th>{i18n.t("shared:x.present")}</Th>
                        <Th>{i18n.t("shared:x.late")}</Th>
                        <Th>{i18n.t("shared:x.absent")}</Th>
                        <Th>{i18n.t("shared:x.excused")}</Th>
                        <Th>{i18n.t("shared:x.attendance")}</Th>
                      </tr>
                    </thead>
                    <tbody>
                      {d.students.map((s) => (
                        <tr key={s.studentId}>
                          <Td>
                            <div className="font-medium">{s.name}</div>
                            <div className="text-xs text-muted">
                              {s.admissionNumber}
                            </div>
                          </Td>
                          <Td>{s.opened}</Td>
                          <Td>{s.present}</Td>
                          <Td>{s.late}</Td>
                          <Td>{s.absent}</Td>
                          <Td>{s.excused}</Td>
                          <Td className="font-semibold">
                            {s.percentPresent === null
                              ? "-"
                              : `${s.percentPresent}%`}
                          </Td>
                        </tr>
                      ))}
                    </tbody>
                  </Table>
                ) : (
                  <Empty>{i18n.t("shared:x.no_students_were_in_this_class_for_that_term")}</Empty>
                )}
                <p className="mt-4 text-sm text-muted">
                  {i18n.t("shared:x.school_days_counts_the_registers_that_listed")}
                </p>
              </Card>
            )}
          </DataState>
        </>
      )}
    </DataState>
  );
}
