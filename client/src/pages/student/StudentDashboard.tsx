import { Link } from "react-router-dom";
import ChildOverview, { type ChildData } from "../../components/ChildOverview";
import { DataState, PageHeader } from "../../components/ui";
import { useFetch } from "../../lib/useFetch";
import { useTranslation } from "react-i18next";

export default function StudentDashboard() {
  const { t } = useTranslation();
  const d = useFetch<ChildData & { unreadNotifications: number }>(
    "/dashboard/student",
  );
  return (
    <>
      <PageHeader title={t("student:x.home")} intro={t("student:x.your_day_at_a_glance")} />
      <DataState loading={d.loading} error={d.error}>
        {d.data && (
          <>
            {d.data.unreadNotifications > 0 && (
              <p className="mb-4 rounded-lg border border-line bg-brand-50 p-3 text-sm">
                <Link
                  className="text-brand-700 underline"
                  to="/student/notifications"
                >
                  {t("student:x.you_have_unread_notifications", { count: d.data.unreadNotifications })}
                </Link>
              </p>
            )}
            <ChildOverview d={d.data} base="/student" />
            <p className="mt-4 text-sm">
              <Link className="text-brand-700 underline" to="/student/learning">
                {t("student:x.go_to_your_lessons_and_notes")}
              </Link>
            </p>
          </>
        )}
      </DataState>
    </>
  );
}
