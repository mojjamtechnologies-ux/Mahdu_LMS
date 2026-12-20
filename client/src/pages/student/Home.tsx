import { Link } from "react-router-dom";
import { Card, DataState, Empty, PageHeader } from "../../components/ui";
import type { MyClass } from "../../lib/types";
import { InvoiceStatus } from "../../components/FeeBits";
import { fmtDate, naira } from "../../lib/format";
import type { MyInvoiceSummary } from "../../lib/types";
import { useFetch } from "../../lib/useFetch";
import { ExamList } from "../../components/schedule/parts";
import type { ExamPaper } from "../../lib/types";
import { useTranslation } from "react-i18next";

export default function StudentHome() {
  const { t } = useTranslation();
  const c = useFetch<MyClass>("/students/me/class");
  const fees = useFetch<MyInvoiceSummary[]>("/students/me/invoices");
  const exams = useFetch<ExamPaper[]>("/students/me/exams?scope=upcoming");
  return (
    <>
      <PageHeader title={t("student:x.my_class")} />
      <Card>
        <DataState loading={c.loading} error={c.error}>
          {c.data?.className ? (
            <>
              <p className="text-2xl font-semibold">{c.data.className}</p>
              <p className="text-muted">{t("student:x.sessionname_session", { sessionName: c.data.sessionName })}</p>
              <h2 className="mt-6 font-display text-lg font-bold">{t("student:x.subjects")}</h2>
              {c.data.subjects.length ? (
                <div className="mt-2 flex flex-wrap gap-2">
                  {c.data.subjects.map((s) => (
                    <span
                      key={s.id}
                      className="rounded-full bg-brand-50 px-3 py-1 text-sm font-medium text-brand-900"
                    >
                      {s.name}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="mt-2 text-muted">
                  {t("student:x.your_class_has_no_subjects_set_up_yet")}
                </p>
              )}
              <p className="mt-6 text-sm">
                <Link
                  className="font-medium text-brand-700 underline"
                  to="/student/learning"
                >
                  {t("student:x.go_to_your_lessons")}
                </Link>
              </p>
            </>
          ) : (
            <Empty>
              {t("student:x.you_have_not_been_placed_in_a_class_for_this")}
            </Empty>
          )}
        </DataState>
      </Card>
      {!!exams.data?.length && (
        <div className="mt-6">
          <Card title={t("student:x.upcoming_examinations")}>
            <ExamList papers={exams.data.slice(0, 5)} emptyText="" />
            <p className="mt-3 text-sm">
              <Link
                className="font-medium text-brand-700 underline"
                to="/student/exams"
              >
                {t("student:x.see_all_examinations")}
              </Link>
            </p>
          </Card>
        </div>
      )}
      {!!fees.data?.length && (
        <div className="mt-6">
          <Card title={t("student:x.school_fees")}>
            <ul className="divide-y divide-line">
              {fees.data.map((i) => (
                <li
                  key={i.id}
                  className="flex flex-wrap items-center justify-between gap-2 py-2"
                >
                  <span>
                    {i.sessionName} {i.termName}
                    {i.dueDate ? (
                      <span className="text-sm text-muted">
                        {" "}{t("student:x.pay_by_date", { date: fmtDate(i.dueDate) })}
                      </span>
                    ) : null}
                  </span>
                  <span className="text-right">
                    <span className="mr-2 font-medium">
                      {i.balanceKobo > 0
                        ? t("student:x.naira_to_pay", { naira: naira(i.balanceKobo) })
                        : t("student:x.paid")}
                    </span>
                    <InvoiceStatus i={i} />
                  </span>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-sm text-muted">
              {t("student:x.your_parent_or_guardian_pays_your_fees_ask_them")}
            </p>
          </Card>
        </div>
      )}
    </>
  );
}
