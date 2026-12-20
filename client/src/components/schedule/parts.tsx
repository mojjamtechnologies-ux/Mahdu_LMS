import { Badge, Card, Empty } from "../ui";
import { fmtDate } from "../../lib/format";
import type { ExamPaper, Slot } from "../../lib/types";
import { useTranslation } from "react-i18next";
import { tl } from "../../i18n";

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];

// One card per weekday, so it reads well on a phone as well as a desktop.
export function TimetableView({
  entries,
  showClass = false,
  showTeachers = true,
}: {
  entries: Slot[];
  showClass?: boolean;
  showTeachers?: boolean;
}) {
  const { t } = useTranslation();
  if (!entries.length)
    return <Empty>{t("shared:x.no_lessons_have_been_scheduled_yet")}</Empty>;
  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      {DAYS.map((d, i) => {
        const day = entries.filter((e) => e.dayOfWeek === i + 1);
        return (
          <Card key={d} title={tl(d)}>
            {day.length ? (
              <ul className="divide-y divide-line">
                {day.map((e) => (
                  <li key={e.id} className="py-2">
                    <p className="font-medium">
                      {e.subjectName}
                      {showClass && (
                        <span className="font-normal text-muted">
                          {" "}
                          · {e.className}
                        </span>
                      )}
                    </p>
                    <p className="text-sm text-muted">
                      {t("shared:x.starttime_to_endtime", { startTime: e.startTime, endTime: e.endTime })}
                      {e.room ? ` · ${e.room}` : ""}
                      {showTeachers && e.teachers.length
                        ? ` · ${e.teachers.join(", ")}`
                        : ""}
                    </p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted">{t("shared:x.no_lessons")}</p>
            )}
          </Card>
        );
      })}
    </div>
  );
}

export function ExamList({
  papers,
  showClass = false,
  emptyText,
}: {
  papers: ExamPaper[];
  showClass?: boolean;
  emptyText: string;
}) {
  const { t } = useTranslation();
  if (!papers.length) return <Empty>{emptyText}</Empty>;
  return (
    <ul className="divide-y divide-line">
      {papers.map((p) => (
        <li
          key={p.id}
          className="flex flex-wrap items-start justify-between gap-3 py-3"
        >
          <div>
            <p className="font-medium">
              {p.subjectName}
              {showClass && (
                <span className="font-normal text-muted"> · {p.className}</span>
              )}
            </p>
            <p className="text-sm text-muted">{p.scheduleTitle}</p>
            {p.instructions && <p className="mt-1 text-sm">{p.instructions}</p>}
          </div>
          <div className="text-right text-sm">
            <p className="font-semibold">{fmtDate(p.date)}</p>
            <p className="text-muted">
              {t("shared:x.starttime_to_endtime", { startTime: p.startTime, endTime: p.endTime })}
            </p>
            {p.venue && <Badge>{p.venue}</Badge>}
          </div>
        </li>
      ))}
    </ul>
  );
}
