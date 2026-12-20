import { useState } from 'react';
import { Card, DataState, Empty, PageHeader, Select } from '../../components/ui';
import { ExamList, TimetableView } from '../../components/schedule/parts';
import type { Child, ExamPaper, TimetableData } from '../../lib/types';
import { useFetch } from '../../lib/useFetch';
import { useTranslation } from "react-i18next";
import i18n from "../../i18n";

function useChild() {
  const { t } = useTranslation();
  const kids = useFetch<Child[]>('/parents/me/children');
  const [picked, setPicked] = useState('');
  const child = kids.data?.find((k) => k.id === picked) ?? kids.data?.[0];
  const picker = kids.data && kids.data.length > 1 ? (
    <div className="mb-4 max-w-xs"><Select label={t("parent:x.child")} value={child?.id ?? ''} onChange={(e) => setPicked(e.target.value)}>{kids.data.map((k) => <option key={k.id} value={k.id}>{k.firstName} {k.lastName}</option>)}</Select></div>
  ) : null;
  return { kids, child, picker };
}

function Timetable({ id }: { id: string }) {
  const t = useFetch<TimetableData>(`/parents/me/children/${id}/timetable`);
  return <DataState loading={t.loading && !t.data} error={t.error}>{t.data?.className ? <TimetableView entries={t.data.entries} /> : <Card><Empty>{i18n.t("parent:x.not_placed_in_a_class_this_session_2")}</Empty></Card>}</DataState>;
}

export function ParentTimetable() {
  const { t } = useTranslation();
  const { kids, child, picker } = useChild();
  return (
    <>
      <PageHeader title={t("parent:x.timetable")} intro={t("parent:x.the_weekly_lesson_timetable_for_your_child_s")} />
      <DataState loading={kids.loading} error={kids.error}>{child ? <>{picker}<Timetable id={child.id} /></> : <Card><Empty>{t("parent:x.no_children_are_linked_to_your_account_yet")}</Empty></Card>}</DataState>
    </>
  );
}

function Exams({ id, scope }: { id: string; scope: string }) {
  const { t } = useTranslation();
  const e = useFetch<ExamPaper[]>(`/parents/me/children/${id}/exams?scope=${scope}`);
  return <Card><DataState loading={e.loading && !e.data} error={e.error}><ExamList papers={e.data ?? []} emptyText={t("parent:x.no_examinations_have_been_published_for_this")} /></DataState></Card>;
}

export function ParentExams() {
  const { t } = useTranslation();
  const { kids, child, picker } = useChild();
  const [scope, setScope] = useState('upcoming');
  return (
    <>
      <PageHeader title={t("parent:x.examinations")} intro={t("parent:x.dates_times_and_venues_published_by_the_school")} />
      <DataState loading={kids.loading} error={kids.error}>
        {child ? (
          <>
            {picker}
            <div className="mb-4 max-w-xs"><Select label={t("parent:x.show")} value={scope} onChange={(e) => setScope(e.target.value)}><option value="upcoming">{t("parent:x.upcoming_only")}</option><option value="all">{t("parent:x.all_including_past")}</option></Select></div>
            <Exams id={child.id} scope={scope} />
          </>
        ) : <Card><Empty>{t("parent:x.no_children_are_linked_to_your_account_yet")}</Empty></Card>}
      </DataState>
    </>
  );
}

// Dashboard card: the next few papers for one child.
export function UpcomingExams({ childId }: { childId: string }) {
  const { t } = useTranslation();
  const e = useFetch<ExamPaper[]>(`/parents/me/children/${childId}/exams?scope=upcoming`);
  if (!e.data?.length) return null;
  return <div className="mt-3 border-t border-line pt-3"><p className="mb-1 text-sm font-semibold">{t("parent:x.upcoming_examinations")}</p><ExamList papers={e.data.slice(0, 3)} emptyText="" /></div>;
}
