import { Link } from "react-router-dom";
import ResultsHistoryView, {
  type HistoryData,
} from "../../components/ResultsHistoryView";
import { DataState, PageHeader } from "../../components/ui";
import { useFetch } from "../../lib/useFetch";
import { useTranslation } from "react-i18next";

export default function StudentResultsHistory() {
  const { t } = useTranslation();
  const d = useFetch<HistoryData>("/results-history/me");
  return (
    <>
      <PageHeader
        title={t("student:x.my_progress")}
        intro={t("student:x.how_your_results_have_changed_from_term_to_term")}
      />
      <p className="mb-4 text-sm">
        <Link className="text-brand-700 underline" to="/student/results">
          {t("student:x.back_to_report_cards")}
        </Link>
      </p>
      <DataState loading={d.loading} error={d.error}>
        {d.data && <ResultsHistoryView data={d.data} />}
      </DataState>
    </>
  );
}
