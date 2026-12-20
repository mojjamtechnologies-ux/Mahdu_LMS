import { Link } from "react-router-dom";
import { Card, DataState, PageHeader } from "../../components/ui";
import type {
  Paged,
  Session,
  StudentRow,
  Account,
  Term,
} from "../../lib/types";
import { useFetch } from "../../lib/useFetch";
import { useTranslation } from "react-i18next";

interface Checklist {
  placeholders: unknown[];
  missingContact: string[];
  newApplications: number;
  newMessages: number;
}

export default function Overview() {
  const { t } = useTranslation("admin");
  const sessions = useFetch<Session[]>("/academic/sessions");
  const students = useFetch<Paged<StudentRow>>("/students?pageSize=1");
  const teachers = useFetch<Paged<Account>>("/users?role=teacher&pageSize=1");
  const web = useFetch<Checklist>("/admin/site/checklist");
  const current = sessions.data?.find((s) => s.isCurrent);
  const terms = useFetch<Term[]>(
    current ? `/academic/terms?sessionId=${current.id}` : null,
  );
  const term = terms.data?.find((t) => t.isCurrent);

  return (
    <>
      <PageHeader title={t("portal.overview")} />
      <div className="grid gap-4 sm:grid-cols-3">
        <Card title={t("portal.currentSession")}>
          <DataState loading={sessions.loading} error={sessions.error}>
            {current ? (
              <>
                <p className="text-2xl font-semibold">{current.name}</p>
                <p className="text-muted">
                  {term ? term.name : t("portal.noCurrentTerm")}
                </p>
              </>
            ) : (
              <p className="text-muted">
                {t("portal.noCurrentSession")}{" "}
                <Link
                  className="font-medium text-brand-700 underline"
                  to="/admin/academic"
                >
                  {t("portal.setOneUp")}
                </Link>
                .
              </p>
            )}
          </DataState>
        </Card>
        <Card title={t("portal.students")}>
          <DataState loading={students.loading} error={students.error}>
            <p className="text-2xl font-semibold">
              {students.data?.total ?? 0}
            </p>
            <Link
              className="text-sm font-medium text-brand-700 underline"
              to="/admin/students"
            >
              {t("portal.viewStudents")}
            </Link>
          </DataState>
        </Card>
        <Card title={t("portal.teachers")}>
          <DataState loading={teachers.loading} error={teachers.error}>
            <p className="text-2xl font-semibold">
              {teachers.data?.total ?? 0}
            </p>
            <Link
              className="text-sm font-medium text-brand-700 underline"
              to="/admin/accounts"
            >
              {t("portal.viewAccounts")}
            </Link>
          </DataState>
        </Card>
      </div>
      <div className="mt-4 grid gap-4 sm:grid-cols-3">
        <Card title={t("portal.newApplications")}>
          <DataState loading={web.loading} error={web.error}>
            <p className="text-2xl font-semibold">
              {web.data?.newApplications ?? 0}
            </p>
            <Link
              className="text-sm font-medium text-brand-700 underline"
              to="/admin/applications"
            >
              {t("portal.viewApplications")}
            </Link>
          </DataState>
        </Card>
        <Card title={t("portal.newMessages")}>
          <DataState loading={web.loading} error={web.error}>
            <p className="text-2xl font-semibold">
              {web.data?.newMessages ?? 0}
            </p>
            <Link
              className="text-sm font-medium text-brand-700 underline"
              to="/admin/messages"
            >
              {t("portal.readMessages")}
            </Link>
          </DataState>
        </Card>
        <Card title={t("portal.website")}>
          <DataState loading={web.loading} error={web.error}>
            {web.data?.placeholders.length ? (
              <p>
                <span className="text-2xl font-semibold">
                  {web.data.placeholders.length}
                </span>{" "}
                <span className="text-muted">
                  {t("portal.placeholdersLeft")}
                </span>
              </p>
            ) : (
              <p className="text-brand-700">{t("portal.allTextFilled")}</p>
            )}
            <Link
              className="text-sm font-medium text-brand-700 underline"
              to="/admin/website"
            >
              {t("portal.editWebsite")}
            </Link>
          </DataState>
        </Card>
      </div>
    </>
  );
}
