import { useState } from "react";
import {
  Alert,
  Badge,
  Button,
  Card,
  DataState,
  Empty,
  Field,
  PageHeader,
  Select,
} from "../../components/ui";
import { api } from "../../lib/api";
import { fmtDate } from "../../lib/format";
import type { Paged } from "../../lib/types";
import { useAction, useFetch } from "../../lib/useFetch";
import { useTranslation } from "react-i18next";
import i18n from "../../i18n";

interface Item {
  id: string;
  kind: "relationship" | "remove" | "add";
  status: string;
  parentName: string;
  parentEmail: string;
  studentName: string | null;
  currentRelationship: string | null;
  proposedRelationship: string | null;
  childName: string | null;
  admissionNumber: string | null;
  note: string;
  decisionNote: string | null;
  createdAt: string;
}
const WHAT = {
  get relationship() { return i18n.t("admin:x.change_relationship"); },
  get remove() { return i18n.t("admin:x.remove_link"); },
  get add() { return i18n.t("admin:x.add_a_child"); },
} as const;

export default function FamilyRequests() {
  const { t } = useTranslation("admin");
  const [status, setStatus] = useState("pending");
  const [page, setPage] = useState(1);
  const list = useFetch<Paged<Item>>(
    `/family/admin/requests?page=${page}${status ? `&status=${status}` : ""}`,
  );
  const act = useAction();
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [studentIds, setStudentIds] = useState<Record<string, string>>({});
  const decide = async (r: Item, decision: "approve" | "decline") => {
    if (
      await act.run(() =>
        api(`/family/admin/requests/${r.id}/decide`, {
          body: {
            decision,
            note: notes[r.id] || undefined,
            studentId: studentIds[r.id] || undefined,
          },
        }),
      )
    )
      list.reload();
  };
  return (
    <>
      <PageHeader
        title={t("familyRequests.title")}
        intro={t("familyRequests.intro")}
      />
      <div className="mb-4 max-w-xs">
        <Select
          label={t("familyRequests.show")}
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
        >
          <option value="pending">{t("familyRequests.waiting")}</option>
          <option value="">{t("familyRequests.all")}</option>
          <option value="approved">{t("familyRequests.approved")}</option>
          <option value="declined">{t("familyRequests.declined")}</option>
          <option value="cancelled">{t("familyRequests.cancelled")}</option>
        </Select>
      </div>
      {act.error && (
        <div className="mb-3">
          <Alert tone="error">{act.error}</Alert>
        </div>
      )}
      <DataState loading={list.loading} error={list.error}>
        {list.data && list.data.items.length === 0 ? (
          <Empty>{t("familyRequests.noRequests")}</Empty>
        ) : (
          <ul className="space-y-3">
            {list.data?.items.map((r) => (
              <li key={r.id}>
                <Card>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <b>
                      {r.kind === "relationship"
                        ? t("familyRequests.changeRelationship")
                        : r.kind === "remove"
                          ? t("familyRequests.removeLink")
                          : t("familyRequests.addChild")}
                    </b>
                    <Badge
                      tone={
                        r.status === "approved"
                          ? "good"
                          : r.status === "pending"
                            ? "warn"
                            : undefined
                      }
                    >
                      {t(`familyRequests.${r.status}`, {
                        defaultValue: r.status,
                      })}
                    </Badge>
                  </div>
                  <p className="mt-1 text-sm">
                    {r.parentName} ({r.parentEmail}) · {fmtDate(r.createdAt)}
                  </p>
                  <p className="text-sm">
                    {r.kind === "add" ? (
                      <>
                        {t("familyRequests.childNamed")}:{" "}
                        <b>{r.childName || t("familyRequests.notGiven")}</b>
                        {r.admissionNumber
                          ? `, ${t("familyRequests.admissionNumber")} ${r.admissionNumber}`
                          : ""}{" "}
                        ·{" "}
                        {r.proposedRelationship ?? t("familyRequests.guardian")}
                      </>
                    ) : (
                      <>
                        {t("familyRequests.child")}: <b>{r.studentName}</b>
                        {r.kind === "relationship" && (
                          <>
                            {" "}{t("admin:x.now_currentrelationship_asked_to_be", { currentRelationship: r.currentRelationship, proposedRelationship: r.proposedRelationship })}
                          </>
                        )}
                      </>
                    )}
                  </p>
                  <p className="mt-1 text-sm text-muted">“{r.note}”</p>
                  {r.decisionNote && (
                    <p className="mt-1 text-sm">
                      {t("familyRequests.reply")}: {r.decisionNote}
                    </p>
                  )}
                  {r.status === "pending" && (
                    <div className="mt-3 space-y-2">
                      {r.kind === "add" && (
                        <Field
                          label={t("familyRequests.studentId")}
                          value={studentIds[r.id] ?? ""}
                          onChange={(e) =>
                            setStudentIds({
                              ...studentIds,
                              [r.id]: e.target.value,
                            })
                          }
                        />
                      )}
                      <Field
                        label={t("familyRequests.note")}
                        maxLength={500}
                        value={notes[r.id] ?? ""}
                        onChange={(e) =>
                          setNotes({ ...notes, [r.id]: e.target.value })
                        }
                      />
                      <div className="flex gap-2">
                        <Button
                          onClick={() => decide(r, "approve")}
                          loading={act.busy}
                        >
                          {t("familyRequests.approve")}
                        </Button>
                        <Button
                          onClick={() => decide(r, "decline")}
                          loading={act.busy}
                        >
                          {t("familyRequests.decline")}
                        </Button>
                      </div>
                    </div>
                  )}
                </Card>
              </li>
            ))}
          </ul>
        )}
      </DataState>
    </>
  );
}
