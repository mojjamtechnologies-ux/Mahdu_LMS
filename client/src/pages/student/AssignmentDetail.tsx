import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, useParams } from "react-router-dom";
import {
  Alert,
  Badge,
  Button,
  Card,
  DataState,
  PageHeader,
  SmallButton,
  TextArea,
} from "../../components/ui";
import { FileList } from "../../components/FileList";
import { api, uploadFile } from "../../lib/api";
import { checkFile, dueText, fileSize, fmtDateTime } from "../../lib/format";
import { messageOf } from "../../lib/forms";
import type { AssignmentFull, Attempt, FileInfo } from "../../lib/types";
import { useAction, useFetch } from "../../lib/useFetch";
import { useTranslation } from "react-i18next";

function AttemptView({
  a,
  max,
  label,
}: {
  a: Attempt;
  max: number;
  label: string;
}) {
  const { t } = useTranslation();
  return (
    <div className="space-y-3">
      <p className="font-medium">
        {label}{" "}
        <span className="font-normal text-muted">
          {t("student:x.handed_in_datetime", { dateTime: fmtDateTime(a.submittedAt) })}
        </span>{" "}
        {a.isLate && <Badge tone="bad">{t("student:x.late")}</Badge>}
      </p>
      {a.textResponse && (
        <p className="whitespace-pre-wrap break-words rounded-lg bg-brand-50 p-3">
          {a.textResponse}
        </p>
      )}
      <FileList files={a.files} />
      {a.status === "returned" ? (
        <div className="rounded-lg border border-brand-200 bg-white p-4">
          <p className="text-lg font-semibold">
            {t("student:x.marks_marks_max", { marks: a.marks, max })}
          </p>
          {a.feedback ? (
            <p className="mt-2 whitespace-pre-wrap break-words">
              <span className="font-medium">{t("student:x.teacher_s_feedback")}{" "} </span>
              {a.feedback}
            </p>
          ) : (
            <p className="mt-2 text-muted">
              {t("student:x.your_teacher_did_not_leave_written_feedback")}
            </p>
          )}
        </div>
      ) : (
        <p className="text-sm text-muted">
          {t("student:x.your_teacher_has_not_returned_this_work_yet")}
        </p>
      )}
    </div>
  );
}

export default function AssignmentDetail() {
  const { t } = useTranslation();
  const { id = "" } = useParams();
  const asg = useFetch<AssignmentFull>(`/assignments/${id}`);
  const mine = useFetch<{ attempts: Attempt[] }>(
    `/assignments/${id}/my-submission`,
  );
  const attempts = mine.data?.attempts ?? [];
  const latest = attempts[attempts.length - 1];

  const [text, setText] = useState("");
  const [files, setFiles] = useState<FileInfo[]>([]);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const [editing, setEditing] = useState(false);
  const [confirmation, setConfirmation] = useState("");
  const act = useAction();
  const input = useRef<HTMLInputElement>(null);

  const a = asg.data;
  const closed = a?.status === "closed";
  const canResubmit =
    !!a?.allowResubmission && !closed && !!latest && latest.status !== "graded";
  const showForm = !!a && !closed && (!latest || (canResubmit && editing));
  useEffect(() => {
    if (editing && latest) {
      setText(latest.status === "submitted" ? latest.textResponse : "");
      setFiles(latest.status === "submitted" ? latest.files : []);
    }
  }, [editing, latest?.id]);
  const pastDue = !!a && new Date(a.dueAt) < new Date();

  async function onPick(list: FileList | null) {
    const f = list?.[0];
    if (!f) return;
    const problem = checkFile(f);
    setUploadError(problem ?? "");
    if (problem) return;
    setUploading(true);
    try {
      const up = await uploadFile(f, "submission");
      setFiles((x) => [...x, up]);
    } catch (e) {
      setUploadError(messageOf(e));
    } finally {
      setUploading(false);
      if (input.current) input.current.value = "";
    }
  }
  async function submit(e: FormEvent) {
    e.preventDefault();
    setConfirmation("");
    let res:
      | {
          confirmation: {
            submittedAt: string;
            isLate: boolean;
            attempt: number;
          };
        }
      | undefined;
    if (
      await act.run(async () => {
        res = await api(`/assignments/${id}/submissions`, {
          body: { textResponse: text, fileIds: files.map((f) => f.id) },
        });
      })
    ) {
      setConfirmation(
        res!.confirmation.isLate ? t("student:x.submitted_on_date_after_the_deadline_so_it_is", { date: fmtDateTime(res!.confirmation.submittedAt) }) : t("student:x.submitted_on_date_on_time", { date: fmtDateTime(res!.confirmation.submittedAt) }),
      );
      setEditing(false);
      setText("");
      setFiles([]);
      mine.reload();
    }
  }

  return (
    <>
      <p className="mb-3 text-sm">
        <Link
          className="font-medium text-brand-700 underline"
          to="/student/assignments"
        >
          {t("student:x.all_assignments")}
        </Link>
      </p>
      <DataState loading={asg.loading} error={asg.error}>
        {a && (
          <>
            <PageHeader
              title={a.title}
              intro={t("student:x.subjectname_teachername_maxmarks_marks", { subjectName: a.subjectName, teacherName: a.teacherName, maxMarks: a.maxMarks })}
            />
            <div className="grid gap-6 xl:grid-cols-2">
              <Card title={t("student:x.the_task")}>
                <p className="mb-3 text-sm">
                  <span className="font-medium">{t("student:x.due")}</span>{" "}
                  {fmtDateTime(a.dueAt)}{" "}
                  {!latest && !closed && (
                    <span
                      className={
                        pastDue ? "font-medium text-red-700" : "text-muted"
                      }
                    >
                      ({dueText(a.dueAt)})
                    </span>
                  )}
                </p>
                {a.description && (
                  <p className="whitespace-pre-wrap break-words">
                    {a.description}
                  </p>
                )}
                {a.instructions && (
                  <p className="mt-3 whitespace-pre-wrap break-words rounded-lg bg-gold-100 px-3 py-2 text-sm">
                    <span className="font-medium">{t("student:x.instructions")}{" "} </span>
                    {a.instructions}
                  </p>
                )}
                {a.files.length > 0 && (
                  <div className="mt-4">
                    <p className="mb-2 text-sm font-medium">
                      {t("student:x.files_from_your_teacher")}
                    </p>
                    <FileList files={a.files} />
                  </div>
                )}
                <p className="mt-4 text-sm text-muted">
                  {a.allowResubmission
                    ? t("student:x.you_may_resubmit_this_assignment_after_your")
                    : t("student:x.you_can_hand_this_in_once_check_your_work")}
                </p>
              </Card>

              <Card title={t("student:x.your_work")}>
                <DataState loading={mine.loading} error={mine.error}>
                  {confirmation && (
                    <div className="mb-4">
                      <Alert tone="success">{confirmation}</Alert>
                    </div>
                  )}
                  {closed && !latest && (
                    <Alert tone="error">
                      {t("student:x.this_assignment_is_closed_so_it_can_no_longer")}
                    </Alert>
                  )}
                  {attempts.length > 1 && (
                    <div className="mb-5 space-y-4">
                      {attempts.slice(0, -1).map((x) => (
                        <div key={x.id} className="border-b border-line pb-4">
                          <AttemptView
                            a={x}
                            max={a.maxMarks}
                            label={t("student:x.attempt_attempt", { attempt: x.attempt })}
                          />
                        </div>
                      ))}
                    </div>
                  )}
                  {latest && !showForm && (
                    <AttemptView
                      a={latest}
                      max={a.maxMarks}
                      label={
                        attempts.length > 1
                          ? t("student:x.attempt_attempt_latest", { attempt: latest.attempt })
                          : t("student:x.what_you_handed_in")
                      }
                    />
                  )}
                  {latest?.status === "graded" && a.allowResubmission && (
                    <p className="mt-3 text-sm text-muted">
                      {t("student:x.your_teacher_is_marking_this_work_you_can_send")}
                    </p>
                  )}
                  {latest && canResubmit && !editing && (
                    <div className="mt-4">
                      <SmallButton onClick={() => setEditing(true)}>
                        {latest.status === "submitted"
                          ? t("student:x.change_my_answer")
                          : t("student:x.send_a_new_attempt")}
                      </SmallButton>
                    </div>
                  )}
                  {showForm && (
                    <form onSubmit={submit} className="grid gap-4" noValidate>
                      {pastDue && (
                        <Alert tone="error">
                          {t("student:x.the_deadline_has_passed_you_can_still_hand_this")}
                        </Alert>
                      )}
                      <TextArea
                        label={t("student:x.your_answer")}
                        rows={7}
                        value={text}
                        onChange={(e) => setText(e.target.value)}
                        hint={t("student:x.type_your_answer_attach_a_file_or_both")}
                      />
                      <div>
                        <p className="mb-1.5 text-sm font-medium">{t("student:x.files")}</p>
                        {files.length > 0 && (
                          <ul className="mb-3 space-y-2">
                            {files.map((f) => (
                              <li
                                key={f.id}
                                className="flex items-center justify-between gap-3 rounded-lg border border-line px-3 py-2 text-sm"
                              >
                                <span className="min-w-0 truncate">
                                  {f.name}{" "}
                                  <span className="text-muted">
                                    ({fileSize(f.sizeBytes)})
                                  </span>
                                </span>
                                <SmallButton
                                  type="button"
                                  tone="danger"
                                  onClick={() =>
                                    setFiles((x) =>
                                      x.filter((y) => y.id !== f.id),
                                    )
                                  }
                                >
                                  {t("student:x.remove")}
                                </SmallButton>
                              </li>
                            ))}
                          </ul>
                        )}
                        <input
                          ref={input}
                          type="file"
                          aria-label={t("student:x.attach_a_file")}
                          accept=".pdf,.doc,.docx,.ppt,.pptx,.jpg,.jpeg,.png"
                          disabled={uploading || files.length >= 5}
                          onChange={(e) => onPick(e.target.files)}
                          className="block w-full text-sm file:mr-3 file:rounded-md file:border file:border-line file:bg-white file:px-3 file:py-1.5 file:text-sm file:font-medium"
                        />
                        <p className="mt-1.5 text-sm text-muted">
                          {t("student:x.pdf_word_powerpoint_jpg_or_png_up_to_10_mb_each")}{uploading && t("student:x.uploading")}
                        </p>
                        {uploadError && (
                          <div className="mt-2">
                            <Alert tone="error">{uploadError}</Alert>
                          </div>
                        )}
                      </div>
                      {act.error && <Alert tone="error">{act.error}</Alert>}
                      <div className="flex flex-wrap gap-3">
                        <div className="w-44">
                          <Button
                            type="submit"
                            loading={act.busy}
                            disabled={uploading}
                          >
                            {latest ? t("student:x.resubmit") : t("student:x.hand_in")}
                          </Button>
                        </div>
                        {editing && (
                          <button
                            type="button"
                            onClick={() => setEditing(false)}
                            className="rounded-lg border border-line px-4 py-2.5 font-medium"
                          >
                            {t("student:x.cancel")}
                          </button>
                        )}
                      </div>
                    </form>
                  )}
                </DataState>
              </Card>
            </div>
          </>
        )}
      </DataState>
    </>
  );
}
