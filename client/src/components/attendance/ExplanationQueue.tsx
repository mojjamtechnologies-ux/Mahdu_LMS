import { useState } from "react";
import { Alert, Badge, Button, Card, DataState, Empty, TextArea } from "../ui";
import { api } from "../../lib/api";
import { fmtDay, timeAgo } from "../../lib/format";
import type { ExplanationRow } from "../../lib/types";
import { useAction, useFetch } from "../../lib/useFetch";
import { EXPLANATIONS_CHANGED } from "./parts";
import { useTranslation } from "react-i18next";
import { tl } from "../../i18n";

const FILTERS: [string, string][] = [
  ["pending", "Waiting for a reply"],
  ["accepted", "Accepted"],
  ["declined", "Not accepted"],
  ["", "All"],
];

function Item({ e, onDone }: { e: ExplanationRow; onDone: () => void }) {
  const { t } = useTranslation();
  const [note, setNote] = useState("");
  const act = useAction();
  async function review(status: "accepted" | "declined") {
    if (
      await act.run(() =>
        api(`/attendance/explanations/${e.id}`, {
          method: "PATCH",
          body: { status, note: note.trim() || undefined },
        }),
      )
    ) {
      window.dispatchEvent(new Event(EXPLANATIONS_CHANGED));
      onDone();
    }
  }
  return (
    <li className="rounded-xl border border-line bg-white p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-semibold">
          {e.studentName}{" "}
          <span className="font-normal text-muted">· {e.className}</span>
        </p>
        <span className="flex items-center gap-2">
          <Badge tone={e.attendance === "absent" ? "bad" : "warn"}>
            {e.attendance === "absent" ? t("shared:x.absent") : t("shared:x.late")}
          </Badge>
          {e.status === "pending" && <Badge tone="neutral">{t("shared:x.waiting")}</Badge>}
          {e.status === "accepted" && <Badge tone="good">{t("shared:x.accepted")}</Badge>}
          {e.status === "declined" && <Badge tone="bad">{t("shared:x.not_accepted")}</Badge>}
        </span>
      </div>
      <p className="mt-1 text-sm text-muted">
        {t("shared:x.day_sent_by_submittedby_tolowercase", { day: fmtDay(e.date), submittedBy: e.submittedBy, ago: timeAgo(e.submittedAt) })}
      </p>
      <p className="mt-3 whitespace-pre-line break-words rounded-lg bg-brand-50 p-3 text-sm">
        {e.reason}
      </p>
      {e.status === "pending" ? (
        <div className="mt-4 space-y-3 lg:max-w-xl">
          <TextArea
            label={t("shared:x.reply_to_the_parent_optional")}
            rows={2}
            maxLength={300}
            value={note}
            onChange={(ev) => setNote(ev.target.value)}
            hint={t("shared:x.the_parent_sees_this_with_your_decision_a_short")}
          />
          {act.error && <Alert tone="error">{act.error}</Alert>}
          <div className="flex flex-wrap gap-3">
            <div className="w-40">
              <Button onClick={() => review("accepted")} loading={act.busy}>
                {t("shared:x.accept")}
              </Button>
            </div>
            <button
              type="button"
              disabled={act.busy}
              onClick={() => review("declined")}
              className="rounded-lg border border-red-300 px-4 py-2.5 font-medium text-red-800 hover:bg-red-50 disabled:opacity-50"
            >
              {t("shared:x.do_not_accept")}
            </button>
          </div>
        </div>
      ) : e.reviewNote ? (
        <p className="mt-3 text-sm text-muted">{t("shared:x.your_reply_reviewnote", { reviewNote: e.reviewNote })}</p>
      ) : null}
    </li>
  );
}

// The form teacher sees explanations for their own classes; the administrator sees every class. The API enforces this.
export default function ExplanationQueue() {
  const { t } = useTranslation();
  const [filter, setFilter] = useState("pending");
  const list = useFetch<ExplanationRow[]>(
    `/attendance/explanations${filter ? `?status=${filter}` : ""}`,
  );
  return (
    <>
      <div
        className="mb-5 flex flex-wrap gap-2"
        role="group"
        aria-label={t("shared:x.show_explanations")}
      >
        {FILTERS.map(([k, l]) => (
          <button
            key={k}
            type="button"
            aria-pressed={filter === k}
            onClick={() => setFilter(k)}
            className={`rounded-full border px-3.5 py-1.5 text-sm font-medium ${filter === k ? "border-brand-500 bg-brand-500 text-white" : "border-line hover:bg-brand-50"}`}
          >
            {tl(l)}
          </button>
        ))}
      </div>
      <DataState loading={list.loading && !list.data} error={list.error}>
        {list.data?.length ? (
          <ul className="space-y-4">
            {list.data.map((e) => (
              <Item key={e.id} e={e} onDone={list.reload} />
            ))}
          </ul>
        ) : (
          <Card>
            <Empty>
              {filter === "pending"
                ? t("shared:x.nothing_is_waiting_for_a_reply")
                : t("shared:x.no_explanations_to_show")}
            </Empty>
          </Card>
        )}
        {list.data && list.data.length >= 200 && (
          <p className="mt-3 text-sm text-muted">
            {t("shared:x.showing_the_200_most_recent")}
          </p>
        )}
      </DataState>
    </>
  );
}
