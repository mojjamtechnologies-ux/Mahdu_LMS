import { Link, useParams } from 'react-router-dom';
import { Card, DataState, Empty, PageHeader } from '../../components/ui';
import { ReportCard } from '../../components/ReportCard';
import { fmtDateTime } from '../../lib/format';
import type { Child, PublishedTerm, ReportCardData } from '../../lib/types';
import { useFetch } from '../../lib/useFetch';
import { useTranslation } from "react-i18next";
import i18n from "../../i18n";

function ChildTerms({ c }: { c: Child }) {
  const { t } = useTranslation();
  const list = useFetch<PublishedTerm[]>(`/parents/me/children/${c.id}/report-cards`);
  return (
    <Card title={`${c.firstName} ${c.lastName}`}>
      <DataState loading={list.loading} error={list.error}>
        {list.data?.length ? <ul className="divide-y divide-line">{list.data.map((t) => <li key={t.termId}><Link className="flex flex-wrap items-center justify-between gap-2 py-3 hover:bg-brand-50" to={`/parent/results/${c.id}/${t.termId}`}><span className="font-medium">{t.sessionName} · {t.termName}</span><span className="text-sm text-muted">{i18n.t("parent:x.published_datetime", { dateTime: fmtDateTime(t.publishedAt) })}</span></Link></li>)}</ul>
          : <Empty>{t("parent:x.no_report_cards_have_been_published_for", { firstName: c.firstName })}</Empty>}
      </DataState>
    </Card>
  );
}
export function ParentResults() {
  const { t } = useTranslation();
  const kids = useFetch<Child[]>('/parents/me/children');
  return (
    <>
      <PageHeader title={t("parent:x.results")} intro={t("parent:x.your_children_s_report_cards_once_the_school")} />
      <DataState loading={kids.loading} error={kids.error}>
        {kids.data?.length ? <div className="space-y-5">{kids.data.map((c) => <ChildTerms key={c.id} c={c} />)}</div> : <Card><Empty>{t("parent:x.no_children_are_linked_to_your_account_yet")}</Empty></Card>}
      </DataState>
    </>
  );
}
export function ParentReportCard() {
  const { t } = useTranslation();
  const { studentId = '', termId = '' } = useParams();
  const card = useFetch<ReportCardData>(`/parents/me/children/${studentId}/report-cards/${termId}`);
  return (<><p className="no-print mb-3 text-sm"><Link className="font-medium text-brand-700 underline" to="/parent/results">{t("parent:x.all_results")}</Link></p><DataState loading={card.loading} error={card.error}>{card.data && <ReportCard d={card.data} />}</DataState></>);
}
