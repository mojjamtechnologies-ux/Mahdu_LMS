import { Link } from "react-router-dom";
import { Badge, Card, Empty } from "./ui";
import { fmtDate, fmtDateTime, naira } from "../lib/format";
import { useTranslation } from "react-i18next";

export interface ChildData {
  className: string | null;
  sessionName: string | null;
  lessonsToday: {
    start: string;
    end: string;
    room: string | null;
    subject: string;
    teacher: string | null;
  }[];
  exams: {
    date: string;
    start: string;
    end: string;
    venue: string | null;
    subject: string;
    title: string;
  }[];
  assignments: {
    due: {
      id: string;
      title: string;
      subject: string;
      dueAt: string;
      handedIn: boolean;
    }[];
    overdueCount: number;
  };
  recentMarks: {
    id: string;
    title: string;
    marks: number;
    maxMarks: number;
    at: string | null;
  }[];
  attendance: {
    term: number;
    opened: number;
    present: number;
    late: number;
    absent: number;
    percent: number;
  } | null;
  latestResult: { termId: string; label: string } | null;
  fees: {
    invoiceId: string;
    number: string;
    totalKobo: number;
    paidKobo: number;
    outstandingKobo: number;
    dueDate: string | null;
  } | null;
}

// Shared by the student home (base "/student") and, once per child, the parent home (base "/parent").
export default function ChildOverview({
  d,
  base,
  studentId,
}: {
  d: ChildData;
  base: "/student" | "/parent";
  studentId?: string;
}) {
  const { t } = useTranslation();
  const resultLink = d.latestResult
    ? base === "/student"
      ? `/student/results/${d.latestResult.termId}`
      : `/parent/results/${studentId}/${d.latestResult.termId}`
    : null;
  const assignLink = (id: string) =>
    base === "/student" ? `/student/assignments/${id}` : "/parent/assignments";
  if (!d.className)
    return (
      <Card>
        <Empty>{t("shared:x.no_class_has_been_set_up_for_this_session_yet")}</Empty>
      </Card>
    );
  return (
    <div className="space-y-4">
      <p className="text-sm text-muted">
        {d.className} · {d.sessionName}
      </p>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card title={t("shared:x.today_s_lessons")}>
          {d.lessonsToday.length === 0 ? (
            <Empty>{t("shared:x.no_lessons_today")}</Empty>
          ) : (
            <ul className="space-y-1 text-sm">
              {d.lessonsToday.map((l, i) => (
                <li key={i} className="flex flex-wrap justify-between gap-2">
                  <span>
                    <b>
                      {l.start}–{l.end}
                    </b>{" "}
                    {l.subject}
                    {l.room ? ` · ${l.room}` : ""}
                  </span>
                  {l.teacher && <span className="text-muted">{l.teacher}</span>}
                </li>
              ))}
            </ul>
          )}
          <p className="mt-2 text-sm">
            <Link className="text-brand-700 underline" to={`${base}/timetable`}>
              {t("shared:x.full_timetable")}
            </Link>
          </p>
        </Card>
        <Card title={t("shared:x.upcoming_examinations")}>
          {d.exams.length === 0 ? (
            <Empty>{t("shared:x.no_examinations_are_scheduled")}</Empty>
          ) : (
            <ul className="space-y-1 text-sm">
              {d.exams.map((e, i) => (
                <li key={i}>
                  <b>{e.subject}</b> · {fmtDate(e.date)}, {e.start}–{e.end}
                  {e.venue ? ` · ${e.venue}` : ""}
                </li>
              ))}
            </ul>
          )}
          <p className="mt-2 text-sm">
            <Link className="text-brand-700 underline" to={`${base}/exams`}>
              {t("shared:x.all_examinations")}
            </Link>
          </p>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card title={t("shared:x.assignments_due")}>
          {d.assignments.overdueCount > 0 && (
            <p className="mb-2 text-sm text-red-700">
              {t("shared:x.overduecount_past_the_deadline_and_not_handed_in", { overdueCount: d.assignments.overdueCount })}
            </p>
          )}
          {d.assignments.due.length === 0 ? (
            <Empty>{t("shared:x.nothing_is_due_soon")}</Empty>
          ) : (
            <ul className="space-y-2 text-sm">
              {d.assignments.due.map((a) => (
                <li
                  key={a.id}
                  className="flex flex-wrap items-center justify-between gap-2"
                >
                  <Link
                    className="text-brand-700 underline"
                    to={assignLink(a.id)}
                  >
                    {a.title}
                  </Link>
                  <span className="text-muted">
                    {t("shared:x.subject_due_datetime", { subject: a.subject, dateTime: fmtDateTime(a.dueAt) })}
                  </span>
                  <Badge tone={a.handedIn ? "good" : "warn"}>
                    {a.handedIn ? t("shared:x.handed_in") : t("shared:x.not_handed_in")}
                  </Badge>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card title={t("shared:x.recent_marks")}>
          {d.recentMarks.length === 0 ? (
            <Empty>{t("shared:x.no_marked_work_yet")}</Empty>
          ) : (
            <ul className="space-y-1 text-sm">
              {d.recentMarks.map((m) => (
                <li key={m.id} className="flex justify-between gap-2">
                  <span>{m.title}</span>
                  <b>
                    {m.marks} / {m.maxMarks}
                  </b>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card title={t("shared:x.attendance_this_semester")}>
          {d.attendance ? (
            <div className="space-y-1 text-sm">
              <p className="text-2xl font-semibold">{d.attendance.percent}%</p>
              <p className="text-muted">
                {t("shared:x.present_present_late_late_absent_absent_out_of", { present: d.attendance.present, late: d.attendance.late, absent: d.attendance.absent, opened: d.attendance.opened })}
              </p>
            </div>
          ) : (
            <p className="text-sm text-muted">
              {t("shared:x.no_registers_taken_yet_this_term")}
            </p>
          )}
          <p className="mt-2 text-sm">
            <Link
              className="text-brand-700 underline"
              to={`${base}/attendance`}
            >
              {t("shared:x.attendance_details")}
            </Link>
          </p>
        </Card>
        <Card title={t("shared:x.latest_results")}>
          {d.latestResult && resultLink ? (
            <p className="text-sm">
              <Link className="text-brand-700 underline" to={resultLink}>
                {d.latestResult.label}
              </Link>{" "}{t("shared:x.report_card_is_ready")}
            </p>
          ) : (
            <p className="text-sm text-muted">
              {t("shared:x.no_results_have_been_published_yet")}
            </p>
          )}
        </Card>
        {d.fees && (
          <Card title={t("shared:x.school_fees_this_semester")}>
            <div className="space-y-1 text-sm">
              <p>
                {t("shared:x.outstanding")}{" "} <b>{naira(d.fees.outstandingKobo)}</b>
              </p>
              <p className="text-muted">
                {t("shared:x.paid_naira_of_naira2", { naira: naira(d.fees.paidKobo), naira2: naira(d.fees.totalKobo) })}
                {d.fees.dueDate ? t("shared:x.due_date", { date: fmtDate(d.fees.dueDate) }) : ""}
              </p>
              <Link
                className="text-brand-700 underline"
                to={`/parent/fees/${d.fees.invoiceId}`}
              >
                {d.fees.outstandingKobo > 0 ? t("shared:x.view_and_pay") : t("shared:x.view_invoice")}
              </Link>
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}
