import { Link, useParams } from "react-router-dom";
import { Card, DataState, Empty, PageHeader } from "../../components/ui";
import { ReportCard } from "../../components/ReportCard";
import { fmtDateTime } from "../../lib/format";
import type { PublishedTerm, ReportCardData } from "../../lib/types";
import { useFetch } from "../../lib/useFetch";
import { useTranslation } from "react-i18next";
import i18n from "../../i18n";

export function StudentResults() {
  const { t } = useTranslation();
  const list = useFetch<PublishedTerm[]>("/students/me/report-cards");
  return (
    <>
      <PageHeader
        title={t("student:x.my_results")}
        intro={t("student:x.your_report_cards_once_your_school_has")}
      />
      <DataState loading={list.loading} error={list.error}>
        {list.data?.length ? (
          <Card>
            <ul className="divide-y divide-line">
              {list.data.map((t) => (
                <li key={t.termId}>
                  <Link
                    className="flex flex-wrap items-center justify-between gap-2 py-3 hover:bg-brand-50"
                    to={`/student/results/${t.termId}`}
                  >
                    <span className="font-medium">
                      {t.sessionName} · {t.termName}
                    </span>
                    <span className="text-sm text-muted">
                      {i18n.t("student:x.published_datetime", { dateTime: fmtDateTime(t.publishedAt) })}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </Card>
        ) : (
          <Card>
            <Empty>
              {t("student:x.no_report_cards_have_been_published_yet_you")}
            </Empty>
          </Card>
        )}
      </DataState>
    </>
  );
}
export function StudentReportCard() {
  const { t } = useTranslation();
  const { termId = "" } = useParams();
  const card = useFetch<ReportCardData>(`/students/me/report-cards/${termId}`);
  return (
    <>
      <p className="no-print mb-3 text-sm">
        <Link
          className="font-medium text-brand-700 underline"
          to="/student/results"
        >
          {t("student:x.all_report_cards")}
        </Link>
      </p>
      <DataState loading={card.loading} error={card.error}>
        {card.data && <ReportCard d={card.data} />}
      </DataState>
    </>
  );
}
