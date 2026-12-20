import { useState } from "react";
import { Card, DataState, PageHeader, Select } from "../../components/ui";
import { ExamList, TimetableView } from "../../components/schedule/parts";
import type { ExamPaper, TimetableData } from "../../lib/types";
import { useFetch } from "../../lib/useFetch";
import { useTranslation } from "react-i18next";
import i18n from "../../i18n";

export function StudentTimetable() {
  const t = useFetch<TimetableData>("/students/me/timetable");
  return (
    <>
      <PageHeader
        title={i18n.t("student:x.timetable")}
        intro={
          t.data?.className
            ? i18n.t("student:x.classname_name_session", { className: t.data.className, name: t.data.session?.name })
            : undefined
        }
      />
      <DataState loading={t.loading} error={t.error}>
        {t.data?.className ? (
          <TimetableView entries={t.data.entries} />
        ) : (
          <Card>
            <p className="text-sm text-muted">
              {i18n.t("student:x.you_have_not_been_placed_in_a_class_for_this_2")}
            </p>
          </Card>
        )}
      </DataState>
    </>
  );
}

export function StudentExams() {
  const { t } = useTranslation();
  const [scope, setScope] = useState<"upcoming" | "all">("upcoming");
  const e = useFetch<ExamPaper[]>(`/students/me/exams?scope=${scope}`);
  return (
    <>
      <PageHeader
        title={t("student:x.examinations")}
        intro={t("student:x.dates_times_and_venues_published_by_the_school")}
      />
      <div className="mb-4 max-w-xs">
        <Select
          label={t("student:x.show")}
          value={scope}
          onChange={(ev) => setScope(ev.target.value as "upcoming" | "all")}
        >
          <option value="upcoming">{t("student:x.upcoming_only")}</option>
          <option value="all">{t("student:x.all_including_past")}</option>
        </Select>
      </div>
      <Card>
        <DataState loading={e.loading && !e.data} error={e.error}>
          <ExamList
            papers={e.data ?? []}
            emptyText={t("student:x.no_examinations_have_been_published_for_you_yet")}
          />
        </DataState>
      </Card>
    </>
  );
}
