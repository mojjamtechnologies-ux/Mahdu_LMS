import { Link } from "react-router-dom";
import { Badge, Card, DataState, Empty, PageHeader } from "../../components/ui";
import { fmtDate, fmtDateTime } from "../../lib/format";
import { useFetch } from "../../lib/useFetch";
import { useTranslation } from "react-i18next";

interface Item {
  id: string;
  title: string;
  className: string;
  subject: string;
  dueAt: string;
  waiting: number;
  handedIn: number;
  pupils: number;
}
interface Overview {
  classes: number;
  teaching: { classId: string; className: string; subject: string }[];
  toMark: Item[];
  upcoming: Item[];
  waitingTotal: number;
  announcements: {
    id: string;
    title: string;
    pinned: boolean;
    publishedAt: string | null;
  }[];
  unreadMessages: number | null;
}

export default function TeacherDashboard() {
  const { t } = useTranslation();
  const d = useFetch<Overview>("/dashboard/teacher");
  return (
    <>
      <PageHeader
        title={t("teacher:x.home")}
        intro={t("teacher:x.your_classes_and_what_needs_your_attention")}
      />
      <DataState loading={d.loading} error={d.error}>
        {d.data && (
          <div className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-3">
              <Card title={t("teacher:x.classes_you_teach")}>
                <p className="text-2xl font-semibold">{d.data.classes}</p>
              </Card>
              <Card title={t("teacher:x.work_waiting_to_be_marked")}>
                <p className="text-2xl font-semibold">{d.data.waitingTotal}</p>
              </Card>
              {d.data.unreadMessages !== null && (
                <Card title={t("teacher:x.unread_messages")}>
                  <p className="text-2xl font-semibold">
                    <Link className="text-brand-700" to="/teacher/messages">
                      {d.data.unreadMessages}
                    </Link>
                  </p>
                </Card>
              )}
            </div>

            <Card title={t("teacher:x.waiting_to_be_marked")}>
              {d.data.toMark.length === 0 ? (
                <Empty>{t("teacher:x.nothing_is_waiting_well_done")}</Empty>
              ) : (
                <ul className="space-y-2 text-sm">
                  {d.data.toMark.map((a) => (
                    <li
                      key={a.id}
                      className="flex flex-wrap items-center justify-between gap-2"
                    >
                      <Link
                        className="text-brand-700 underline"
                        to={`/teacher/assignments/${a.id}`}
                      >
                        {a.title}
                      </Link>
                      <span className="text-muted">
                        {a.className} · {a.subject}
                      </span>
                      <Badge tone="warn">{t("teacher:x.waiting_to_mark", { waiting: a.waiting })}</Badge>
                    </li>
                  ))}
                </ul>
              )}
            </Card>

            <Card title={t("teacher:x.upcoming_deadlines")}>
              {d.data.upcoming.length === 0 ? (
                <Empty>{t("teacher:x.no_assignments_are_due_soon")}</Empty>
              ) : (
                <ul className="space-y-2 text-sm">
                  {d.data.upcoming.map((a) => (
                    <li
                      key={a.id}
                      className="flex flex-wrap items-center justify-between gap-2"
                    >
                      <Link
                        className="text-brand-700 underline"
                        to={`/teacher/assignments/${a.id}`}
                      >
                        {a.title}
                      </Link>
                      <span className="text-muted">
                        {t("teacher:x.classname_due_datetime", { className: a.className, dateTime: fmtDateTime(a.dueAt) })}
                      </span>
                      <span>
                        {t("teacher:x.handedin_of_pupils_handed_in", { handedIn: a.handedIn, pupils: a.pupils })}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </Card>

            <div className="grid gap-4 lg:grid-cols-2">
              <Card title={t("teacher:x.your_classes_and_subjects")}>
                {d.data.teaching.length === 0 ? (
                  <Empty>{t("teacher:x.you_have_no_classes_this_session_yet")}</Empty>
                ) : (
                  <ul className="space-y-1 text-sm">
                    {d.data.teaching.map((t, i) => (
                      <li key={`${t.classId}-${i}`}>
                        {t.className} · {t.subject}
                      </li>
                    ))}
                  </ul>
                )}
              </Card>
              <Card title={t("teacher:x.announcements")}>
                {d.data.announcements.length === 0 ? (
                  <Empty>{t("teacher:x.no_announcements")}</Empty>
                ) : (
                  <ul className="space-y-2 text-sm">
                    {d.data.announcements.map((p) => (
                      <li key={p.id}>
                        {p.title}
                        {p.publishedAt && (
                          <span className="text-muted">
                            {" "}
                            · {fmtDate(p.publishedAt)}
                          </span>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </Card>
            </div>
          </div>
        )}
      </DataState>
    </>
  );
}
