import { Link } from "react-router-dom";
import { Badge, Card, DataState, Empty, PageHeader } from "../../components/ui";
import { dueText, fmtDateTime } from "../../lib/format";
import type { StudentAssignmentRow } from "../../lib/types";
import { useFetch } from "../../lib/useFetch";
import { useTranslation } from "react-i18next";

export function StatusBadge({ a }: { a: StudentAssignmentRow }) {
  const { t } = useTranslation();
  if (a.myStatus === "returned")
    return (
      <Badge tone="good">
        {t("student:x.marked_mymarks_maxmarks", { myMarks: a.myMarks, maxMarks: a.maxMarks })}
      </Badge>
    );
  if (a.myStatus === "submitted")
    return (
      <Badge tone="neutral">
        {a.myIsLate ? t("student:x.handed_in_late_awaiting_marks") : t("student:x.handed_in_awaiting_marks")}
      </Badge>
    );
  if (a.status === "closed")
    return <Badge tone="bad">{t("student:x.closed_not_handed_in")}</Badge>;
  if (a.overdue) return <Badge tone="bad">{t("student:x.overdue")}</Badge>;
  return <Badge tone="warn">{t("student:x.not_handed_in")}</Badge>;
}

export default function Assignments() {
  const { t } = useTranslation();
  const list = useFetch<StudentAssignmentRow[]>("/students/me/assignments");
  const todo =
    list.data?.filter(
      (a) => a.myStatus === "not_submitted" && a.status === "published",
    ) ?? [];
  const rest = list.data?.filter((a) => !todo.includes(a)) ?? [];
  const Item = ({ a }: { a: StudentAssignmentRow }) => { const { t } = useTranslation(); return (
    <li>
      <Link
        to={`/student/assignments/${a.id}`}
        className="block rounded-xl border border-line bg-white p-4 hover:border-brand-500"
      >
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="font-medium">{a.title}</p>
            <p className="text-sm text-muted">
              {a.subjectName} · {a.teacherName}
            </p>
          </div>
          <StatusBadge a={a} />
        </div>
        <p className="mt-2 text-sm text-muted">
          {t("student:x.due_datetime", { dateTime: fmtDateTime(a.dueAt) })}
          {a.myStatus === "not_submitted" && a.status === "published" && (
            <>
              {" "}
              ·{" "}
              <span className={a.overdue ? "font-medium text-red-700" : ""}>
                {dueText(a.dueAt)}
              </span>
            </>
          )}
        </p>
      </Link>
    </li>
  ); };
  return (
    <>
      <PageHeader
        title={t("student:x.assignments")}
        intro={t("student:x.work_set_by_your_teachers_open_one_to_read_the")}
      />
      <DataState loading={list.loading} error={list.error}>
        {list.data?.length ? (
          <div className="space-y-8">
            {todo.length > 0 && (
              <section>
                <h2 className="mb-3 font-display text-2xl font-bold">{t("student:x.to_do")}</h2>
                <ul className="space-y-3">
                  {todo.map((a) => (
                    <Item key={a.id} a={a} />
                  ))}
                </ul>
              </section>
            )}
            {rest.length > 0 && (
              <section>
                <h2 className="mb-3 font-display text-2xl font-bold">
                  {todo.length
                    ? t("student:x.handed_in_and_earlier_work")
                    : t("student:x.your_assignments")}
                </h2>
                <ul className="space-y-3">
                  {rest.map((a) => (
                    <Item key={a.id} a={a} />
                  ))}
                </ul>
              </section>
            )}
          </div>
        ) : (
          <Card>
            <Empty>
              {t("student:x.no_assignments_have_been_set_for_your_class_yet")}
            </Empty>
          </Card>
        )}
      </DataState>
    </>
  );
}
