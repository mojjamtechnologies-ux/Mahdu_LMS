import { useState } from 'react';
import { Link } from 'react-router-dom';
import ResultsHistoryView, { type HistoryData } from '../../components/ResultsHistoryView';
import { DataState, Empty, PageHeader } from '../../components/ui';
import { useFetch } from '../../lib/useFetch';
import { useTranslation } from "react-i18next";

export default function ParentResultsHistory() {
  const { t } = useTranslation();
  const d = useFetch<(HistoryData & { studentId: string; name: string })[]>('/results-history/children');
  const [pick, setPick] = useState<string | null>(null);
  const child = d.data?.find((c) => c.studentId === pick) ?? d.data?.[0];
  return (
    <>
      <PageHeader title={t("parent:x.progress_over_time")} intro={t("parent:x.how_your_children_s_results_have_changed_from")} />
      <p className="mb-4 text-sm"><Link className="text-brand-700 underline" to="/parent/results">{t("parent:x.back_to_report_cards")}</Link></p>
      <DataState loading={d.loading} error={d.error}>
        {d.data && d.data.length === 0 ? <Empty>{t("parent:x.no_children_are_linked_to_your_account_yet")}</Empty> : child && (
          <>
            {d.data!.length > 1 && (
              <div role="tablist" aria-label={t("parent:x.choose_a_child")} className="mb-4 flex flex-wrap gap-2">
                {d.data!.map((c) => <button key={c.studentId} role="tab" aria-selected={c.studentId === child.studentId} onClick={() => setPick(c.studentId)}
                  className={`rounded-full border px-4 py-1.5 text-sm ${c.studentId === child.studentId ? 'border-brand-700 bg-brand-700 text-white' : 'border-line bg-white'}`}>{c.name}</button>)}
              </div>
            )}
            <h2 className="mb-2 text-lg font-semibold">{child.name}</h2>
            <ResultsHistoryView data={child} />
          </>
        )}
      </DataState>
    </>
  );
}
