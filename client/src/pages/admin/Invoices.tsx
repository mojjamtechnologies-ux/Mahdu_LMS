import { useState } from "react";
import { Link } from "react-router-dom";
import {
  Alert,
  Card,
  DataState,
  Empty,
  Field,
  PageHeader,
  Select,
  SmallButton,
  Table,
  Td,
  Th,
} from "../../components/ui";
import { InvoiceStatus } from "../../components/FeeBits";
import { api, downloadFromApi } from "../../lib/api";
import { fmtDate, naira } from "../../lib/format";
import type {
  FeeReport,
  InvoiceRow,
  Paged,
  SchoolClass,
  Session,
  Term,
} from "../../lib/types";
import { useAction, useFetch } from "../../lib/useFetch";
import { useTranslation } from "react-i18next";

export interface ReminderResult {
  invoices: number;
  noLinkedGuardian: number;
  inAppSent: number;
  alreadySentToday: number;
  emailsAccepted: number;
  emailsNotSent: number;
  emailsFailed: number;
}

// Says exactly what happened. "Accepted" means the email service took the message, not that it reached an inbox.
export function ReminderSummary({ r }: { r: ReminderResult }) {
  const { t } = useTranslation();
  return (
    <Alert tone={r.emailsFailed ? "error" : "success"}>
      {t("admin:x.checked_invoices_with_balance", { count: r.invoices, inAppSent: r.inAppSent })}
      {r.alreadySentToday > 0 &&
        t("admin:x.already_reminded_today_alreadysenttoday", { alreadySentToday: r.alreadySentToday })}
      {r.noLinkedGuardian > 0 &&
        t("admin:x.no_guardian_linked_nobody_to_remind", { noLinkedGuardian: r.noLinkedGuardian })}{" "}{t("admin:x.emails_emailsaccepted_accepted_by_the_email", { emailsAccepted: r.emailsAccepted, emailsNotSent: r.emailsNotSent, emailsFailed: r.emailsFailed })}
    </Alert>
  );
}

export default function Invoices() {
  const { t } = useTranslation("admin");
  const sessions = useFetch<Session[]>("/academic/sessions");
  const termsQ = useFetch<Term[]>("/academic/terms");
  const classes = useFetch<SchoolClass[]>("/academic/classes");
  const terms = [...(termsQ.data ?? [])].sort((a, b) =>
    b.startDate > a.startDate ? 1 : -1,
  );
  const label = (t: Term) =>
    `${sessions.data?.find((s) => s.id === t.sessionId)?.name ?? ""} · ${t.name}`;
  const [termId, setTermId] = useState("");
  const tid = termId || (terms.find((t) => t.isCurrent) ?? terms[0])?.id || "";
  const [classId, setClassId] = useState("");
  const [status, setStatus] = useState("");
  const [q, setQ] = useState("");

  const report = useFetch<FeeReport>(tid ? `/fees/report?termId=${tid}` : null);
  const qs = new URLSearchParams({
    termId: tid,
    pageSize: "100",
    ...(classId && { classId }),
    ...(status && { status }),
    ...(q.trim() && { q: q.trim() }),
  });
  const list = useFetch<Paged<InvoiceRow>>(tid ? `/fees/invoices?${qs}` : null);
  const act = useAction();
  const [result, setResult] = useState<ReminderResult | null>(null);

  async function remind() {
    const who = classId
      ? t("admin:x.students_in_name", { name: classes.data?.find((c) => c.id === classId)?.name })
      : t("admin:x.all_students");
    if (
      !window.confirm(
        t("admin:x.send_a_fees_reminder_to_the_guardians_of_who", { who }),
      )
    )
      return;
    setResult(null);
    let r: ReminderResult | undefined;
    if (
      await act.run(async () => {
        r = await api<ReminderResult>("/fees/reminders", {
          body: { termId: tid, ...(classId ? { classId } : {}) },
        });
      })
    )
      setResult(r!);
  }

  const dl = useAction();
  const exportQs = new URLSearchParams({
    termId: tid,
    ...(classId && { classId }),
    ...(status && { status }),
  });
  const R = report.data;
  return (
    <>
      <PageHeader
        title={t("screens.invoiceTitle")}
        intro={t("screens.invoiceIntro")}
      />
      {!termsQ.loading && !terms.length ? (
        <Card>
          <Empty>{t("admin:x.set_up_a_session_and_term_first")}</Empty>
        </Card>
      ) : (
        <>
          <div className="mb-6 flex flex-wrap items-end gap-4">
            <div className="w-full max-w-sm">
              <Select
                label={t("admin:x.semester")}
                value={tid}
                onChange={(e) => setTermId(e.target.value)}
              >
                {terms.map((t) => (
                  <option key={t.id} value={t.id}>
                    {label(t)}
                  </option>
                ))}
              </Select>
            </div>
            <div className="flex flex-wrap gap-2">
              <SmallButton
                disabled={!tid || dl.busy}
                onClick={() =>
                  dl.run(() =>
                    downloadFromApi(
                      `/fees/export/summary.csv?termId=${tid}`,
                      "fees-summary.csv",
                    ),
                  )
                }
              >
                {t("admin:x.download_summary_csv")}
              </SmallButton>
              <SmallButton
                disabled={!tid || dl.busy}
                onClick={() =>
                  dl.run(() =>
                    downloadFromApi(
                      `/fees/export/invoices.csv?${exportQs}`,
                      "invoices.csv",
                    ),
                  )
                }
              >
                {t("admin:x.download_invoices_csv")}
              </SmallButton>
              <SmallButton
                disabled={!tid || dl.busy}
                onClick={() =>
                  dl.run(() =>
                    downloadFromApi(
                      `/fees/export/payments.csv?termId=${tid}`,
                      "payments.csv",
                    ),
                  )
                }
              >
                {t("admin:x.download_payments_csv")}
              </SmallButton>
            </div>
          </div>
          {dl.error && (
            <div className="mb-4">
              <Alert tone="error">{dl.error}</Alert>
            </div>
          )}
          <DataState loading={report.loading && !R} error={report.error}>
            {R && (
              <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <Card title={t("admin:x.billed")}>
                  <p className="text-2xl font-semibold">
                    {naira(R.billedKobo)}
                  </p>
                  <p className="text-sm text-muted">
                    {t("admin:x.invoices_count", { count: R.invoices })}
                  </p>
                </Card>
                <Card title={t("admin:x.collected")}>
                  <p className="text-2xl font-semibold">
                    {naira(R.collectedKobo)}
                  </p>
                </Card>
                <Card title={t("admin:x.outstanding")}>
                  <p className="text-2xl font-semibold">
                    {naira(R.outstandingKobo)}
                  </p>
                  <p className="text-sm text-muted">
                    {t("admin:x.students_owing_count", { count: R.studentsOwing })}
                  </p>
                </Card>
                <Card title={t("admin:x.overdue")}>
                  <p className="text-2xl font-semibold">{R.studentsOverdue}</p>
                  <p className="text-sm text-muted">
                    {t("admin:x.past_their_payment_deadline")}
                  </p>
                </Card>
              </div>
            )}
            {R && R.byClass.length > 0 && (
              <div className="mb-6">
                <Card title={t("admin:x.by_class")}>
                  <Table>
                    <thead>
                      <tr>
                        <Th>{t("admin:x.class")}</Th>
                        <Th>{t("admin:x.billed")}</Th>
                        <Th>{t("admin:x.collected")}</Th>
                        <Th>{t("admin:x.outstanding")}</Th>
                        <Th>{t("admin:x.owing_2")}</Th>
                      </tr>
                    </thead>
                    <tbody>
                      {R.byClass.map((c) => (
                        <tr key={c.classId}>
                          <Td>{c.className}</Td>
                          <Td>{naira(c.billedKobo)}</Td>
                          <Td>{naira(c.collectedKobo)}</Td>
                          <Td>{naira(c.outstandingKobo)}</Td>
                          <Td>{c.studentsOwing}</Td>
                        </tr>
                      ))}
                    </tbody>
                  </Table>
                </Card>
              </div>
            )}
          </DataState>

          {act.error && (
            <div className="mb-4">
              <Alert tone="error">{act.error}</Alert>
            </div>
          )}
          {result && (
            <div className="mb-4">
              <ReminderSummary r={result} />
            </div>
          )}
          <Card
            title={t("admin:x.invoices")}
            action={
              <SmallButton
                onClick={remind}
                disabled={act.busy || !R?.studentsOwing}
              >
                {t("admin:x.remind_parents_who_owe")}{classId ? t("admin:x.in_this_class") : ""}
              </SmallButton>
            }
          >
            <div className="mb-4 grid gap-3 sm:grid-cols-3">
              <Field
                label={t("admin:x.search")}
                placeholder={t("admin:x.name_admission_no_or_invoice_no")}
                value={q}
                onChange={(e) => setQ(e.target.value)}
              />
              <Select
                label={t("admin:x.class")}
                value={classId}
                onChange={(e) => setClassId(e.target.value)}
              >
                <option value="">{t("admin:x.all_classes")}</option>
                {classes.data?.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </Select>
              <Select
                label={t("admin:x.status")}
                value={status}
                onChange={(e) => setStatus(e.target.value)}
              >
                <option value="">{t("admin:x.any_status")}</option>
                <option value="unpaid">{t("admin:x.unpaid")}</option>
                <option value="part_paid">{t("admin:x.part_paid")}</option>
                <option value="paid">{t("admin:x.paid")}</option>
                <option value="overdue">{t("admin:x.overdue")}</option>
                <option value="cancelled">{t("admin:x.cancelled")}</option>
              </Select>
            </div>
            <DataState loading={list.loading && !list.data} error={list.error}>
              {list.data?.items.length ? (
                <Table>
                  <thead>
                    <tr>
                      <Th>{t("admin:x.student")}</Th>
                      <Th>{t("admin:x.invoice")}</Th>
                      <Th>{t("admin:x.total")}</Th>
                      <Th>{t("admin:x.paid")}</Th>
                      <Th>{t("admin:x.balance")}</Th>
                      <Th>{t("admin:x.status")}</Th>
                      <Th />
                    </tr>
                  </thead>
                  <tbody>
                    {list.data.items.map((i) => (
                      <tr key={i.id}>
                        <Td>
                          <div className="font-medium">{i.studentName}</div>
                          <div className="text-muted">
                            {i.className} · {i.admissionNumber}
                          </div>
                        </Td>
                        <Td>
                          {i.number}
                          {i.dueDate && (
                            <div className="text-muted">
                              {t("admin:x.due_date", { date: fmtDate(i.dueDate) })}
                            </div>
                          )}
                        </Td>
                        <Td>{naira(i.totalKobo)}</Td>
                        <Td>{naira(i.paidKobo)}</Td>
                        <Td className="font-medium">{naira(i.balanceKobo)}</Td>
                        <Td>
                          <InvoiceStatus i={i} />
                        </Td>
                        <Td className="text-right">
                          <Link
                            className="font-medium text-brand-700 underline"
                            to={`/admin/invoices/${i.id}`}
                          >
                            {t("admin:x.open")}
                          </Link>
                        </Td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              ) : (
                <Empty>{t("admin:x.no_invoices_match_create_them_under_fee_setup")}</Empty>
              )}
              {list.data && list.data.total > list.data.items.length && (
                <p className="mt-3 text-sm text-muted">
                  {t("admin:x.showing_length_of_total_narrow_the_search_to", { length: list.data.items.length, total: list.data.total })}
                </p>
              )}
            </DataState>
          </Card>
        </>
      )}
    </>
  );
}
