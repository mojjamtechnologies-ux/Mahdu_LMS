import { useState } from "react";
import { Link } from "react-router-dom";
import {
  Badge,
  DataState,
  Empty,
  PageHeader,
  Select,
} from "../../components/ui";
import { fmtDateTime } from "../../lib/format";
import type { MessageThreadSummary, Paged } from "../../lib/types";
import { useFetch } from "../../lib/useFetch";
import { useTranslation } from "react-i18next";

// Shared by the parent, teacher and administrator portals. `base` is '/parent', '/teacher' or '/admin'.
export default function MessagesInbox({
  base,
  canStart = true,
}: {
  base: string;
  canStart?: boolean;
}) {
  const { t } = useTranslation();
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const list = useFetch<Paged<MessageThreadSummary>>(
    `/messages/threads?page=${page}${status ? `&status=${status}` : ""}`,
  );
  return (
    <>
      <PageHeader
        title={t("messages.title")}
        intro={
          base === "/admin"
            ? t("messages.officeIntro")
            : base === "/parent"
              ? t("messages.parentIntro")
              : t("messages.teacherIntro")
        }
      />
      {canStart && (
        <p className="mb-4">
          <Link
            to={`${base}/messages/new`}
            className="inline-block rounded-lg bg-brand-700 px-4 py-2 text-sm font-medium text-white"
          >
            {t("messages.newMessage")}
          </Link>
        </p>
      )}
      <div className="mb-4 max-w-xs">
        <Select
          label={t("messages.show")}
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
        >
          <option value="">{t("messages.all")}</option>
          <option value="open">{t("messages.open")}</option>
          <option value="closed">{t("messages.closed")}</option>
        </Select>
      </div>
      <DataState loading={list.loading} error={list.error}>
        {list.data && list.data.items.length === 0 ? (
          <Empty>{t("messages.noConversations")}</Empty>
        ) : (
          <ul className="space-y-2">
            {list.data?.items.map((thread) => (
              <li key={thread.id}>
                <Link
                  to={`${base}/messages/${thread.id}`}
                  className="block rounded-xl border border-line bg-white p-4 hover:border-brand-700"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <p
                      className={
                        thread.unread ? "font-semibold" : "font-medium"
                      }
                    >
                      {thread.subject}
                    </p>
                    <div className="flex gap-2">
                      {thread.unread && (
                        <Badge tone="good">{t("messages.new")}</Badge>
                      )}
                      {thread.status === "closed" && (
                        <Badge>{t("messages.closed")}</Badge>
                      )}
                    </div>
                  </div>
                  <p className="text-sm text-muted">
                    {t("messages.about")} {thread.studentName} ·{" "}
                    {base === "/parent" ? thread.staffName : thread.parentName}{" "}
                    · {fmtDateTime(thread.lastMessageAt)}
                  </p>
                  {thread.lastSnippet && (
                    <p className="mt-1 truncate text-sm text-muted">
                      {thread.lastSnippet}
                    </p>
                  )}
                </Link>
              </li>
            ))}
          </ul>
        )}
        {list.data && list.data.total > list.data.pageSize && (
          <div className="mt-4 flex items-center justify-between text-sm">
            <button
              disabled={page <= 1}
              onClick={() => setPage(page - 1)}
              className="rounded border border-line px-3 py-1 disabled:opacity-40"
            >
              {t("messages.previous")}
            </button>
            <span>
              {t("messages.page", {
                page,
                pages: Math.ceil(list.data.total / list.data.pageSize),
              })}
            </span>
            <button
              disabled={page * list.data.pageSize >= list.data.total}
              onClick={() => setPage(page + 1)}
              className="rounded border border-line px-3 py-1 disabled:opacity-40"
            >
              {t("messages.next")}
            </button>
          </div>
        )}
      </DataState>
    </>
  );
}
