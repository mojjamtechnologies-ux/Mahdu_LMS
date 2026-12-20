import { Link } from 'react-router-dom';
import { Card, DataState, Empty, PageHeader } from '../../components/ui';
import type { Child } from '../../lib/types';
import { useFetch } from '../../lib/useFetch';
import { UpcomingExams } from './Schedule';
import { useTranslation } from "react-i18next";
import { tl } from "../../i18n";

export default function ParentHome() {
  const { t } = useTranslation();
  const kids = useFetch<Child[]>('/parents/me/children');
  return (
    <>
      <PageHeader title={t("parent:x.my_children")} intro={t("parent:x.the_children_the_school_has_linked_to_your")} />
      <DataState loading={kids.loading} error={kids.error}>
        {kids.data?.length ? (
          <ul className="grid gap-4 md:grid-cols-2">
            {kids.data.map((c) => (
              <li key={c.id}><Card>
                <p className="text-lg font-semibold">{c.firstName} {c.lastName}</p>
                <p className="text-muted">{c.className ?? t("parent:x.not_placed_in_a_class_this_session")}</p>
                <p className="mt-1 text-sm text-muted capitalize">{tl(c.relationship, "parent")}{c.isPrimary ? t("parent:x.primary_contact_2") : ''}{c.admissionNumber ? ` · ${c.admissionNumber}` : ''}</p>
                <UpcomingExams childId={c.id} />
              </Card></li>
            ))}
          </ul>
        ) : <Card><Empty>{t("parent:x.no_children_are_linked_to_your_account_yet_2")}</Empty></Card>}
      </DataState>
      <p className="mt-6 text-sm text-muted">{t("parent:x.results_attendance_and_school_fees_will_appear")}{" "} <Link className="font-medium text-brand-700 underline" to="/parent/notifications">{t("parent:x.notifications")}</Link>.</p>
    </>
  );
}
