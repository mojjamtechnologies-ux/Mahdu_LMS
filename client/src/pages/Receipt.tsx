import { Link, useParams } from "react-router-dom";
import { Alert, Button, Card, DataState } from "../components/ui";
import DownloadPdfButton from "../components/DownloadPdfButton";
import { METHOD_LABEL } from "../components/FeeBits";
import { fmtDateTime, naira } from "../lib/format";
import type { Receipt } from "../lib/types";
import { useFetch } from "../lib/useFetch";
import { useTranslation } from "react-i18next";
import { schoolNameOf, schoolAddressOf } from "../i18n";

export default function ReceiptPage({ backTo }: { backTo: string }) {
  const { t, i18n } = useTranslation();
  const { id = "" } = useParams();
  const r = useFetch<Receipt>(`/fees/payments/${id}/receipt`);
  const d = r.data;
  const rows: [string, string][] = d
    ? [
        [t("shared:x.receipt_number"), d.receiptNumber],
        [t("shared:x.date_received"), fmtDateTime(d.paidAt)],
        [
          t("shared:x.student"),
          `${d.studentName}${d.admissionNumber ? ` (${d.admissionNumber})` : ""}`,
        ],
        [t("shared:x.class"), d.className],
        [
          t("shared:x.for"),
          t("shared:x.sessionname_termname_school_fees", {
            sessionName: d.sessionName,
            termName: d.termName,
          }),
        ],
        [t("shared:x.invoice"), d.invoiceNumber],
        [t("shared:x.paid_by"), METHOD_LABEL[d.method] ?? d.method],
        ...(d.reference
          ? [[t("shared:x.reference"), d.reference] as [string, string]]
          : []),
      ]
    : [];
  return (
    <>
      <p className="no-print mb-3 text-sm">
        <Link className="font-medium text-brand-700 underline" to={backTo}>
          {t("shared:x.back")}
        </Link>
      </p>
      <DataState loading={r.loading} error={r.error}>
        {d && (
          <div className="max-w-xl">
            <Card>
              <div className="border-b-4 border-gold-400 pb-4 text-center">
                <p className="font-display text-2xl font-bold">
                  {schoolNameOf(i18n.language)}
                </p>
                <p className="mt-3 text-lg font-semibold uppercase tracking-wide">
                  {i18n.t("Payment receipt")}
                </p>
              </div>
              {d.reversed && (
                <div className="mt-4">
                  <Alert tone="error">
                    {t("shared:x.this_payment_was_reversed_and_is_no_longer")}
                  </Alert>
                </div>
              )}
              <dl className="mt-4 divide-y divide-line text-sm">
                {rows.map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-4 py-2">
                    <dt className="text-muted">{k}</dt>
                    <dd className="text-right font-medium">{v}</dd>
                  </div>
                ))}
              </dl>
              <p className="mt-4 rounded-lg bg-brand-50 p-4 text-center text-2xl font-bold">
                {naira(d.amountKobo)}
              </p>
              <p className="mt-3 text-center text-sm text-muted">
                {t("shared:x.balance_on_this_invoice_naira_of_naira2", {
                  naira: naira(d.balanceKobo),
                  naira2: naira(d.invoiceTotalKobo),
                })}
              </p>
              <p className="text-sm text-muted">
                {schoolAddressOf(i18n.language)}
              </p>
            </Card>
            <div className="no-print mt-4 flex max-w-md flex-wrap items-center gap-3">
              <div className="max-w-xs">
                <Button onClick={() => window.print()}>
                  {t("shared:x.print_receipt")}
                </Button>
              </div>
              {!d.reversed && (
                <DownloadPdfButton
                  path={`/pdf/receipts/${id}`}
                  filename={`receipt-${d.receiptNumber}.pdf`}
                  label={t("shared:x.download_pdf")}
                />
              )}
            </div>
          </div>
        )}
      </DataState>
    </>
  );
}
