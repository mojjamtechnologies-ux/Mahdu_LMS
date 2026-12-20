import { useEffect, useState } from "react";
import { Alert, Badge, Button, Card, Field, Select, SmallButton } from "./ui";
import { api } from "../lib/api";
import { fmtDate, naira, nairaInput, toKobo } from "../lib/format";
import { useAction, useFetch } from "../lib/useFetch";
import { useTranslation } from "react-i18next";
import i18n from "../i18n";

interface Item {
  position: number;
  dueDate: string;
  amountKobo: number;
  paidKobo: number;
  remainingKobo: number;
  status: "paid" | "partial" | "overdue" | "upcoming";
}
interface Plan {
  invoiceId: string;
  number: string;
  invoiceOpen: boolean;
  totalKobo: number;
  paidKobo: number;
  outstandingKobo: number;
  hasPlan: boolean;
  outOfDate: boolean;
  planTotalKobo: number;
  instalments: Item[];
  next: { dueDate: string; remainingKobo: number; status: string } | null;
}
interface Draft {
  dueDate: string;
  naira: string;
}
interface Suggestion {
  instalments: { dueDate: string; amountKobo: number }[];
}
const tone = (s: Item["status"]) =>
  s === "paid"
    ? "good"
    : s === "overdue" || s === "partial"
      ? "warn"
      : undefined;
const label: Record<Item["status"], string> = {
  get paid() { return i18n.t("shared:x.paid"); },
  get partial() { return i18n.t("shared:x.part_paid"); },
  get overdue() { return i18n.t("shared:x.overdue"); },
  get upcoming() { return i18n.t("shared:x.upcoming"); },
};
const kobo = (v: string) => toKobo(v) ?? 0; // your toKobo returns null for text that is not an amount

// Drop this into an invoice page: <InstalmentPlan invoiceId={id} role="admin" /> or role="parent" (read-only).
export default function InstalmentPlan({
  invoiceId,
  role,
}: {
  invoiceId: string;
  role: "admin" | "parent";
}) {
  const { t } = useTranslation();
  const base = `/instalments/${role}/invoice/${invoiceId}`;
  const d = useFetch<Plan>(base);
  const act = useAction();
  const [editing, setEditing] = useState(false);
  const [rows, setRows] = useState<Draft[]>([]);
  const [count, setCount] = useState("3");
  const [first, setFirst] = useState("");
  const [gap, setGap] = useState("30");
  useEffect(() => {
    setEditing(false);
  }, [invoiceId]);

  if (d.loading || !d.data) return null;
  if (!d.data.hasPlan && role === "parent") return null; // no plan: nothing to show
  const p = d.data;
  const sum = rows.reduce((n, r) => n + kobo(r.naira), 0);

  const suggest = async () => {
    let got: Suggestion | undefined;
    const ok = await act.run(async () => {
      got = await api<Suggestion>(
        `${base}/suggest?count=${count}&firstDue=${first}&gapDays=${gap}`,
      );
    });
    if (ok && got) {
      const suggestion: Suggestion = got;
      setRows(
        suggestion.instalments.map((i) => ({
          dueDate: i.dueDate,
          naira: nairaInput(i.amountKobo),
        })),
      );
    }
  };
  const save = async () => {
    if (
      await act.run(() =>
        api(base, {
          method: "PUT",
          body: {
            instalments: rows.map((r) => ({
              dueDate: r.dueDate,
              amountKobo: kobo(r.naira),
            })),
          },
        }),
      )
    ) {
      setEditing(false);
      d.reload();
    }
  };
  const clear = async () => {
    if (
      window.confirm(
        t("shared:x.remove_the_instalment_plan_payments_already"),
      ) &&
      (await act.run(() => api(base, { method: "DELETE" })))
    )
      d.reload();
  };
  const startEdit = () => {
    setRows(
      p.instalments.map((i) => ({
        dueDate: i.dueDate,
        naira: nairaInput(i.amountKobo),
      })),
    );
    setEditing(true);
  };

  return (
    <Card title={t("shared:x.instalment_plan")}>
      {act.error && (
        <div className="mb-3">
          <Alert tone="error">{act.error}</Alert>
        </div>
      )}
      {p.hasPlan && !editing && (
        <>
          {p.outOfDate && (
            <div className="mb-3">
              <Alert tone="error">
                {t("shared:x.the_invoice_total_changed_after_this_plan_was", { naira: naira(p.planTotalKobo), naira2: naira(p.totalKobo) })}{" "}
                {role === "admin"
                  ? t("shared:x.please_rebuild_the_plan")
                  : t("shared:x.the_school_will_update_it")}
              </Alert>
            </div>
          )}
          <table className="w-full text-sm">
            <caption className="sr-only">
              {t("shared:x.instalments_for_invoice_number", { number: p.number })}
            </caption>
            <thead>
              <tr>
                <th scope="col" className="py-1 text-left">
                  #
                </th>
                <th scope="col" className="text-left">
                  {t("shared:x.due")}
                </th>
                <th scope="col" className="text-right">
                  {t("shared:x.amount")}
                </th>
                <th scope="col" className="text-right">
                  {t("shared:x.still_to_pay")}
                </th>
                <th scope="col" className="text-right">
                  {t("shared:x.status")}
                </th>
              </tr>
            </thead>
            <tbody>
              {p.instalments.map((i) => (
                <tr key={i.position} className="border-t border-line">
                  <td className="py-1">{i.position}</td>
                  <td>{fmtDate(i.dueDate)}</td>
                  <td className="text-right">{naira(i.amountKobo)}</td>
                  <td className="text-right">{naira(i.remainingKobo)}</td>
                  <td className="text-right">
                    <Badge tone={tone(i.status)}>{label[i.status]}</Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-2 text-xs text-muted">
            {t("shared:x.payments_are_matched_to_the_earliest_instalment")}
          </p>
          {role === "admin" && p.invoiceOpen && (
            <div className="mt-3 flex gap-2">
              <SmallButton onClick={startEdit}>{t("shared:x.change_plan")}</SmallButton>
              <SmallButton onClick={clear}>{t("shared:x.remove_plan")}</SmallButton>
            </div>
          )}
        </>
      )}
      {!p.hasPlan &&
        !editing &&
        role === "admin" &&
        (p.invoiceOpen ? (
          <Button
            onClick={() => {
              setRows([]);
              setEditing(true);
            }}
          >
            {t("shared:x.set_up_an_instalment_plan")}
          </Button>
        ) : (
          <p className="text-sm text-muted">{t("shared:x.this_invoice_is_cancelled")}</p>
        ))}
      {editing && role === "admin" && (
        <div className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-4">
            <Select
              label={t("shared:x.instalments")}
              value={count}
              onChange={(e) => setCount(e.target.value)}
            >
              {[2, 3, 4, 5, 6].map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </Select>
            <Field
              label={t("shared:x.first_due_date")}
              type="date"
              value={first}
              onChange={(e) => setFirst(e.target.value)}
            />
            <Field
              label={t("shared:x.days_between")}
              type="number"
              min={7}
              max={120}
              value={gap}
              onChange={(e) => setGap(e.target.value)}
            />
            <div className="flex items-end">
              <Button onClick={suggest} disabled={!first} loading={act.busy}>
                {t("shared:x.split_equally")}
              </Button>
            </div>
          </div>
          {rows.length > 0 && (
            <>
              {rows.map((r, k) => (
                <div key={k} className="grid items-end gap-3 sm:grid-cols-2">
                  <Field
                    label={t("shared:x.instalment_n_due_date", { n: k + 1 })}
                    type="date"
                    value={r.dueDate}
                    onChange={(e) =>
                      setRows(
                        rows.map((x, j) =>
                          j === k ? { ...x, dueDate: e.target.value } : x,
                        ),
                      )
                    }
                  />
                  <Field
                    label={t("shared:x.amount_naira")}
                    inputMode="decimal"
                    value={r.naira}
                    onChange={(e) =>
                      setRows(
                        rows.map((x, j) =>
                          j === k ? { ...x, naira: e.target.value } : x,
                        ),
                      )
                    }
                  />
                </div>
              ))}
              <p
                className={`text-sm ${sum === p.totalKobo ? "text-green-800" : "text-red-700"}`}
              >
                {t("shared:x.total_naira_of_invoice_naira2", { naira: naira(sum), naira2: naira(p.totalKobo) })}
                {sum === p.totalKobo
                  ? " ✓"
                  : `: ${sum > p.totalKobo ? t("shared:x.over_by_amount", { amount: naira(sum - p.totalKobo) }) : t("shared:x.short_by_amount", { amount: naira(p.totalKobo - sum) })}`}
              </p>
              <div className="flex gap-2">
                <Button
                  onClick={save}
                  loading={act.busy}
                  disabled={sum !== p.totalKobo}
                >
                  {t("shared:x.save_plan")}
                </Button>
                <Button onClick={() => setEditing(false)}>{t("shared:x.cancel")}</Button>
              </div>
            </>
          )}
          {rows.length === 0 && (
            <Button onClick={() => setEditing(false)}>{t("shared:x.cancel")}</Button>
          )}
        </div>
      )}
    </Card>
  );
}
