import { useNavigate } from "react-router-dom";
import {
  Alert,
  Badge,
  Button,
  Card,
  DataState,
  Empty,
  PageHeader,
} from "../../components/ui";
import { api } from "../../lib/api";
import { fmtDateTime } from "../../lib/format";
import { useAction, useFetch } from "../../lib/useFetch";
import { useTranslation } from "react-i18next";
import { tl } from "../../i18n";

interface Row {
  id: string;
  title: string;
  subject: string;
  questions: number;
  closesAt: string;
  durationMinutes: number | null;
  maxAttempts: number;
  attemptsUsed: number;
  best: number | null;
  maxScore: number | null;
  openAttemptId: string | null;
  state: "open" | "in_progress" | "finished" | "closed";
}

export default function StudentQuizzes() {
  const { t } = useTranslation();
  const d = useFetch<Row[]>("/quizzes/student");
  const nav = useNavigate();
  const act = useAction();
  const start = async (q: Row) => {
    let attemptId = q.openAttemptId ?? "";
    if (!attemptId) {
      const ok = await act.run(async () => {
        attemptId = (
          await api<{ attemptId: string }>(`/quizzes/student/${q.id}/start`, {
            body: {},
          })
        ).attemptId;
      });
      if (!ok) return;
    }
    nav(`/student/quizzes/attempt/${attemptId}`);
  };
  return (
    <>
      <PageHeader title={t("student:x.quizzes")} intro={t("student:x.quizzes_set_by_your_teachers")} />
      {act.error && (
        <div className="mb-3">
          <Alert tone="error">{act.error}</Alert>
        </div>
      )}
      <DataState loading={d.loading} error={d.error}>
        {d.data && d.data.length === 0 ? (
          <Empty>{t("student:x.no_quizzes_yet")}</Empty>
        ) : (
          <ul className="space-y-2">
            {d.data?.map((q) => (
              <li key={q.id}>
                <Card>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <b>{q.title}</b>
                    <Badge
                      tone={
                        q.state === "open" || q.state === "in_progress"
                          ? "good"
                          : undefined
                      }
                    >
                      {q.state === "in_progress" ? t("student:x.in_progress") : tl(q.state, "student")}
                    </Badge>
                  </div>
                  <p className="text-sm text-muted">
                    {[t("student:x.quiz_subject_questions", { subject: q.subject, count: q.questions }), q.durationMinutes ? t("student:x.minutes_count", { count: q.durationMinutes }) : t("student:x.no_time_limit"), t("student:x.closes_datetime", { dateTime: fmtDateTime(q.closesAt) }), t("student:x.attempt_n_of_max", { n: Math.min(q.attemptsUsed + (q.state === "open" ? 1 : 0), q.maxAttempts), max: q.maxAttempts })].join(" · ")}
                  </p>
                  {q.best !== null && (
                    <p className="text-sm">
                      {t("student:x.best_score")}{" "}
                      <b>
                        {q.best} / {q.maxScore}
                      </b>
                    </p>
                  )}
                  {(q.state === "open" || q.state === "in_progress") && (
                    <div className="mt-2">
                      <Button onClick={() => start(q)} loading={act.busy}>
                        {q.state === "in_progress" ? t("student:x.continue") : t("student:x.start_quiz")}
                      </Button>
                    </div>
                  )}
                </Card>
              </li>
            ))}
          </ul>
        )}
      </DataState>
    </>
  );
}
