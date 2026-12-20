import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Alert, Badge, Button, Card, DataState, Empty, Field, PageHeader, Select, SmallButton, Table, Td, TextArea, Th } from '../../components/ui';
import { api, uploadFile } from '../../lib/api';
import { checkFile, fileSize, fmtDateTime, fromLocalInput, toLocalInput } from '../../lib/format';
import { messageOf } from '../../lib/forms';
import type { AssignmentFull, FileInfo, TeacherAssignment, TeacherAssignmentRow } from '../../lib/types';
import { useAction, useFetch } from '../../lib/useFetch';
import { useTranslation } from "react-i18next";
import { tl } from "../../i18n";

export const STATUS_BADGE = { draft: ['Draft', 'neutral'], published: ['Published', 'good'], closed: ['Closed', 'warn'] } as const;

function Editor({ id, assignments, onClose }: { id: string | null; assignments: TeacherAssignment[]; onClose: (changed: boolean) => void }) {
  const { t } = useTranslation();
  const existing = useFetch<AssignmentFull>(id ? `/assignments/${id}` : null);
  const [pair, setPair] = useState(''); const [title, setTitle] = useState(''); const [description, setDescription] = useState(''); const [instructions, setInstructions] = useState('');
  const [maxMarks, setMaxMarks] = useState('20'); const [publishAt, setPublishAt] = useState(''); const [dueAt, setDueAt] = useState('');
  const [resubmit, setResubmit] = useState(false); const [status, setStatus] = useState('draft'); const [files, setFiles] = useState<FileInfo[]>([]);
  const [uploading, setUploading] = useState(false); const [uploadError, setUploadError] = useState('');
  const save = useAction(); const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const a = existing.data; if (!a) return;
    setPair(`${a.classId}|${a.subjectId}`); setTitle(a.title); setDescription(a.description); setInstructions(a.instructions); setMaxMarks(String(a.maxMarks));
    setPublishAt(toLocalInput(a.publishAt)); setDueAt(toLocalInput(a.dueAt)); setResubmit(a.allowResubmission); setStatus(a.status); setFiles(a.files);
  }, [existing.data]);

  async function onPick(list: FileList | null) {
    const f = list?.[0]; if (!f) return;
    const problem = checkFile(f); setUploadError(problem ?? ''); if (problem) return;
    setUploading(true);
    try { const up = await uploadFile(f, 'assignment'); setFiles((x) => [...x, up]); } catch (e) { setUploadError(messageOf(e)); }
    finally { setUploading(false); if (input.current) input.current.value = ''; }
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    const [classId, subjectId] = pair.split('|');
    const payload = { classId, subjectId, title, description, instructions, maxMarks: Number(maxMarks), publishAt: fromLocalInput(publishAt), dueAt: fromLocalInput(dueAt) ?? '', allowResubmission: resubmit, status, fileIds: files.map((f) => f.id) };
    if (await save.run(() => (id ? api(`/assignments/${id}`, { method: 'PATCH', body: payload }) : api('/assignments', { body: payload })))) onClose(true);
  }

  return (
    <Card title={id ? t("teacher:x.edit_assignment") : t("teacher:x.new_assignment")}>
      <DataState loading={!!id && existing.loading} error={existing.error}>
        <form onSubmit={submit} className="grid gap-4 lg:max-w-3xl" noValidate>
          <Select label={t("teacher:x.class_and_subject")} value={pair} onChange={(e) => setPair(e.target.value)}>
            <option value="">{t("teacher:x.choose")}</option>{assignments.map((a) => <option key={a.id} value={`${a.classId}|${a.subjectId}`}>{a.className} · {a.subjectName}</option>)}
          </Select>
          <Field label={t("teacher:x.title")} value={title} error={save.fields.title} onChange={(e) => setTitle(e.target.value)} />
          <TextArea label={t("teacher:x.description")} rows={4} value={description} error={save.fields.description} onChange={(e) => setDescription(e.target.value)} />
          <TextArea label={t("teacher:x.instructions_for_students")} rows={3} value={instructions} onChange={(e) => setInstructions(e.target.value)} hint={t("teacher:x.for_example_how_to_lay_out_the_answers_or_what")} />
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label={t("teacher:x.maximum_marks")} type="number" min="1" step="0.5" value={maxMarks} error={save.fields.maxMarks} onChange={(e) => setMaxMarks(e.target.value)} />
            <Field label={t("teacher:x.due_date_and_time")} type="datetime-local" value={dueAt} error={save.fields.dueAt} onChange={(e) => setDueAt(e.target.value)} />
            <Field label={t("teacher:x.show_to_students_from_optional")} type="datetime-local" value={publishAt} error={save.fields.publishAt} onChange={(e) => setPublishAt(e.target.value)} />
          </div>
          <label className="flex items-start gap-2 text-sm">
            <input type="checkbox" className="mt-0.5 h-4 w-4 accent-brand-500" checked={resubmit} onChange={(e) => setResubmit(e.target.checked)} />
            <span><span className="font-medium">{t("teacher:x.allow_resubmission")}</span> <span className="text-muted">{t("teacher:x.students_can_replace_their_work_until_you_start")}</span></span>
          </label>
          <div>
            <p className="mb-1.5 text-sm font-medium">{t("teacher:x.attachments")}</p>
            {files.length > 0 && (
              <ul className="mb-3 space-y-2">{files.map((f) => (
                <li key={f.id} className="flex items-center justify-between gap-3 rounded-lg border border-line px-3 py-2 text-sm">
                  <span className="min-w-0 truncate">{f.name} <span className="text-muted">({fileSize(f.sizeBytes)})</span></span>
                  <SmallButton type="button" tone="danger" onClick={() => setFiles((x) => x.filter((y) => y.id !== f.id))}>{t("teacher:x.remove")}</SmallButton>
                </li>))}</ul>
            )}
            <input ref={input} type="file" aria-label={t("teacher:x.add_an_attachment")} accept=".pdf,.doc,.docx,.ppt,.pptx,.jpg,.jpeg,.png" disabled={uploading || files.length >= 10} onChange={(e) => onPick(e.target.files)}
              className="block w-full text-sm file:mr-3 file:rounded-md file:border file:border-line file:bg-white file:px-3 file:py-1.5 file:text-sm file:font-medium" />
            <p className="mt-1.5 text-sm text-muted">{t("teacher:x.pdf_word_powerpoint_jpg_or_png_up_to_10_mb_each")}{uploading && t("teacher:x.uploading")}</p>
            {uploadError && <div className="mt-2"><Alert tone="error">{uploadError}</Alert></div>}
          </div>
          <Select label={t("teacher:x.status")} value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="draft">{t("teacher:x.draft_only_you_can_see_it")}</option><option value="published">{t("teacher:x.published_students_can_see_it_and_submit")}</option>
            {id && <option value="closed">{t("teacher:x.closed_visible_but_no_new_work_accepted")}</option>}
          </Select>
          {save.error && <Alert tone="error">{save.error}</Alert>}
          <div className="flex flex-wrap gap-3">
            <div className="w-44"><Button type="submit" loading={save.busy} disabled={uploading || !pair}>{t("teacher:x.save_assignment")}</Button></div>
            <button type="button" onClick={() => onClose(false)} className="rounded-lg border border-line px-4 py-2.5 font-medium">{t("teacher:x.cancel")}</button>
          </div>
        </form>
      </DataState>
    </Card>
  );
}

export default function Assignments() {
  const { t } = useTranslation();
  const mine = useFetch<TeacherAssignment[]>('/teachers/me/assignments');
  const list = useFetch<TeacherAssignmentRow[]>('/assignments');
  const [editing, setEditing] = useState<string | null | undefined>(undefined);

  if (editing !== undefined) {
    return (<><PageHeader title={t("teacher:x.assignments")} /><Editor id={editing} assignments={mine.data ?? []} onClose={(c) => { setEditing(undefined); if (c) list.reload(); }} /></>);
  }
  return (
    <>
      <PageHeader title={t("teacher:x.assignments")} intro={t("teacher:x.set_work_for_your_classes_then_mark_what")} />
      <Card title={t("teacher:x.your_assignments")} action={<div className="w-40"><Button onClick={() => setEditing(null)} disabled={!mine.data?.length}>{t("teacher:x.new_assignment")}</Button></div>}>
        <DataState loading={list.loading} error={list.error}>
          {list.data?.length ? (
            <Table>
              <thead><tr><Th>{t("teacher:x.assignment")}</Th><Th>{t("teacher:x.due")}</Th><Th>{t("teacher:x.handed_in")}</Th><Th>{t("teacher:x.status")}</Th><Th /></tr></thead>
              <tbody>{list.data.map((a) => (
                <tr key={a.id}>
                  <Td><Link className="font-medium text-brand-700 underline" to={`/teacher/assignments/${a.id}`}>{a.title}</Link><div className="text-muted">{a.className} · {a.subjectName}</div></Td>
                  <Td>{fmtDateTime(a.dueAt)}</Td>
                  <Td>{t("teacher:x.submittedcount_of_enrolledcount", { submittedCount: a.submittedCount, enrolledCount: a.enrolledCount })}{a.toMarkCount > 0 && <div><Badge tone="warn">{t("teacher:x.tomarkcount_to_mark", { toMarkCount: a.toMarkCount })}</Badge></div>}{a.lateCount > 0 && <div className="text-muted">{t("teacher:x.latecount_late", { lateCount: a.lateCount })}</div>}</Td>
                  <Td><Badge tone={STATUS_BADGE[a.status][1]}>{tl(STATUS_BADGE[a.status][0], "teacher")}</Badge></Td>
                  <Td className="text-right"><SmallButton onClick={() => setEditing(a.id)}>{t("teacher:x.edit")}</SmallButton></Td>
                </tr>))}</tbody>
            </Table>
          ) : <Empty>{mine.data?.length ? t("teacher:x.no_assignments_yet_choose_new_assignment_to_set") : t("teacher:x.you_need_a_class_assignment_from_the")}</Empty>}
        </DataState>
      </Card>
    </>
  );
}
