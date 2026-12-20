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
import { api } from "../../lib/api";
import { fmtDateTime, naira } from "../../lib/format";
import type { OnlinePayment, Paged } from "../../lib/types";
import { useAction, useFetch } from "../../lib/useFetch";
import { useTranslation } from "react-i18next";
import i18n from "../../i18n";

const TONE = {
  success: "good",
  pending: "warn",
  failed: "bad",
  abandoned: "neutral",
} as const;
const LABEL = {
  get success() { return i18n.t("admin:x.paid"); },
  get pending() { return i18n.t("admin:x.waiting"); },
  get failed() { return i18n.t("admin:x.failed"); },
  get abandoned() { return i18n.t("admin:x.not_completed"); },
} as const;
const OUTCOME: Record<string, string> = {
  get applied() { return i18n.t("admin:x.the_payment_is_now_counted_on_the_invoice"); },
  get already_applied() { return i18n.t("admin:x.this_payment_was_already_counted"); },
  get pending() { return i18n.t("admin:x.paystack_says_it_is_still_in_progress"); },
  get failed() { return i18n.t("admin:x.paystack_says_the_payment_failed_nothing_was"); },
  get abandoned() { return i18n.t("admin:x.paystack_says_the_payment_was_not_completed"); },
  get mismatch() { return i18n.t("admin:x.the_amount_did_not_match_what_was_expected"); },
  get invoice_cancelled() { return i18n.t("admin:x.the_invoice_was_cancelled_nothing_was_counted"); },
};

export default function OnlinePayments() {
  const { t } = useTranslation("admin");
  const [status, setStatus] = useState("");
  const [review, setReview] = useState(false);
  const list = useFetch<Paged<OnlinePayment>>(
    `/fees/online-payments?pageSize=100${status ? `&status=${status}` : ""}${review ? "&needsReview=true" : ""}`,
  );
  const act = useAction();
  const [note, setNote] = useState("");
  const webhook = `${(import.meta.env.VITE_API_URL ?? window.location.origin).replace(/\/+$/, "")}/api/webhooks/paystack`;

  async function recheck(t: OnlinePayment) {
    setNote("");
    let outcome = "";
    if (
      await act.run(async () => {
        outcome = (
          await api<{ outcome: string }>(
            `/fees/online-payments/${t.id}/recheck`,
            { method: "POST", body: {} },
          )
        ).outcome;
      })
    ) {
      setNote(`${t.reference}: ${OUTCOME[outcome] ?? outcome}`);
      list.reload();
    }
  }

  return (
    <>
      <PageHeader
        title={t("portal.onlinePayments")}
        intro={t("portal.onlinePaymentsIntro")}
      />
      {act.error && (
        <div className="mb-4">
          <Alert tone="error">{act.error}</Alert>
        </div>
      )}
      {note && (
        <div className="mb-4">
          <Alert tone="success">{note}</Alert>
        </div>
      )}
      <Card title={t("portal.payments")}>
        <div className="mb-4 flex flex-wrap items-end gap-4">
          <div className="w-52">
            <Select
              label={t("Status")}
              value={status}
              onChange={(e) => setStatus(e.target.value)}
            >
              <option value="">{t("Any status")}</option>
              <option value="success">{t("Paid")}</option>
              <option value="pending">{t("Waiting")}</option>
              <option value="failed">{t("Failed")}</option>
              <option value="abandoned">{t("Not completed")}</option>
            </Select>
          </div>
          <label className="flex items-center gap-2 pb-3 text-sm">
            <input
              type="checkbox"
              className="h-4 w-4 accent-brand-500"
              checked={review}
              onChange={(e) => setReview(e.target.checked)}
            />
            {t("Needs attention only")}
          </label>
        </div>
        <DataState loading={list.loading && !list.data} error={list.error}>
          {list.data?.items.length ? (
            <Table>
              <thead>
                <tr>
                  <Th>{t("Started")}</Th>
                  <Th>{t("Student and payer")}</Th>
                  <Th>{t("Amount")}</Th>
                  <Th>{t("Status")}</Th>
                  <Th />
                </tr>
              </thead>
              <tbody>
                {list.data.items.map((payment) => (
                  <tr key={payment.id}>
                    <Td>
                      {fmtDateTime(payment.createdAt)}
                      <div className="break-all text-xs text-muted">
                        {payment.reference}
                      </div>
                    </Td>
                    <Td>
                      <Link
                        className="font-medium text-brand-700 underline"
                        to={`/admin/invoices/${payment.invoiceId}`}
                      >
                        {payment.studentName}
                      </Link>
                      <div className="text-muted">
                        {t("admin:x.paid_by_payername_invoicenumber", { payerName: payment.payerName, invoiceNumber: payment.invoiceNumber })}
                      </div>
                    </Td>
                    <Td>
                      {naira(payment.amountKobo)}
                      {payment.receiptNumber && (
                        <div className="text-muted">
                          {payment.receiptNumber}
                        </div>
                      )}
                    </Td>
                    <Td>
                      <Badge tone={TONE[payment.status]}>
                        {LABEL[payment.status]}
                      </Badge>
                      {payment.reviewNote && (
                        <div className="mt-1 max-w-xs text-sm text-red-800">
                          {payment.reviewNote}
                        </div>
                      )}
                    </Td>
                    <Td className="text-right">
                      {!payment.receiptNumber &&
                        payment.status !== "success" && (
                          <SmallButton
                            onClick={() => recheck(payment)}
                            disabled={act.busy}
                          >
                            {t("portal.checkPaystack")}
                          </SmallButton>
                        )}
                    </Td>
                  </tr>
                ))}
              </tbody>
            </Table>
          ) : (
            <Empty>
              {review
                ? t("Nothing needs your attention.")
                : t("No online payments yet.")}
            </Empty>
          )}
        </DataState>
      </Card>
      <div className="mt-6">
        <Card title={t("Setting up Paystack")}>
          <ol className="list-decimal space-y-2 pl-5 text-sm">
            <li>
              {t(
                "In the Paystack dashboard open Settings, then API Keys & Webhooks, and copy the test secret key into the server setting PAYSTACK_SECRET_KEY. Never put it in the website code.",
              )}
            </li>
            <li>
              {t("In the same place, set the webhook URL to")}{" "}
              <code className="break-all">{webhook}</code>
            </li>
            <li>
              {t(
                "Make a test payment with one of Paystack's test cards. When you are ready for real money, replace the key with the live secret key and set the webhook on the live dashboard too.",
              )}
            </li>
          </ol>
          <p className="mt-3 text-sm text-muted">
            {t(
              'The webhook lets Paystack tell the school about a payment even if the parent closes the page. Without it, payments are still counted when the parent returns, or when you press "Check with Paystack".',
            )}
          </p>
        </Card>
      </div>
    </>
  );
}
