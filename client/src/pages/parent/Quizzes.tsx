import { useState } from 'react';
import { Badge, Card, DataState, Empty, PageHeader } from '../../components/ui';
import { fmtDateTime } from '../../lib/format';
import { useFetch } from '../../lib/useFetch';
import { useTranslation } from "react-i18next";

interface Quiz { id: string; title: string; subject: string; closesAt: string; attemptsUsed: number; maxAttempts: number; best: number | null; maxScore: number | null; state: string }

export default function ParentQuizzes() {
  const { t } = useTranslation();
  const d = useFetch<{ studentId: string; name: string; quizzes: Quiz[] }[]>('/quizzes/parent');
  const [pick, setPick] = useState<string | null>(null);
  const child = d.data?.find((c) => c.studentId === pick) ?? d.data?.[0];
  return (
    <>
      <PageHeader title={t("parent:x.quizzes")} intro={t("parent:x.quizzes_your_children_have_been_set_and_how")} />
      <DataState loading={d.loading} error={d.error}>
        {d.data && d.data.length === 0 ? <Empty>{t("parent:x.no_children_are_linked_to_your_account_yet")}</Empty> : child && (
          <>
            {d.data!.length > 1 && <div role="tablist" aria-label={t("parent:x.choose_a_child")} className="mb-4 flex flex-wrap gap-2">{d.data!.map((c) => <button key={c.studentId} role="tab" aria-selected={c.studentId === child.studentId} onClick={() => setPick(c.studentId)} className={`rounded-full border px-4 py-1.5 text-sm ${c.studentId === child.studentId ? 'border-brand-700 bg-brand-700 text-white' : 'border-line bg-white'}`}>{c.name}</button>)}</div>}
            {child.quizzes.length === 0 ? <Empty>{t("parent:x.no_quizzes_for_name_yet", { name: child.name })}</Empty> : (
              <ul className="space-y-2">{child.quizzes.map((q) => (
                <li key={q.id}><Card>
                  <div className="flex flex-wrap items-center justify-between gap-2"><b>{q.title}</b><Badge tone={q.best !== null ? 'good' : 'warn'}>{q.best !== null ? `${q.best} / ${q.maxScore}` : q.state === 'closed' ? t("parent:x.not_taken") : t("parent:x.not_yet_taken")}</Badge></div>
                  <p className="text-sm text-muted">{t("parent:x.quiz_closes_attempts_used", { subject: q.subject, dateTime: fmtDateTime(q.closesAt), attemptsUsed: q.attemptsUsed, count: q.maxAttempts })}</p>
                </Card></li>
              ))}</ul>
            )}
          </>
        )}
      </DataState>
    </>
  );
}
