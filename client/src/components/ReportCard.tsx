import { Alert, Button } from "./ui";
import { fmtDateTime, num, ordinal } from "../lib/format";
import type { ReportCardData } from "../lib/types";
import { useTranslation } from "react-i18next";
import { schoolNameOf, schoolAddressOf } from "../i18n";

// The same card is used by the student, the parent and the administrator's preview, so everyone sees identical numbers.
export function ReportCard({ d }: { d: ReportCardData }) {
  const { t, i18n } = useTranslation();
  const s = d.summary;
  return (
    <div className="max-w-4xl">
      {d.preview && (
        <div className="no-print mb-4">
          <Alert tone="error">
            {t("shared:x.preview_only_these_results_are_not_published_so")}
          </Alert>
        </div>
      )}
      <article className="rounded-xl border border-line bg-white p-5 sm:p-8">
        <header className="border-b-4 border-gold-400 pb-4 text-center">
          <p className="font-display text-2xl font-bold">
            {schoolNameOf(i18n.language)}
          </p>
          <p className="text-sm text-muted">{schoolAddressOf(i18n.language)}</p>
          <p className="mt-3 text-lg font-semibold uppercase tracking-wide">
            {t("shared:x.report_card")}
          </p>
          <p className="text-sm">
            {d.sessionName} · {d.termName}
          </p>
        </header>
        <dl className="mt-4 grid gap-x-8 gap-y-1 text-sm sm:grid-cols-2">
          <div className="flex justify-between gap-4">
            <dt className="text-muted">{t("shared:x.student")}</dt>
            <dd className="font-medium">{d.student.name}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-muted">{t("shared:x.class")}</dt>
            <dd className="font-medium">{d.className}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-muted">{t("shared:x.admission_number")}</dt>
            <dd className="font-medium">{d.student.admissionNumber ?? "-"}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-muted">{t("shared:x.students_in_class")}</dt>
            <dd className="font-medium">{s.studentsInClass}</dd>
          </div>
        </dl>
        <div className="mt-5 overflow-x-auto">
          <table className="w-full min-w-[34rem] border-collapse text-left text-sm">
            <thead>
              <tr className="bg-brand-50">
                <th className="border border-line px-2 py-2">
                  {t("shared:x.subject")}
                </th>
                {d.components.map((c) => (
                  <th
                    key={c.id}
                    className="border border-line px-2 py-2 text-center"
                  >
                    {c.name}
                    <div className="text-xs font-normal text-muted">
                      /{c.maxScore}
                    </div>
                  </th>
                ))}
                <th className="border border-line px-2 py-2 text-center">
                  {t("shared:x.total")}
                  <div className="text-xs font-normal text-muted">
                    /{d.maxTotal}
                  </div>
                </th>
                <th className="border border-line px-2 py-2 text-center">%</th>
                <th className="border border-line px-2 py-2 text-center">
                  {t("shared:x.grade")}
                </th>
                <th className="border border-line px-2 py-2">
                  {t("shared:x.remark")}
                </th>
                <th className="border border-line px-2 py-2 text-center">
                  {t("shared:x.position")}
                </th>
                <th className="border border-line px-2 py-2 text-center">
                  {t("shared:x.class_avg")}
                </th>
              </tr>
            </thead>
            <tbody>
              {d.subjects.length ? (
                d.subjects.map((x) => (
                  <tr key={x.name}>
                    <td className="border border-line px-2 py-1.5 font-medium">
                      {x.name}
                    </td>
                    {d.components.map((c) => (
                      <td
                        key={c.id}
                        className="border border-line px-2 py-1.5 text-center"
                      >
                        {num(x.scores[c.id])}
                      </td>
                    ))}
                    <td className="border border-line px-2 py-1.5 text-center font-semibold">
                      {num(x.total)}
                    </td>
                    <td className="border border-line px-2 py-1.5 text-center">
                      {num(x.percent)}
                    </td>
                    <td className="border border-line px-2 py-1.5 text-center font-semibold">
                      {x.grade ?? "-"}
                    </td>
                    <td className="border border-line px-2 py-1.5">
                      {x.remark ?? ""}
                    </td>
                    <td className="border border-line px-2 py-1.5 text-center">
                      {ordinal(x.position)}
                    </td>
                    <td className="border border-line px-2 py-1.5 text-center">
                      {num(x.classAverage)}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td
                    colSpan={d.components.length + 7}
                    className="border border-line px-2 py-4 text-center text-muted"
                  >
                    {t("shared:x.no_scores_have_been_entered_yet")}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="mt-5 grid gap-3 sm:grid-cols-4">
          {[
            [
              t("shared:x.total_marks"),
              s.totalMarks === null
                ? "-"
                : `${num(s.totalMarks)} / ${s.totalPossible}`,
            ],
            [
              t("shared:x.average"),
              s.average === null ? "-" : `${num(s.average)}%`,
            ],
            [t("shared:x.overall_grade"), s.grade ?? "-"],
            [
              t("shared:x.position_in_class"),
              s.position === null
                ? "-"
                : t("shared:x.position_of_total", {
                    position: ordinal(s.position),
                    total: s.outOf,
                  }),
            ],
          ].map(([k, v]) => (
            <div key={k} className="rounded-lg bg-brand-50 p-3 text-center">
              <p className="text-xs uppercase tracking-wide text-muted">{k}</p>
              <p className="mt-1 text-lg font-bold">{v}</p>
            </div>
          ))}
        </div>
        <section className="mt-5" aria-label={t("shared:x.attendance")}>
          <p className="mb-1 text-sm font-semibold">
            {t("shared:x.attendance")}
          </p>
          {d.attendance && d.attendance.opened > 0 ? (
            <div className="grid gap-3 sm:grid-cols-5">
              {[
                [t("shared:x.school_days"), d.attendance.opened],
                [t("shared:x.present"), d.attendance.present],
                [t("shared:x.late"), d.attendance.late],
                [t("shared:x.absent"), d.attendance.absent],
                [
                  t("shared:x.attendance"),
                  d.attendance.percentPresent === null
                    ? "-"
                    : `${d.attendance.percentPresent}%`,
                ],
              ].map(([k, v]) => (
                <div key={k} className="rounded-lg bg-brand-50 p-3 text-center">
                  <p className="text-xs uppercase tracking-wide text-muted">
                    {k}
                  </p>
                  <p className="mt-1 text-lg font-bold">{v}</p>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted">
              {t("shared:x.no_attendance_was_recorded_for_this_term")}
            </p>
          )}
          {d.attendance && d.attendance.opened > 0 && (
            <p className="mt-1 text-xs text-muted">
              {t("shared:x.present_includes_late_arrivals")}
            </p>
          )}
        </section>
        {!s.ranked && (
          <p className="mt-3 rounded-lg bg-gold-100 p-3 text-sm">
            {s.missing.length
              ? t("shared:x.some_scores_are_not_in_yet_join_so_the_totals", {
                  join: s.missing.join(", "),
                })
              : t("shared:x.overall_figures_appear_once_scores_are_entered")}
          </p>
        )}
        {d.remark && (
          <p className="mt-4 whitespace-pre-line rounded-lg border border-line p-3">
            <span className="font-semibold">{t("shared:x.remarks")} </span>
            {d.remark}
          </p>
        )}
        <section className="mt-5" aria-label={t("shared:x.grading_scale")}>
          <p className="mb-1 text-sm font-semibold">
            {t("shared:x.grading_scale")}
          </p>
          <p className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
            {d.gradingScale.map((b, i, arr) => (
              <span key={b.grade}>
                {b.grade}: {b.minPercent}
                {i === 0
                  ? t("shared:x.and_above")
                  : `-${num(arr[i - 1].minPercent - 0.01)}%`}
                {b.remark ? ` (${b.remark})` : ""}
              </span>
            ))}
          </p>
        </section>
        {d.publishedAt && (
          <p className="mt-4 text-xs text-muted">
            {t("shared:x.published_datetime", {
              dateTime: fmtDateTime(d.publishedAt),
            })}
          </p>
        )}
      </article>
      <div className="no-print mt-4 max-w-xs">
        <Button onClick={() => window.print()}>
          {t("shared:x.print_report_card")}
        </Button>
      </div>
    </div>
  );
}
