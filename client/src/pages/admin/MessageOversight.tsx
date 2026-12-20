import { useState } from "react";
import { Link } from "react-router-dom";
import {
  Badge,
  DataState,
  Empty,
  Field,
  PageHeader,
  Select,
} from "../../components/ui";
import { fmtDateTime } from "../../lib/format";
import type { MessageThreadSummary, Paged } from "../../lib/types";
import { useFetch } from "../../lib/useFetch";
import { useTranslation } from "react-i18next";

// Every conversation between parents and staff, for safeguarding. Opening one is recorded in the audit log.
export default function MessageOversight() {
  const { t } = useTranslation("admin");
  const [q, setQ] = useState("");
  const [reported, setReported] = useState("");
  const [page, setPage] = useState(1);
  const qs = new URLSearchParams({
    page: String(page),
    ...(q.trim() && { q: q.trim() }),
    ...(reported && { reported }),
  });
  const list = useFetch<Paged<MessageThreadSummary>>(
    `/messages/admin/threads?${qs}`,
  );
  return (
    <>
      <PageHeader
        title={t("portal.allConversations")}
        intro={t("portal.conversationIntro")}
      />
      <div className="mb-4 grid gap-3 sm:grid-cols-2">
        <Field
          label={t("screens.search")}
          placeholder={t("admin:x.subject_parent_teacher_or_pupil")}
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setPage(1);
          }}
        />
        <Select
          label={t("portal.show")}
          value={reported}
          onChange={(e) => {
            setReported(e.target.value);
            setPage(1);
          }}
        >
          <option value="">{t("portal.everything")}</option>
          <option value="true">{t("portal.reportedOnly")}</option>
        </Select>
      </div>
      <DataState loading={list.loading} error={list.error}>
        {list.data && list.data.items.length === 0 ? (
          <Empty>{t("portal.noConversations")}</Empty>
        ) : (
          <ul className="space-y-2">
            {list.data?.items.map((thread) => (
              <li key={thread.id}>
                <Link
                  to={`/admin/messages/${thread.id}`}
                  className="block rounded-xl border border-line bg-white p-4 hover:border-brand-700"
                >
                  <div className="flex flex-wrap justify-between gap-2">
                    <p className="font-medium">{thread.subject}</p>
                    {thread.reported && (
                      <Badge tone="warn">{t("portal.reported")}</Badge>
                    )}
                  </div>
                  <p className="text-sm text-muted">
                    {t("admin:x.parentname_staffname_about_studentname_datetime", { parentName: thread.parentName, staffName: thread.staffName, studentName: thread.studentName, dateTime: fmtDateTime(thread.lastMessageAt) })}
                  </p>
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
              {t("Previous")}
            </button>
            <span>
              {t("Page")} {page} {t("of")}{" "}
              {Math.ceil(list.data.total / list.data.pageSize)}
            </span>
            <button
              disabled={page * list.data.pageSize >= list.data.total}
              onClick={() => setPage(page + 1)}
              className="rounded border border-line px-3 py-1 disabled:opacity-40"
            >
              {t("Next")}
            </button>
          </div>
        )}
      </DataState>
    </>
  );
}
