import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Alert, Button, Card, DataState, Empty, Field, PageHeader, SmallButton, Table, Td, Th } from '../../components/ui';
import { InvoiceStatus, METHOD_LABEL } from '../../components/FeeBits';
import InstalmentPlan from '../../components/InstalmentPlan';
import DownloadPdfButton from '../../components/DownloadPdfButton';
import { api } from '../../lib/api';
import { fmtDate, fmtDateTime, nairaInput, naira, toKobo } from '../../lib/format';
import type { ParentInvoiceDetail } from '../../lib/types';
import { useAction, useFetch } from '../../lib/useFetch';
import { useTranslation } from "react-i18next";
import i18n from "../../i18n";

type Verdict = { tone: 'success' | 'error'; text: string };
const MESSAGES: Record<string, Verdict> = {
  applied: { tone: 'success', get text() { return i18n.t("parent:x.payment_received_thank_you_your_receipt_is"); } },
  already_applied: { tone: 'success', get text() { return i18n.t("parent:x.this_payment_has_already_been_received_thank_you"); } },
  pending: { tone: 'error', get text() { return i18n.t("parent:x.paystack_is_still_confirming_this_payment"); } },
  failed: { tone: 'error', get text() { return i18n.t("parent:x.the_payment_did_not_go_through_so_nothing_was"); } },
  abandoned: { tone: 'error', get text() { return i18n.t("parent:x.the_payment_was_not_completed_so_nothing_was"); } },
  mismatch: { tone: 'error', get text() { return i18n.t("parent:x.we_could_not_match_this_payment_to_the_invoice"); } },
  invoice_cancelled: { tone: 'error', get text() { return i18n.t("parent:x.this_invoice_was_cancelled_so_the_payment_was"); } },
};

export default function ParentFeeDetail() {
  const { t } = useTranslation();
  const { id = '' } = useParams();
  const [params] = useSearchParams(); const navigate = useNavigate();
  const inv = useFetch<ParentInvoiceDetail>(`/parents/me/invoices/${id}`);
  const d = inv.data;
  const [amount, setAmount] = useState(''); const [verdict, setVerdict] = useState<Verdict | null>(null);
  const start = useAction(); const check = useAction();

  // Paystack sends the parent back here with ?reference=... . That alone proves nothing, so ask the server to confirm it.
  const returned = params.get('reference') ?? params.get('trxref');
  const handled = useRef('');
  async function confirm(reference: string) {
    setVerdict(null);
    let outcome = '';
    if (await check.run(async () => { outcome = (await api<{ outcome: string }>('/parents/me/payments/verify', { body: { reference } })).outcome; })) { setVerdict(MESSAGES[outcome] ?? MESSAGES.pending); inv.reload(); }
  }
  useEffect(() => {
    if (returned && handled.current !== returned) { handled.current = returned; confirm(returned).finally(() => navigate(`/parent/fees/${id}`, { replace: true })); }
  }, [returned]); // eslint-disable-line react-hooks/exhaustive-deps

  async function pay(e: FormEvent) {
    e.preventDefault();
    const kobo = amount.trim() ? toKobo(amount) : d!.balanceKobo;
    if (kobo === null || kobo <= 0) return;
    let url = '';
    if (await start.run(async () => { url = (await api<{ authorizationUrl: string }>(`/parents/me/invoices/${id}/pay`, { body: { amountKobo: kobo } })).authorizationUrl; })) {
      if (url.startsWith('https://')) window.location.assign(url);
    }
  }
  const amountBad = amount.trim() !== '' && toKobo(amount) === null;

  return (
    <>
      <p className="mb-3 text-sm"><Link className="font-medium text-brand-700 underline" to="/parent/fees">{t("parent:x.all_fees")}</Link></p>
      <DataState loading={inv.loading && !d} error={inv.error}>
        {d && (
          <>
            <PageHeader title={`${d.studentName}: ${d.sessionName} ${d.termName}`} intro={`${d.className} · ${d.number}${d.dueDate ? ` · pay by ${fmtDate(d.dueDate)}` : ''}`} />
            {verdict && <div className="mb-4"><Alert tone={verdict.tone}>{verdict.text}</Alert></div>}
            {check.error && <div className="mb-4"><Alert tone="error">{check.error}</Alert></div>}
            <div className="mb-6 flex flex-wrap items-center gap-3"><InvoiceStatus i={d} /><span className="text-lg font-semibold">{d.balanceKobo > 0 ? t("parent:x.naira_to_pay", { naira: naira(d.balanceKobo) }) : t("parent:x.nothing_to_pay")}</span><DownloadPdfButton path={`/pdf/invoices/${id}`} filename={`statement-${d.number}.pdf`} label={t("parent:x.download_statement_pdf")} /></div>

            {d.balanceKobo > 0 && (
              <div className="mb-6">
                <Card title={t("parent:x.pay_now")}>
                  {d.onlinePaymentAvailable ? (
                    <form onSubmit={pay} className="grid gap-4 lg:max-w-xl" noValidate>
                      <Field label={t("parent:x.amount_to_pay")} inputMode="decimal" placeholder={nairaInput(d.balanceKobo)} value={amount} error={amountBad ? t("parent:x.enter_an_amount_like_50000_or_50000_50") : start.fields.amountKobo}
                        hint={t("parent:x.leave_empty_to_pay_the_full_naira_you_can_also", { naira: naira(d.balanceKobo) })} onChange={(e) => setAmount(e.target.value)} />
                      {start.error && !start.fields.amountKobo && <Alert tone="error">{start.error}</Alert>}
                      <div className="max-w-xs"><Button type="submit" loading={start.busy} disabled={amountBad}>{t("parent:x.pay_with_paystack")}</Button></div>
                      <p className="text-sm text-muted">{t("parent:x.you_will_be_taken_to_paystack_s_secure_page_to")}</p>
                    </form>
                  ) : <p>{t("parent:x.online_payment_is_not_available_yet_to_pay_now")}</p>}
                  {d.pendingPayments.length > 0 && (
                    <div className="mt-5 border-t border-line pt-4">
                      <p className="mb-2 font-medium">{t("parent:x.payments_waiting_for_confirmation")}</p>
                      <ul className="space-y-2">{d.pendingPayments.map((p) => (
                        <li key={p.reference} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-line px-3 py-2 text-sm">
                          <span>{t("parent:x.naira_started_datetime", { naira: naira(p.amountKobo), dateTime: fmtDateTime(p.startedAt) })}</span>
                          <SmallButton onClick={() => confirm(p.reference)} disabled={check.busy}>{t("parent:x.check_payment_status")}</SmallButton>
                        </li>))}</ul>
                      <p className="mt-2 text-sm text-muted">{t("parent:x.if_you_finished_paying_and_it_has_not_appeared")}</p>
                    </div>
                  )}
                </Card>
              </div>
            )}

            <div className="grid gap-6 xl:grid-cols-2">
              <Card title={t("parent:x.what_the_fees_cover")}>
                <Table><thead><tr><Th>{t("parent:x.item")}</Th><Th>{t("parent:x.amount")}</Th></tr></thead>
                  <tbody>{d.lines.map((l) => <tr key={l.id}><Td>{l.description}{l.reason && <div className="text-muted">{l.reason}</div>}</Td><Td>{l.amountKobo < 0 ? '-' : ''}{naira(Math.abs(l.amountKobo))}</Td></tr>)}
                    <tr><Td className="font-semibold">{t("parent:x.total")}</Td><Td className="font-semibold">{naira(d.totalKobo)}</Td></tr></tbody></Table>
              </Card>
              <Card title={t("parent:x.payments_received")}>
                {d.payments.length ? (
                  <Table><thead><tr><Th>{t("parent:x.payment")}</Th><Th>{t("parent:x.amount")}</Th></tr></thead>
                    <tbody>{d.payments.map((p) => (
                      <tr key={p.id} className={p.reversed ? 'text-muted line-through' : ''}>
                        <Td>{fmtDateTime(p.paidAt)}<div className="text-muted">{METHOD_LABEL[p.method]} · {p.receiptNumber}</div>
                          <div className="no-underline">{p.reversed ? <span>{t("parent:x.reversed")}</span> : <><Link className="font-medium text-brand-700 underline" to={`/parent/receipts/${p.id}`}>{t("parent:x.view_receipt")}</Link> <DownloadPdfButton path={`/pdf/receipts/${p.id}`} filename={`receipt-${p.receiptNumber}.pdf`} label={t("parent:x.pdf")} /></>}</div></Td>
                        <Td>{naira(p.amountKobo)}</Td>
                      </tr>))}</tbody></Table>
                ) : <Empty>{t("parent:x.no_payments_received_yet")}</Empty>}
              </Card>
            </div>

            <div className="mt-6">
              <InstalmentPlan invoiceId={id} role="parent" />
            </div>
          </>
        )}
      </DataState>
    </>
  );
}
