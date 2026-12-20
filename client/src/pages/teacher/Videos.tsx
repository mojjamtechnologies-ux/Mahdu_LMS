import { useEffect, useState, type FormEvent } from 'react';
import { Alert, Badge, Button, Card, DataState, Empty, Field, PageHeader, Select, SmallButton, Table, Td, TextArea, Th } from '../../components/ui';
import { api } from '../../lib/api';
import type { TeacherAssignment, VideoLesson } from '../../lib/types';
import { useAction, useFetch } from '../../lib/useFetch';
import { youtubeId } from '../../lib/youtube';
import { useTranslation } from "react-i18next";

function Editor({ video, assignments, onClose }: { video: VideoLesson | null; assignments: TeacherAssignment[]; onClose: (changed: boolean) => void }) {
  const { t } = useTranslation();
  const [pair, setPair] = useState(''); const [title, setTitle] = useState(''); const [topic, setTopic] = useState('');
  const [url, setUrl] = useState(''); const [description, setDescription] = useState(''); const [instructions, setInstructions] = useState(''); const [status, setStatus] = useState('draft');
  const save = useAction();
  useEffect(() => {
    if (!video) return;
    setPair(`${video.classId}|${video.subjectId}`); setTitle(video.title); setTopic(video.topic ?? ''); setUrl(`https://youtu.be/${video.youtubeId}`);
    setDescription(video.description); setInstructions(video.instructions); setStatus(video.status);
  }, [video]);
  const id = youtubeId(url);

  async function submit(e: FormEvent) {
    e.preventDefault();
    const [classId, subjectId] = pair.split('|');
    const payload = { classId, subjectId, title, topic, url, description, instructions, status };
    if (await save.run(() => (video ? api(`/video-lessons/${video.id}`, { method: 'PATCH', body: payload }) : api('/video-lessons', { body: payload })))) onClose(true);
  }

  return (
    <Card title={video ? t("teacher:x.edit_video_lesson") : t("teacher:x.new_video_lesson")}>
      <form onSubmit={submit} className="grid gap-4 lg:max-w-3xl" noValidate>
        <Select label={t("teacher:x.class_and_subject")} value={pair} onChange={(e) => setPair(e.target.value)}>
          <option value="">{t("teacher:x.choose")}</option>{assignments.map((a) => <option key={a.id} value={`${a.classId}|${a.subjectId}`}>{a.className} · {a.subjectName}</option>)}
        </Select>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t("teacher:x.title")} value={title} error={save.fields.title} onChange={(e) => setTitle(e.target.value)} />
          <Field label={t("teacher:x.topic_optional")} value={topic} onChange={(e) => setTopic(e.target.value)} />
        </div>
        <Field label={t("teacher:x.youtube_link")} placeholder={t("teacher:x.https_www_youtube_com_watch_v")} value={url} error={save.fields.url} onChange={(e) => setUrl(e.target.value)}
          hint={t("teacher:x.the_video_stays_on_youtube_students_watch_it")} />
        {id && (
          <div className="aspect-video w-full max-w-xl overflow-hidden rounded-lg border border-line bg-black">
            <iframe title={t("teacher:x.video_preview")} src={`https://www.youtube-nocookie.com/embed/${id}`} className="h-full w-full" loading="lazy" allowFullScreen
              referrerPolicy="strict-origin-when-cross-origin" allow="encrypted-media; picture-in-picture" />
          </div>
        )}
        <TextArea label={t("teacher:x.description_optional")} rows={3} value={description} onChange={(e) => setDescription(e.target.value)} />
        <TextArea label={t("teacher:x.instructions_for_students_optional")} rows={3} value={instructions} onChange={(e) => setInstructions(e.target.value)} hint={t("teacher:x.for_example_watch_to_the_end_then_answer")} />
        <Select label={t("teacher:x.visibility")} value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="draft">{t("teacher:x.draft_only_you_can_see_it")}</option><option value="published">{t("teacher:x.published_students_in_the_class_can_watch_it")}</option>
        </Select>
        {save.error && <Alert tone="error">{save.error}</Alert>}
        <div className="flex flex-wrap gap-3">
          <div className="w-40"><Button type="submit" loading={save.busy} disabled={!pair}>{t("teacher:x.save_video")}</Button></div>
          <button type="button" onClick={() => onClose(false)} className="rounded-lg border border-line px-4 py-2.5 font-medium">{t("teacher:x.cancel")}</button>
        </div>
      </form>
    </Card>
  );
}

export default function Videos() {
  const { t } = useTranslation();
  const assignments = useFetch<TeacherAssignment[]>('/teachers/me/assignments');
  const videos = useFetch<VideoLesson[]>('/video-lessons');
  const [editing, setEditing] = useState<VideoLesson | null | undefined>(undefined);
  const row = useAction();

  async function toggle(v: VideoLesson) {
    if (await row.run(() => api(`/video-lessons/${v.id}`, { method: 'PATCH', body: { status: v.status === 'published' ? 'draft' : 'published' } }))) videos.reload();
  }
  async function remove(v: VideoLesson) {
    if (!window.confirm(t("teacher:x.delete_title_students_will_no_longer_see_it", { title: v.title }))) return;
    if (await row.run(() => api(`/video-lessons/${v.id}`, { method: 'DELETE' }))) videos.reload();
  }

  if (editing !== undefined) {
    return (<><PageHeader title={t("teacher:x.video_lessons")} /><Editor video={editing} assignments={assignments.data ?? []} onClose={(c) => { setEditing(undefined); if (c) videos.reload(); }} /></>);
  }
  return (
    <>
      <PageHeader title={t("teacher:x.video_lessons")} intro={t("teacher:x.share_youtube_videos_with_the_classes_you_teach")} />
      {row.error && <div className="mb-4"><Alert tone="error">{row.error}</Alert></div>}
      <Card title={t("teacher:x.your_videos")} action={<div className="w-36"><Button onClick={() => setEditing(null)} disabled={!assignments.data?.length}>{t("teacher:x.new_video")}</Button></div>}>
        <DataState loading={videos.loading} error={videos.error}>
          {videos.data?.length ? (
            <Table>
              <thead><tr><Th>{t("teacher:x.video")}</Th><Th>{t("teacher:x.class")}</Th><Th>{t("teacher:x.status")}</Th><Th /></tr></thead>
              <tbody>{videos.data.map((v) => (
                <tr key={v.id}>
                  <Td><div className="font-medium">{v.title}</div><div className="text-muted">{v.subjectName}{v.topic ? ` · ${v.topic}` : ''}</div></Td>
                  <Td>{v.className}</Td>
                  <Td><Badge tone={v.status === 'published' ? 'good' : 'neutral'}>{v.status === 'published' ? t("teacher:x.published") : t("teacher:x.draft")}</Badge></Td>
                  <Td className="whitespace-nowrap text-right">
                    <span className="inline-flex gap-2">
                      <SmallButton onClick={() => setEditing(v)}>{t("teacher:x.edit")}</SmallButton>
                      <SmallButton onClick={() => toggle(v)} disabled={row.busy}>{v.status === 'published' ? t("teacher:x.unpublish") : t("teacher:x.publish")}</SmallButton>
                      <SmallButton tone="danger" onClick={() => remove(v)} disabled={row.busy}>{t("teacher:x.delete")}</SmallButton>
                    </span>
                  </Td>
                </tr>
              ))}</tbody>
            </Table>
          ) : <Empty>{t("teacher:x.no_video_lessons_yet_choose_new_video_and_paste")}</Empty>}
        </DataState>
      </Card>
    </>
  );
}
