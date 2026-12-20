import { Link, useNavigate, useParams } from 'react-router-dom';
import { Alert, Badge, Button, Card, DataState, Empty, PageHeader } from '../../components/ui';
import { api } from '../../lib/api';
import { fmtDateTime } from '../../lib/format';
import { useAction, useFetch } from '../../lib/useFetch';
import { useTranslation } from "react-i18next";
import { tl } from "../../i18n";

interface Detail {
  id: string; title: string; status: 'draft' | 'published' | 'closed'; closesAt: string; opensAt: string | null; durationMinutes: number | null; maxAttempts: number; showAnswers: boolean;
  questions: { id: string; text: string; marks: number; options: { id: string; text: string; isCorrect: boolean }[] }[];
  results: { studentId: string; name: string; attempts: number; best: number | null; maxScore: number | null; lastAt: string | null }[];
}

export default function QuizDetail() {
  const { t } = useTranslation();
  const { id } = useParams(); const nav = useNavigate(); const d = useFetch<Detail>(`/quizzes/teacher/${id}`); const act = useAction();
  const run = async (path: string, method = 'POST') => { if (await act.run(() => api(`/quizzes/teacher/${id}${path}`, { method, body: method === 'POST' ? {} : undefined }))) d.reload(); };
  const remove = async () => { if (window.confirm(t("teacher:x.delete_this_draft")) && await act.run(() => api(`/quizzes/teacher/${id}`, { method: 'DELETE' }))) nav('/teacher/quizzes'); };
  return (
    <>
      <p className="mb-2 text-sm"><Link className="text-brand-700 underline" to="/teacher/quizzes">{t("teacher:x.all_quizzes")}</Link></p>
      <DataState loading={d.loading} error={d.error}>
        {d.data && (
          <>
            <PageHeader title={d.data.title} intro={t("teacher:x.closes_date_duration_attempts", { date: fmtDateTime(d.data.closesAt), duration: d.data.durationMinutes ? t("teacher:x.minutes_count", { count: d.data.durationMinutes }) : t("teacher:x.no_time_limit"), attempts: t("teacher:x.attempts_count", { count: d.data.maxAttempts }) })} />
            {act.error && <div className="mb-3"><Alert tone="error">{act.error}</Alert></div>}
            <div className="mb-4 flex flex-wrap items-center gap-3">
              <Badge tone={d.data.status === 'published' ? 'good' : d.data.status === 'draft' ? 'warn' : undefined}>{tl(d.data.status, "teacher")}</Badge>
              {d.data.status === 'draft' && <><Link to={`/teacher/quizzes/${id}/edit`} className="rounded-lg border border-line px-3 py-1.5 text-sm">{t("teacher:x.edit")}</Link><Button onClick={() => run('/publish')} loading={act.busy}>{t("teacher:x.publish_to_the_class")}</Button><Button onClick={remove}>{t("teacher:x.delete_draft")}</Button></>}
              {d.data.status === 'published' && <Button onClick={() => { if (window.confirm(t("teacher:x.close_now_anyone_still_taking_it_is_submitted"))) run('/close'); }} loading={act.busy}>{t("teacher:x.close_now")}</Button>}
            </div>

            <Card title={t("teacher:x.questions")}>
              <ol className="space-y-4 text-sm">{d.data.questions.map((q) => (
                <li key={q.id}><p className="font-medium">{q.text} <span className="text-muted">{t("teacher:x.marks_in_brackets", { count: q.marks })}</span></p>
                  <ul className="ml-4 list-disc">{q.options.map((o) => <li key={o.id} className={o.isCorrect ? 'font-semibold text-green-800' : ''}>{o.text}{o.isCorrect ? ' ✓' : ''}</li>)}</ul></li>
              ))}</ol>
            </Card>

            {d.data.status !== 'draft' && (
              <div className="mt-4"><Card title={t("teacher:x.results_best_attempt")}>
                {d.data.results.length === 0 ? <Empty>{t("teacher:x.no_students_are_enrolled_in_this_class")}</Empty> : (
                  <table className="w-full text-sm"><caption className="sr-only">{t("teacher:x.results_by_student")}</caption>
                    <thead><tr><th scope="col" className="py-1 text-left">{t("teacher:x.student")}</th><th scope="col" className="text-right">{t("teacher:x.attempts")}</th><th scope="col" className="text-right">{t("teacher:x.best_score")}</th></tr></thead>
                    <tbody>{d.data.results.map((r) => <tr key={r.studentId} className="border-t border-line"><th scope="row" className="py-1 text-left font-normal">{r.name}</th><td className="text-right">{r.attempts}</td><td className="text-right">{r.best !== null ? `${r.best} / ${r.maxScore}` : <span className="text-muted">{t("teacher:x.not_taken")}</span>}</td></tr>)}</tbody>
                  </table>
                )}
              </Card></div>
            )}
          </>
        )}
      </DataState>
    </>
  );
}
