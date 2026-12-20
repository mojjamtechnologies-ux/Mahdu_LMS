import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Alert,
  Button,
  Card,
  DataState,
  Empty,
  Field,
  PageHeader,
  Select,
  TextArea,
} from "../../components/ui";
import { api } from "../../lib/api";
import type { ParentContact, TeacherContact } from "../../lib/types";
import { useAction, useFetch } from "../../lib/useFetch";
import { useTranslation } from "react-i18next";

export default function NewMessage({ base }: { base: "/parent" | "/teacher" }) {
  const { t } = useTranslation();
  const nav = useNavigate();
  const act = useAction();
  const contacts = useFetch<ParentContact[] | TeacherContact[]>(
    "/messages/contacts",
  );
  const [pick, setPick] = useState(""); // parent: "<studentId>|<teacherId or office>"; teacher: "<parentId>|<studentId>"
  const [subject, setSubject] = useState("");
  const [text, setText] = useState("");
  const options =
    base === "/parent"
      ? ((contacts.data as ParentContact[] | undefined)?.flatMap((k) => [
          {
            v: `${k.studentId}|office`,
            label: `${k.studentName}: ${t("messages.schoolOffice")}`,
          },
          ...k.teachers.map((teacher) => ({
            v: `${k.studentId}|${teacher.id}`,
            label: `${k.studentName}: ${teacher.name} (${teacher.isFormTeacher ? t("messages.formTeacher") : teacher.subjects.join(", ")})`,
          })),
        ]) ?? [])
      : ((contacts.data as TeacherContact[] | undefined)?.map((c) => ({
          v: `${c.parentId}|${c.studentId}`,
          label: `${c.parentName}, ${t("messages.parentOf")} ${c.studentName} (${c.className})`,
        })) ?? []);
  const send = async () => {
    const [a, b] = pick.split("|");
    const body =
      base === "/parent"
        ? {
            studentId: a,
            recipientId: b === "office" ? null : b,
            subject,
            body: text,
          }
        : { parentId: a, studentId: b, subject, body: text };
    let newId = "";
    const done = await act.run(async () => {
      const r = await api<{ id: string }>("/messages/threads", { body });
      newId = r.id;
    });
    if (done && newId) nav(`${base}/messages/${newId}`);
  };
  return (
    <>
      <PageHeader
        title={t("messages.newTitle")}
        intro={
          base === "/parent"
            ? t("messages.parentNewIntro")
            : t("messages.teacherNewIntro")
        }
      />
      <DataState loading={contacts.loading} error={contacts.error}>
        {options.length === 0 ? (
          <Empty>{t("messages.nobody")}</Empty>
        ) : (
          <Card>
            <div className="space-y-4">
              {act.error && <Alert tone="error">{act.error}</Alert>}
              <Select
                label={
                  base === "/parent"
                    ? t("Who is this for?")
                    : t("Parent or guardian")
                }
                value={pick}
                onChange={(e) => setPick(e.target.value)}
              >
                <option value="">{t("messages.choose")}</option>
                {options.map((o) => (
                  <option key={o.v} value={o.v}>
                    {o.label}
                  </option>
                ))}
              </Select>
              <Field
                label={t("messages.subject")}
                maxLength={150}
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
              />
              <TextArea
                label={t("messages.message")}
                rows={6}
                maxLength={4000}
                value={text}
                onChange={(e) => setText(e.target.value)}
              />
              <p className="text-xs text-muted">{t("messages.safeguarding")}</p>
              <Button
                onClick={send}
                loading={act.busy}
                disabled={!pick || !subject.trim() || !text.trim()}
              >
                {t("messages.send")}
              </Button>
            </div>
          </Card>
        )}
      </DataState>
    </>
  );
}
