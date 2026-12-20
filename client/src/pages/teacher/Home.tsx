import { Link } from "react-router-dom";
import { Card, DataState, Empty, PageHeader } from "../../components/ui";
import type { TeacherAssignment } from "../../lib/types";
import { useFetch } from "../../lib/useFetch";
import { useTranslation } from "react-i18next";

export default function TeacherHome() {
  const { t } = useTranslation();
  const a = useFetch<TeacherAssignment[]>("/teachers/me/assignments");
  return (
    <>
      <PageHeader
        title={t("teacher:x.my_classes")}
        intro={t("teacher:x.the_classes_and_subjects_you_teach_this_session")}
      />
      <Card>
        <DataState loading={a.loading} error={a.error}>
          {a.data?.length ? (
            <ul className="divide-y divide-line">
              {a.data.map((x) => (
                <li
                  key={x.id}
                  className="flex items-center justify-between py-3"
                >
                  <span className="font-medium">{x.className}</span>
                  <span className="text-muted">{x.subjectName}</span>
                </li>
              ))}
            </ul>
          ) : (
            <Empty>
              {t("teacher:x.you_have_not_been_assigned_any_classes_yet_the")}
            </Empty>
          )}
        </DataState>
        {!!a.data?.length && (
          <p className="mt-4 text-sm">
            <Link
              className="font-medium text-brand-700 underline"
              to="/teacher/notes"
            >
              {t("teacher:x.write_a_lesson_note")}
            </Link>{" "}{t("teacher:x.or")}{" "}
            <Link
              className="font-medium text-brand-700 underline"
              to="/teacher/videos"
            >
              {t("teacher:x.add_a_video_lesson")}
            </Link>
            .
          </p>
        )}
      </Card>
    </>
  );
}
