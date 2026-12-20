import { useState } from "react";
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
import { api } from "../../lib/api";
import { fmtDateTime } from "../../lib/format";
import type { MessageThreadDetail } from "../../lib/types";
import { useAction, useFetch } from "../../lib/useFetch";
import { useTranslation } from "react-i18next";

export default function MessageThread({
  base,
}: {
  base: "/parent" | "/teacher" | "/admin";
}) {
  const { id } = useParams();
  const { t } = useTranslation();
  const thread = useFetch<MessageThreadDetail>(`/messages/threads/${id}`);
  const send = useAction();
  const other = useAction();
  const [text, setText] = useState("");
  const isAdmin = base === "/admin";
  const post = async () => {
    if (
      await send.run(() =>
        api(`/messages/threads/${id}/messages`, { body: { body: text } }),
      )
    ) {
      setText("");
      thread.reload();
    }
  };
  const setStatus = async (status: string) => {
    if (
      await other.run(() =>
        api(`/messages/threads/${id}/status`, {
          method: "PATCH",
          body: { status },
        }),
      )
    )
      thread.reload();
  };
  const report = async (mid: string) => {
    const reason = window.prompt(
      t("shared:x.why_are_you_reporting_this_message_the"),
    );
    if (
      reason &&
      reason.trim().length >= 3 &&
      (await other.run(() =>
        api(`/messages/messages/${mid}/report`, {
          body: { reason: reason.trim() },
        }),
      ))
    )
      thread.reload();
  };
  const hide = async (mid: string, hidden: boolean) => {
    const reason = hidden
      ? (window.prompt(
          t("shared:x.reason_for_removing_this_message_kept_for_the"),
        ) ?? undefined)
      : undefined;
    if (hidden && !reason) return;
    if (
      await other.run(() =>
        api(`/messages/admin/messages/${mid}/hide`, {
          body: { hidden, reason },
        }),
      )
    )
      thread.reload();
  };
  return (
    <>
      <p className="mb-2 text-sm">
        <Link to={`${base}/messages`} className="text-brand-700 underline">
          {t("shared:x.all_messages")}
        </Link>
      </p>
      <DataState loading={thread.loading} error={thread.error}>
        {thread.data && (
          <>
            <PageHeader
              title={thread.data.subject}
              intro={t("shared:x.about_studentname_parentname_and_staffname", { studentName: thread.data.studentName, parentName: thread.data.parentName, staffName: thread.data.staffName })}
            />
            {thread.data.side === "oversight" && (
              <div className="mb-3">
                <Alert tone="success">
                  {t("shared:x.you_are_reviewing_this_conversation_as_an")}
                </Alert>
              </div>
            )}
            {other.error && (
              <div className="mb-3">
                <Alert tone="error">{other.error}</Alert>
              </div>
            )}
            <ul className="space-y-3">
              {thread.data.messages.map((m) => (
                <li
                  key={m.id}
                  className={`max-w-2xl rounded-xl border border-line p-4 ${m.mine ? "ml-auto bg-brand-50" : "bg-white"}`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
                    <span>
                      {m.mine ? t("shared:x.you") : m.senderName} ·{" "}
                      {fmtDateTime(m.createdAt)}
                    </span>
                    {m.reported && <Badge tone="warn">{t("shared:x.reported")}</Badge>}
                  </div>
                  {m.removed && m.body === null ? (
                    <p className="mt-2 text-sm italic text-muted">
                      {t("shared:x.this_message_was_removed_by_the_school")}
                    </p>
                  ) : (
                    <p className="mt-2 whitespace-pre-wrap text-sm">
                      {m.removed && (
                        <span className="mr-2 italic text-muted">
                          {t("shared:x.removed")}
                        </span>
                      )}
                      {m.body}
                    </p>
                  )}
                  <div className="mt-2 flex gap-2">
                    {!m.mine && !isAdmin && !m.removed && (
                      <SmallButton onClick={() => report(m.id)}>
                        {t("shared:x.report")}
                      </SmallButton>
                    )}
                    {isAdmin && (
                      <SmallButton onClick={() => hide(m.id, !m.removed)}>
                        {m.removed ? t("shared:x.restore") : t("shared:x.remove_from_view")}
                      </SmallButton>
                    )}
                  </div>
                </li>
              ))}
            </ul>
            {thread.data.canReply ? (
              <Card>
                <div className="mt-2 space-y-3">
                  {send.error && <Alert tone="error">{send.error}</Alert>}
                  <TextArea
                    label={t("shared:x.reply")}
                    rows={4}
                    maxLength={4000}
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                  />
                  <Button
                    onClick={post}
                    loading={send.busy}
                    disabled={!text.trim()}
                  >
                    {t("shared:x.send_reply")}
                  </Button>
                </div>
              </Card>
            ) : (
              thread.data.side !== "oversight" && (
                <p className="mt-4 text-sm text-muted">
                  {t("shared:x.this_conversation_is_closed")}
                </p>
              )
            )}
            {thread.data.canClose && (
              <div className="mt-4">
                <SmallButton
                  onClick={() =>
                    setStatus(
                      thread.data!.status === "open" ? "closed" : "open",
                    )
                  }
                >
                  {thread.data.status === "open"
                    ? t("shared:x.close_conversation")
                    : t("shared:x.reopen_conversation")}
                </SmallButton>
              </div>
            )}
          </>
        )}
      </DataState>
    </>
  );
}
