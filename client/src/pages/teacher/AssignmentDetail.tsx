import { useEffect, useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Alert, Badge, Button, Card, DataState, Empty, Field, PageHeader, SmallButton, Table, Td, TextArea, Th } from '../../components/ui';
import { FileList } from '../../components/FileList';
import { api } from '../../lib/api';
import { fmtDateTime } from '../../lib/format';
import type { AssignmentFull, Attempt, RosterRow } from '../../lib/types';
import { useAction, useFetch } from '../../lib/useFetch';
import { STATUS_BADGE } from './Assignments';
import { useTranslation } from "react-i18next";
import { tl } from "../../i18n";

const ROW_BADGE = { not_submitted: ['Not handed in', 'neutral'], submitted: ['To mark', 'warn'], graded: ['Marked, not returned', 'warn'], returned: ['Returned', 'good'] } as const;

function Marking({ assignment, studentId, onSaved }: { assignment: AssignmentFull; studentId: string; onSaved: () => void }) {
  const { t } = useTranslation();
  const data = useFetch<{ studentName: string; attempts: Attempt[] }>(`/assignments/${assignment.id}/students/${studentId}/submission`);
  const [marks, setMarks] = useState(''); const [feedback, setFeedback] = useState(''); const [saved, setSaved] = useState('');
  const act = useAction();
  const attempts = data.data?.attempts ?? []; const latest = attempts[attempts.length - 1];

  // Re-sync the fields from the server after a save, but keep the "saved" message on screen.
  useEffect(() => { setMarks(latest?.marks != null ? String(latest.marks) : ''); setFeedback(latest?.feedback ?? ''); }, [latest?.id, latest?.marks, latest?.feedback]);

  async function save(returnToStudent: boolean, e?: FormEvent) {
    e?.preventDefault(); setSaved('');
    if (await act.run(() => api(`/submissions/${latest!.id}/grade`, { method: 'PUT', body: { marks: Number(marks), feedback, returnToStudent } }))) {
      setSaved(returnToStudent ? t("teacher:x.marks_saved_and_returned_to_the_student") : t("teacher:x.marks_saved_the_student_cannot_see_them_until")); data.reload(); onSaved();
    }
  }

  return (
    <Card title={data.data ? t("teacher:x.work_from_studentname", { studentName: data.data.studentName }) : t("teacher:x.student_work")}>
      <DataState loading={data.loading} error={data.error}>
        {!latest ? <Empty>{t("teacher:x.this_student_has_not_handed_in_any_work_yet")}</Empty> : (
          <div className="space-y-6">
            {attempts.slice(0, -1).map((a) => (
              <div key={a.id} className="rounded-lg border border-line p-3 text-sm">
                <p className="font-medium">{t("teacher:x.attempt_attempt", { attempt: a.attempt })}{" "} <span className="font-normal text-muted">{t("teacher:x.datetime_marked", { dateTime: fmtDateTime(a.submittedAt) })}{" "} {a.marks ?? '-'} / {assignment.maxMarks}</span></p>
                {a.textResponse && <p className="mt-1 whitespace-pre-wrap break-words text-muted">{a.textResponse}</p>}
              </div>
            ))}
            <div>
              <p className="mb-2 font-medium">
                {attempts.length > 1 ? t("teacher:x.attempt_attempt_latest", { attempt: latest.attempt }) : t("teacher:x.submission")} <span className="font-normal text-muted">{t("teacher:x.handed_in_datetime", { dateTime: fmtDateTime(latest.submittedAt) })}</span> {latest.isLate && <Badge tone="bad">{t("teacher:x.late")}</Badge>}
              </p>
              {latest.textResponse ? <p className="whitespace-pre-wrap break-words rounded-lg bg-brand-50 p-3">{latest.textResponse}</p> : <p className="text-sm text-muted">{t("teacher:x.no_written_answer")}</p>}
              {latest.files.length > 0 && <div className="mt-3"><FileList files={latest.files} /></div>}
            </div>
            <form onSubmit={(e) => save(false, e)} className="grid gap-4 border-t border-line pt-5 lg:max-w-xl" noValidate>
              <Field label={t("teacher:x.marks_out_of_maxmarks", { maxMarks: assignment.maxMarks })} type="number" min="0" max={assignment.maxMarks} step="0.5" value={marks} error={act.fields.marks} onChange={(e) => setMarks(e.target.value)} />
              <TextArea label={t("teacher:x.feedback_for_the_student")} rows={4} value={feedback} onChange={(e) => setFeedback(e.target.value)} />
              {act.error && !act.fields.marks && <Alert tone="error">{act.error}</Alert>}
              {saved && <Alert tone="success">{saved}</Alert>}
              <div className="flex flex-wrap gap-3">
                {latest.status !== 'returned' && <button type="submit" disabled={act.busy || marks === ''} className="rounded-lg border border-line px-4 py-2.5 font-medium disabled:opacity-50">{t("teacher:x.save_marks")}</button>}
                <div className="w-64"><Button type="button" loading={act.busy} disabled={marks === ''} onClick={() => save(true)}>{latest.status === 'returned' ? t("teacher:x.update_and_return") : t("teacher:x.save_and_return_to_student")}</Button></div>
              </div>
            </form>
          </div>
        )}
      </DataState>
    </Card>
  );
}

export default function AssignmentDetail() {
  const { t } = useTranslation();
  const { id = '' } = useParams();
  const a = useFetch<AssignmentFull>(`/assignments/${id}`);
  const roster = useFetch<RosterRow[]>(`/assignments/${id}/roster`);
  const [picked, setPicked] = useState('');
  const act = useAction(); const [note, setNote] = useState('');
  const markedNotReturned = roster.data?.filter((r) => r.status === 'graded').length ?? 0;

  async function returnAll() {
    setNote('');
    let n = 0;
    if (await act.run(async () => { n = (await api<{ returned: number }>(`/assignments/${id}/return-graded`, { method: 'POST', body: {} })).returned; })) { setNote(t("teacher:x.pieces_of_marked_work_returned", { count: n })); roster.reload(); }
  }
  async function setStatus(status: string) { if (await act.run(() => api(`/assignments/${id}`, { method: 'PATCH', body: { status } }))) a.reload(); }

  return (
    <>
      <p className="mb-3 text-sm"><Link className="font-medium text-brand-700 underline" to="/teacher/assignments">{t("teacher:x.all_assignments")}</Link></p>
      <DataState loading={a.loading} error={a.error}>
        {a.data && (
          <>
            <PageHeader title={a.data.title} intro={t("teacher:x.classname_subjectname_due_datetime_maxmarks", { className: a.data.className, subjectName: a.data.subjectName, dateTime: fmtDateTime(a.data.dueAt), maxMarks: a.data.maxMarks })} />
            <div className="mb-6 flex flex-wrap items-center gap-3">
              <Badge tone={STATUS_BADGE[a.data.status][1]}>{tl(STATUS_BADGE[a.data.status][0], "teacher")}</Badge>
              <span className="text-sm text-muted">{a.data.allowResubmission ? t("teacher:x.resubmission_allowed") : t("teacher:x.resubmission_not_allowed")}</span>
              {a.data.status === 'published' && <SmallButton onClick={() => setStatus('closed')} disabled={act.busy}>{t("teacher:x.close_assignment")}</SmallButton>}
              {a.data.status === 'closed' && <SmallButton onClick={() => setStatus('published')} disabled={act.busy}>{t("teacher:x.reopen")}</SmallButton>}
              {a.data.status === 'draft' && <SmallButton onClick={() => setStatus('published')} disabled={act.busy}>{t("teacher:x.publish")}</SmallButton>}
            </div>
            {act.error && <div className="mb-4"><Alert tone="error">{act.error}</Alert></div>}
            {note && <div className="mb-4"><Alert tone="success">{note}</Alert></div>}
            <div className="grid gap-6 2xl:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
              <Card title={t("teacher:x.class_list")} action={markedNotReturned > 0 ? <SmallButton onClick={returnAll} disabled={act.busy}>{t("teacher:x.return_markednotreturned_marked", { markedNotReturned })}</SmallButton> : undefined}>
                <DataState loading={roster.loading} error={roster.error}>
                  {roster.data?.length ? (
                    <Table>
                      <thead><tr><Th>{t("teacher:x.student")}</Th><Th>{t("teacher:x.status")}</Th><Th>{t("teacher:x.marks")}</Th><Th /></tr></thead>
                      <tbody>{roster.data.map((r) => (
                        <tr key={r.studentId} className={picked === r.studentId ? 'bg-brand-50' : ''}>
                          <Td><div className="font-medium">{r.name}</div><div className="text-muted">{r.admissionNumber}</div></Td>
                          <Td><Badge tone={ROW_BADGE[r.status][1]}>{tl(ROW_BADGE[r.status][0], "teacher")}</Badge>{r.isLate && <> <Badge tone="bad">{t("teacher:x.late")}</Badge></>}{(r.attempt ?? 0) > 1 && <div className="text-muted">{t("teacher:x.attempt_attempt", { attempt: r.attempt })}</div>}</Td>
                          <Td>{r.marks ?? '-'}</Td>
                          <Td className="text-right">{r.submissionId && <SmallButton onClick={() => setPicked(r.studentId)}>{r.status === 'submitted' ? t("teacher:x.mark") : t("teacher:x.view")}</SmallButton>}</Td>
                        </tr>))}</tbody>
                    </Table>
                  ) : <Empty>{t("teacher:x.no_students_are_in_this_class_yet")}</Empty>}
                </DataState>
              </Card>
              <div>{picked ? <Marking key={picked} assignment={a.data} studentId={picked} onSaved={roster.reload} /> : <Card><Empty>{t("teacher:x.choose_a_student_to_read_their_work_and_give")}</Empty></Card>}</div>
            </div>
          </>
        )}
      </DataState>
    </>
  );
}
