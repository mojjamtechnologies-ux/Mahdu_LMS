import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Alert, Badge, Button, Card, DataState, Empty, Field, PageHeader, Select, SmallButton, Table, Td, TextArea, Th } from '../../components/ui';
import { api, uploadFile } from '../../lib/api';
import { messageOf } from '../../lib/forms';
import type { FileInfo, NoteDetail, NoteSummary, TeacherAssignment } from '../../lib/types';
import { useAction, useFetch } from '../../lib/useFetch';
import { useTranslation } from "react-i18next";
import { tl } from "../../i18n";
import i18n from "../../i18n";

const MAX = 10 * 1024 * 1024;
const OK_EXT = ['pdf', 'doc', 'docx', 'ppt', 'pptx', 'jpg', 'jpeg', 'png'];
const STATUS = { draft: ['Draft', 'neutral'], published: ['Published', 'good'], archived: ['Archived', 'warn'] } as const;
const size = (b: number) => (b > 1024 * 1024 ? i18n.t("shared:x.size_mb", { size: (b / 1024 / 1024).toFixed(1) }) : i18n.t("shared:x.size_kb", { size: Math.max(1, Math.round(b / 1024)) }));

function Editor({ noteId, assignments, onClose }: { noteId: string | null; assignments: TeacherAssignment[]; onClose: (changed: boolean) => void }) {
  const { t } = useTranslation();
  const existing = useFetch<NoteDetail>(noteId ? `/lesson-notes/${noteId}` : null);
  const [pair, setPair] = useState(''); const [title, setTitle] = useState(''); const [topic, setTopic] = useState('');
  const [body, setBody] = useState(''); const [status, setStatus] = useState('draft'); const [files, setFiles] = useState<FileInfo[]>([]);
  const [uploading, setUploading] = useState(false); const [uploadError, setUploadError] = useState('');
  const save = useAction(); const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const n = existing.data; if (!n) return;
    setPair(`${n.classId}|${n.subjectId}`); setTitle(n.title); setTopic(n.topic ?? ''); setBody(n.body); setStatus(n.status); setFiles(n.files);
  }, [existing.data]);

  async function onPick(list: FileList | null) {
    const f = list?.[0]; if (!f) return;
    setUploadError('');
    const ext = f.name.split('.').pop()?.toLowerCase() ?? '';
    if (!OK_EXT.includes(ext)) { setUploadError(t("shared:x.this_file_type_is_not_allowed_use_pdf_word")); return; }
    if (f.size > MAX) { setUploadError(t("shared:x.that_file_is_larger_than_10_mb_please_choose_a")); return; }
    setUploading(true);
    try { const up = await uploadFile(f); setFiles((x) => [...x, up]); } catch (e) { setUploadError(messageOf(e)); }
    finally { setUploading(false); if (input.current) input.current.value = ''; }
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    const [classId, subjectId] = pair.split('|');
    const payload = { classId, subjectId, title, topic, body, status, fileIds: files.map((f) => f.id) };
    if (await save.run(() => (noteId ? api(`/lesson-notes/${noteId}`, { method: 'PATCH', body: payload }) : api('/lesson-notes', { body: payload })))) onClose(true);
  }

  return (
    <Card title={noteId ? t("teacher:x.edit_lesson_note") : t("teacher:x.new_lesson_note")}>
      <DataState loading={!!noteId && existing.loading} error={existing.error}>
        <form onSubmit={submit} className="grid gap-4 lg:max-w-3xl" noValidate>
          <Select label={t("teacher:x.class_and_subject")} value={pair} onChange={(e) => setPair(e.target.value)} error={save.fields.classId}>
            <option value="">{t("teacher:x.choose")}</option>
            {assignments.map((a) => <option key={a.id} value={`${a.classId}|${a.subjectId}`}>{a.className} · {a.subjectName}</option>)}
          </Select>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={t("teacher:x.title")} value={title} error={save.fields.title} onChange={(e) => setTitle(e.target.value)} />
            <Field label={t("teacher:x.topic_optional")} value={topic} error={save.fields.topic} onChange={(e) => setTopic(e.target.value)} />
          </div>
          <TextArea label={t("teacher:x.note")} rows={10} value={body} error={save.fields.body} onChange={(e) => setBody(e.target.value)} hint={t("teacher:x.plain_text_attach_files_below_for_slides")} />
          <div>
            <p className="mb-1.5 text-sm font-medium">{t("teacher:x.attachments")}</p>
            {files.length > 0 && (
              <ul className="mb-3 space-y-2">
                {files.map((f) => (
                  <li key={f.id} className="flex items-center justify-between gap-3 rounded-lg border border-line px-3 py-2 text-sm">
                    <span className="min-w-0 truncate">{f.name} <span className="text-muted">({size(f.sizeBytes)})</span></span>
                    <SmallButton type="button" tone="danger" onClick={() => setFiles((x) => x.filter((y) => y.id !== f.id))}>{t("teacher:x.remove")}</SmallButton>
                  </li>
                ))}
              </ul>
            )}
            <input ref={input} type="file" aria-label={t("teacher:x.add_an_attachment")} accept=".pdf,.doc,.docx,.ppt,.pptx,.jpg,.jpeg,.png" disabled={uploading || files.length >= 10}
              onChange={(e) => onPick(e.target.files)} className="block w-full text-sm file:mr-3 file:rounded-md file:border file:border-line file:bg-white file:px-3 file:py-1.5 file:text-sm file:font-medium" />
            <p className="mt-1.5 text-sm text-muted">{t("teacher:x.pdf_word_powerpoint_jpg_or_png_up_to_10_mb_each")}{uploading && t("teacher:x.uploading")}</p>
            {uploadError && <div className="mt-2"><Alert tone="error">{uploadError}</Alert></div>}
          </div>
          <Select label={t("teacher:x.visibility")} value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="draft">{t("teacher:x.draft_only_you_can_see_it")}</option><option value="published">{t("teacher:x.published_students_in_the_class_can_see_it")}</option><option value="archived">{t("teacher:x.archived_hidden_from_students")}</option>
          </Select>
          {save.error && <Alert tone="error">{save.error}</Alert>}
          <div className="flex flex-wrap gap-3">
            <div className="w-40"><Button type="submit" loading={save.busy} disabled={uploading || !pair}>{t("teacher:x.save_note")}</Button></div>
            <button type="button" onClick={() => onClose(false)} className="rounded-lg border border-line px-4 py-2.5 font-medium">{t("teacher:x.cancel")}</button>
          </div>
        </form>
      </DataState>
    </Card>
  );
}

export default function Notes() {
  const { t } = useTranslation();
  const assignments = useFetch<TeacherAssignment[]>('/teachers/me/assignments');
  const notes = useFetch<NoteSummary[]>('/lesson-notes');
  const [editing, setEditing] = useState<string | null | undefined>(undefined); // undefined = list view, null = new note

  if (editing !== undefined) {
    return (
      <>
        <PageHeader title={t("teacher:x.lesson_notes")} />
        <Editor noteId={editing} assignments={assignments.data ?? []} onClose={(changed) => { setEditing(undefined); if (changed) notes.reload(); }} />
      </>
    );
  }
  return (
    <>
      <PageHeader title={t("teacher:x.lesson_notes")} intro={t("teacher:x.write_notes_and_attach_handouts_for_the_classes")} />
      <Card title={t("teacher:x.your_notes")} action={<div className="w-36"><Button onClick={() => setEditing(null)} disabled={!assignments.data?.length}>{t("teacher:x.new_note")}</Button></div>}>
        <DataState loading={notes.loading} error={notes.error}>
          {notes.data?.length ? (
            <Table>
              <thead><tr><Th>{t("teacher:x.title")}</Th><Th>{t("teacher:x.class")}</Th><Th>{t("teacher:x.status")}</Th><Th /></tr></thead>
              <tbody>{notes.data.map((n) => (
                <tr key={n.id}>
                  <Td><div className="font-medium">{n.title}</div><div className="text-muted">{n.subjectName}{n.topic ? ` · ${n.topic}` : ''}{n.fileCount ? ` · ${t("teacher:x.files_count", { count: n.fileCount })}` : ''}</div></Td>
                  <Td>{n.className}</Td>
                  <Td><Badge tone={STATUS[n.status][1]}>{tl(STATUS[n.status][0], "teacher")}</Badge></Td>
                  <Td className="text-right"><SmallButton onClick={() => setEditing(n.id)}>{t("teacher:x.edit")}</SmallButton></Td>
                </tr>
              ))}</tbody>
            </Table>
          ) : <Empty>{assignments.data?.length ? t("teacher:x.no_lesson_notes_yet_choose_new_note_to_write") : t("teacher:x.you_need_a_class_assignment_from_the_2")}</Empty>}
        </DataState>
      </Card>
    </>
  );
}
