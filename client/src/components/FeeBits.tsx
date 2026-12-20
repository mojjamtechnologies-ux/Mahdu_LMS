import { Badge } from "./ui";
import type { InvoiceRow } from "../lib/types";
import { useTranslation } from "react-i18next";
import i18n from "../i18n";

export const METHOD_LABEL: Record<string, string> = {
  get cash() { return i18n.t("shared:x.cash"); },
  get bank_transfer() { return i18n.t("shared:x.bank_transfer"); },
  pos: "POS",
  get paystack() { return i18n.t("shared:x.paystack"); },
  get other() { return i18n.t("shared:x.other"); },
};

export function InvoiceStatus({
  i,
}: {
  i: Pick<InvoiceRow, "status" | "overdue">;
}) {
  const { t } = useTranslation();
  if (i.status === "cancelled") return <Badge tone="neutral">{t("shared:x.cancelled")}</Badge>;
  if (i.status === "paid") return <Badge tone="good">{t("shared:x.paid")}</Badge>;
  return (
    <>
      <Badge tone={i.status === "part_paid" ? "warn" : "neutral"}>
        {i.status === "part_paid" ? t("shared:x.part_paid") : t("shared:x.unpaid")}
      </Badge>
      {i.overdue && (
        <>
          {" "}
          <Badge tone="bad">{t("shared:x.overdue")}</Badge>
        </>
      )}
    </>
  );
}
