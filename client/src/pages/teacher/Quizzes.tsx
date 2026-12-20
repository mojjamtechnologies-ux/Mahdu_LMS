import { Link } from 'react-router-dom';
import { Badge, Card, DataState, Empty, PageHeader } from '../../components/ui';
import { fmtDateTime } from '../../lib/format';
import { useFetch } from '../../lib/useFetch';
import { useTranslation } from "react-i18next";
import { tl } from "../../i18n";

interface Row { id: string; title: string; status: string; className: string; subject: string; closesAt: string; questions: number; takers: number; averagePercent: number | null }

export default function TeacherQuizzes() {
  const { t } = useTranslation();
  const d = useFetch<Row[]>('/quizzes/teacher');
  return (
    <>
      <PageHeader title={t("teacher:x.quizzes")} intro={t("teacher:x.auto_marked_quizzes_for_the_classes_you_teach")} />
      <p className="mb-4"><Link to="/teacher/quizzes/new" className="inline-block rounded-lg bg-brand-700 px-4 py-2 text-sm font-medium text-white">{t("teacher:x.new_quiz")}</Link></p>
      <DataState loading={d.loading} error={d.error}>
        {d.data && d.data.length === 0 ? <Empty>{t("teacher:x.you_have_not_made_any_quizzes_yet")}</Empty> : (
          <ul className="space-y-2">{d.data?.map((q) => (
            <li key={q.id}><Card>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Link className="font-medium text-brand-700 underline" to={`/teacher/quizzes/${q.id}`}>{q.title}</Link>
                <Badge tone={q.status === 'published' ? 'good' : q.status === 'draft' ? 'warn' : undefined}>{tl(q.status, "teacher")}</Badge>
              </div>
              <p className="text-sm text-muted">{t("teacher:x.quiz_class_subject_questions_closes", { className: q.className, subject: q.subject, count: q.questions, dateTime: fmtDateTime(q.closesAt) })}</p>
              {q.status !== 'draft' && <p className="text-sm">{t("teacher:x.students_took_it", { count: q.takers })}{q.averagePercent !== null ? t("teacher:x.average_averagepercent", { averagePercent: q.averagePercent }) : ''}</p>}
            </Card></li>
          ))}</ul>
        )}
      </DataState>
    </>
  );
}
