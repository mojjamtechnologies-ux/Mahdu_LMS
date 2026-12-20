import { useState } from "react";
import { Link } from "react-router-dom";
import {
  Alert,
  Badge,
  Card,
  DataState,
  Empty,
  PageHeader,
  Select,
  SmallButton,
  Table,
  Td,
  Th,
} from "../../components/ui";
import { api, ApiError } from "../../lib/api";
import { fmtDateTime, num, ordinal } from "../../lib/format";
import { messageOf } from "../../lib/forms";
import type {
  ClassResults,
  ResultsStatus,
  Session,
  Term,
} from "../../lib/types";
import { useFetch } from "../../lib/useFetch";
import { useTranslation } from "react-i18next";

export default function Results() {
  const { t } = useTranslation("admin");
  const sessions = useFetch<Session[]>("/academic/sessions");
  const termsQ = useFetch<Term[]>("/academic/terms");
  const terms = [...(termsQ.data ?? [])].sort((a, b) =>
    b.startDate > a.startDate ? 1 : -1,
  );
  const label = (t: Term) =>
    `${sessions.data?.find((s) => s.id === t.sessionId)?.name ?? ""} · ${t.name}`;
  const [pickedTerm, setPickedTerm] = useState("");
  const tid =
    pickedTerm || (terms.find((t) => t.isCurrent) ?? terms[0])?.id || "";
  const status = useFetch<ResultsStatus>(
    tid ? `/results/status?termId=${tid}` : null,
  );
  const [open, setOpen] = useState("");
  const res = useFetch<ClassResults>(
    open && tid ? `/results/class?termId=${tid}&classId=${open}` : null,
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [missing, setMissing] = useState<
    { field: string; message: string }[] | null
  >(null);
  const [note, setNote] = useState("");

  async function publish(allowIncomplete: boolean, classId: string) {
    setBusy(true);
    setError("");
    setNote("");
    if (!allowIncomplete) setMissing(null);
    try {
      await api("/results/publish", {
        body: { termId: tid, classId, allowIncomplete },
      });
      setMissing(null);
      setNote(t("results.publishedNote"));
      status.reload();
      res.reload();
    } catch (e) {
      if (e instanceof ApiError && e.code === "INCOMPLETE") {
        setMissing(e.details ?? []);
        setError(e.message);
      } else setError(messageOf(e));
    } finally {
      setBusy(false);
    }
  }
  async function unpublish(classId: string) {
    if (!window.confirm(t("results.confirmUnpublish"))) return;
    setBusy(true);
    setError("");
    setNote("");
    try {
      await api("/results/unpublish", { body: { termId: tid, classId } });
      setNote(t("results.unpublishedNote"));
      status.reload();
    } catch (e) {
      setError(messageOf(e));
    } finally {
      setBusy(false);
    }
  }
  const cls = status.data?.classes.find((c) => c.classId === open);

  return (
    <>
      <PageHeader title={t("results.title")} intro={t("results.intro")} />
      {!termsQ.loading && !terms.length ? (
        <Card>
          <Empty>{t("results.setup")}</Empty>
        </Card>
      ) : (
        <>
          <div className="mb-6 max-w-sm">
            <Select
              label={t("results.semester")}
              value={tid}
              onChange={(e) => {
                setPickedTerm(e.target.value);
                setOpen("");
                setMissing(null);
                setError("");
                setNote("");
              }}
            >
              {terms.map((term) => (
                <option key={term.id} value={term.id}>
                  {label(term)}
                </option>
              ))}
            </Select>
          </div>
          {error && (
            <div className="mb-4">
              <Alert tone="error">
                {error}
                {missing && (
                  <ul className="mt-2 list-disc pl-5">
                    {missing.map((m) => (
                      <li key={m.field}>
                        {m.field}: {m.message}
                      </li>
                    ))}
                  </ul>
                )}
              </Alert>
              {missing && open && (
                <div className="mt-2">
                  <SmallButton
                    onClick={() => publish(true, open)}
                    disabled={busy}
                  >
                    {t("results.publishAnyway")}
                  </SmallButton>
                </div>
              )}
            </div>
          )}
          {note && (
            <div className="mb-4">
              <Alert tone="success">{note}</Alert>
            </div>
          )}
          <Card title={t("results.classes")}>
            <DataState
              loading={status.loading && !status.data}
              error={status.error}
            >
              {status.data?.classes.length ? (
                <Table>
                  <thead>
                    <tr>
                      <Th>{t("results.class")}</Th>
                      <Th>{t("results.students")}</Th>
                      <Th>{t("results.subjectsWithScores")}</Th>
                      <Th>{t("results.scoresComplete")}</Th>
                      <Th>{t("results.status")}</Th>
                      <Th />
                    </tr>
                  </thead>
                  <tbody>
                    {status.data.classes.map((c) => (
                      <tr
                        key={c.classId}
                        className={open === c.classId ? "bg-brand-50" : ""}
                      >
                        <Td className="font-medium">{c.className}</Td>
                        <Td>{c.students}</Td>
                        <Td>{c.subjectsWithScores}</Td>
                        <Td>
                          {c.subjectsWithScores
                            ? t("admin:x.studentscomplete_of_students", { studentsComplete: c.studentsComplete, students: c.students })
                            : "-"}
                          {c.studentsIncomplete > 0 &&
                            c.subjectsWithScores > 0 && (
                              <div className="text-sm text-muted">
                                {c.studentsIncomplete}{" "}
                                {t("results.missingScores")}
                              </div>
                            )}
                        </Td>
                        <Td>
                          {c.publishedAt ? (
                            <>
                              <Badge tone="good">
                                {t("results.published")}
                              </Badge>
                              <div className="text-xs text-muted">
                                {fmtDateTime(c.publishedAt)}
                              </div>
                            </>
                          ) : (
                            <Badge tone="neutral">
                              {t("results.notPublished")}
                            </Badge>
                          )}
                        </Td>
                        <Td className="text-right">
                          <SmallButton
                            onClick={() => {
                              setOpen(c.classId);
                              setMissing(null);
                              setError("");
                              setNote("");
                            }}
                          >
                            {t("results.viewResults")}
                          </SmallButton>
                        </Td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              ) : (
                <Empty>{t("results.noStudents")}</Empty>
              )}
            </DataState>
          </Card>
          {open && cls && (
            <div className="mt-6">
              <Card
                title={t("results.classResults", { name: cls.className })}
                action={
                  cls.publishedAt ? (
                    <SmallButton
                      tone="danger"
                      onClick={() => unpublish(open)}
                      disabled={busy}
                    >
                      {t("results.unpublish")}
                    </SmallButton>
                  ) : (
                    <SmallButton
                      onClick={() => publish(false, open)}
                      disabled={busy || !cls.subjectsWithScores}
                    >
                      {t("results.publishResults")}
                    </SmallButton>
                  )
                }
              >
                <DataState loading={res.loading && !res.data} error={res.error}>
                  {res.data &&
                    (res.data.subjects.length ? (
                      <Table>
                        <thead>
                          <tr>
                            <Th>{t("results.student")}</Th>
                            {res.data.subjects.map((s) => (
                              <Th key={s.id}>{s.name}</Th>
                            ))}
                            <Th>{t("results.average")}</Th>
                            <Th>{t("results.position")}</Th>
                            <Th />
                          </tr>
                        </thead>
                        <tbody>
                          {res.data.students.map((s) => (
                            <tr key={s.studentId}>
                              <Td>
                                <div className="font-medium">{s.name}</div>
                                <div className="text-muted">
                                  {s.admissionNumber}
                                </div>
                              </Td>
                              {s.subjects.map((x) => (
                                <Td key={x.subjectId}>
                                  {x.complete ? (
                                    <>
                                      {num(x.percent)}%{" "}
                                      <Badge tone="neutral">{x.grade}</Badge>
                                    </>
                                  ) : (
                                    <span className="text-red-700">
                                      {t("results.missing")}
                                    </span>
                                  )}
                                </Td>
                              ))}
                              <Td>
                                {s.ranked ? (
                                  <>
                                    {num(s.average)}%{" "}
                                    <Badge tone="good">{s.grade}</Badge>
                                  </>
                                ) : (
                                  <span className="text-muted">
                                    {t("results.notRanked")}
                                  </span>
                                )}
                              </Td>
                              <Td>
                                {s.ranked
                                  ? t("admin:x.ordinalvalue_of_rankedcount", { ordinalValue: ordinal(s.position), rankedCount: res.data!.rankedCount })
                                  : "-"}
                              </Td>
                              <Td className="text-right">
                                <Link
                                  className="font-medium text-brand-700 underline"
                                  to={`/admin/results/${tid}/${s.studentId}`}
                                >
                                  {t("results.reportCard")}
                                </Link>
                              </Td>
                            </tr>
                          ))}
                        </tbody>
                      </Table>
                    ) : (
                      <Empty>{t("results.noScores")}</Empty>
                    ))}
                </DataState>
                <p className="mt-3 text-sm text-muted">
                  {t("results.rankingNote")}
                </p>
              </Card>
            </div>
          )}
        </>
      )}
    </>
  );
}
