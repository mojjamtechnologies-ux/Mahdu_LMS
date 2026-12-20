import { useState } from 'react';
import { Card, DataState, PageHeader, Select } from '../../components/ui';
import { ExamList, TimetableView } from '../../components/schedule/parts';
import type { ExamPaper, TimetableData } from '../../lib/types';
import { useFetch } from '../../lib/useFetch';
import { useTranslation } from "react-i18next";
import i18n from "../../i18n";

export function TeacherTimetable() {
  const t = useFetch<TimetableData>('/teachers/me/timetable');
  return (
    <>
      <PageHeader title={i18n.t("teacher:x.my_timetable")} intro={t.data?.session ? i18n.t("teacher:x.lessons_for_the_classes_and_subjects_you_teach", { name: t.data.session.name }) : undefined} />
      <DataState loading={t.loading} error={t.error}><TimetableView entries={t.data?.entries ?? []} showClass showTeachers={false} /></DataState>
    </>
  );
}

export function TeacherExams() {
  const { t } = useTranslation();
  const [scope, setScope] = useState<'upcoming' | 'all'>('upcoming');
  const e = useFetch<ExamPaper[]>(`/teachers/me/exams?scope=${scope}`);
  return (
    <>
      <PageHeader title={t("teacher:x.examinations")} intro={t("teacher:x.papers_for_the_classes_and_subjects_you_teach")} />
      <div className="mb-4 max-w-xs"><Select label={t("teacher:x.show")} value={scope} onChange={(ev) => setScope(ev.target.value as 'upcoming' | 'all')}><option value="upcoming">{t("teacher:x.upcoming_only")}</option><option value="all">{t("teacher:x.all_including_past")}</option></Select></div>
      <Card><DataState loading={e.loading && !e.data} error={e.error}><ExamList papers={e.data ?? []} showClass emptyText={t("teacher:x.no_published_examinations_for_your_classes_yet")} /></DataState></Card>
    </>
  );
}
