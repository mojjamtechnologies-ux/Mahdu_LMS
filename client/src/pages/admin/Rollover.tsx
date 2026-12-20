import { useState } from "react";
import {
  Alert,
  Badge,
  Button,
  Card,
  Empty,
  PageHeader,
  Select,
  SmallButton,
} from "../../components/ui";
import { api } from "../../lib/api";
import type { RolloverPreview, SchoolClass, Session } from "../../lib/types";
import { useAction, useFetch } from "../../lib/useFetch";
import { useTranslation } from "react-i18next";
import i18n from "../../i18n";

interface Result {
  promoted: number;
  repeated: number;
  graduated: number;
  excluded: number;
  alreadyPlaced: number;
  classesCreated: string[];
  formTeachersCarried: number;
  assignmentsCarried: number;
  timetableSlotsCarried: number;
  skippedTeachers: string[];
}

const outcomeLabel = {
  get promote() { return i18n.t("admin:x.moves_up"); },
  get repeat() { return i18n.t("admin:x.repeats"); },
  get graduate() { return i18n.t("admin:x.graduates"); },
  get "skip-excluded"() { return i18n.t("admin:x.left_out"); },
  get "skip-already"() { return i18n.t("admin:x.already_placed"); },
} as const;

export default function Rollover() {
  const { t: tr } = useTranslation("admin");
  const sessions = useFetch<Session[]>("/academic/sessions");
  const classes = useFetch<SchoolClass[]>("/academic/classes");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const ordered = [...(sessions.data ?? [])].sort((a, b) =>
    a.startDate < b.startDate ? -1 : 1,
  );
  const fromId =
    from || sessions.data?.find((s) => s.isCurrent)?.id || ordered[0]?.id || "";
  const toId =
    to ||
    ordered.find(
      (s) =>
        s.startDate >
        (sessions.data?.find((x) => x.id === fromId)?.startDate ?? ""),
    )?.id ||
    "";

  const [classMap, setClassMap] = useState<Record<string, string>>({});
  const [repeat, setRepeat] = useState<Set<string>>(new Set());
  const [exclude, setExclude] = useState<Set<string>>(new Set());
  const [create, setCreate] = useState(false);
  const [carryForm, setCarryForm] = useState(true);
  const [carryTeach, setCarryTeach] = useState(true);
  const [carryTime, setCarryTime] = useState(false);
  const [preview, setPreview] = useState<RolloverPreview | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const pv = useAction();
  const run = useAction();

  const body = () => ({
    fromSessionId: fromId,
    toSessionId: toId,
    classMap,
    repeatStudentIds: [...repeat],
    excludeStudentIds: [...exclude],
    createMissingClasses: create,
    carryFormTeachers: carryForm,
    carryTeachingAssignments: carryTeach,
    carryTimetable: carryTime,
  });
  const doPreview = () =>
    pv.run(async () => {
      setResult(null);
      setPreview(
        await api<RolloverPreview>("/rollover/preview", { body: body() }),
      );
    });
  const toggle = (
    set: Set<string>,
    setSet: (s: Set<string>) => void,
    other: Set<string>,
    setOther: (s: Set<string>) => void,
    id: string,
  ) => {
    const n = new Set(set);
    n.has(id) ? n.delete(id) : n.add(id);
    setSet(n);
    if (other.has(id)) {
      const o = new Set(other);
      o.delete(id);
      setOther(o);
    }
    setPreview(null);
  };
  async function go() {
    if (
      !window.confirm(
        i18n.t("admin:x.promote_students_from_fromsession_to_tosession", { fromSession: preview?.fromSession, toSession: preview?.toSession }),
      )
    )
      return;
    if (
      await run.run(async () => {
        setResult(await api<Result>("/rollover/run", { body: body() }));
        setPreview(null);
      })
    ) {
      /* shown below */
    }
  }
  const t = preview?.totals;
  const check = (label: string, v: boolean, set: (b: boolean) => void) => (
    <label className="flex items-center gap-2 text-sm">
      <input
        type="checkbox"
        checked={v}
        onChange={(e) => {
          set(e.target.checked);
          setPreview(null);
        }}
      />{" "}
      {label}
    </label>
  );

  return (
    <>
      <PageHeader
        title={tr("screens.rolloverTitle")}
        intro={tr("screens.rolloverIntro")}
      />
      <div className="space-y-6">
        <Card title={i18n.t("admin:x.1_choose_the_sessions")}>
          <div className="grid max-w-2xl gap-4 sm:grid-cols-2">
            <Select
              label={i18n.t("admin:x.promote_from")}
              value={fromId}
              onChange={(e) => {
                setFrom(e.target.value);
                setTo("");
                setPreview(null);
              }}
            >
              {ordered.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </Select>
            <Select
              label={i18n.t("admin:x.promote_into")}
              value={toId}
              onChange={(e) => {
                setTo(e.target.value);
                setPreview(null);
              }}
            >
              <option value="">{i18n.t("admin:x.choose")}</option>
              {ordered
                .filter((s) => s.id !== fromId)
                .map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
            </Select>
          </div>
          <div className="mt-4 space-y-2">
            {check(
              i18n.t("admin:x.create_missing_classes_for_example_thaanawiy"),
              create,
              setCreate,
            )}
            {check(
              i18n.t("admin:x.carry_over_form_teachers_same_class_active"),
              carryForm,
              setCarryForm,
            )}
            {check(
              i18n.t("admin:x.carry_over_teaching_assignments_active_teachers"),
              carryTeach,
              setCarryTeach,
            )}
            {check(i18n.t("admin:x.copy_the_timetable"), carryTime, setCarryTime)}
          </div>
          <div className="mt-4 max-w-xs">
            <Button
              loading={pv.busy}
              disabled={!fromId || !toId}
              onClick={doPreview}
            >
              {i18n.t("admin:x.preview")}
            </Button>
          </div>
          {pv.error && (
            <div className="mt-3">
              <Alert tone="error">{pv.error}</Alert>
            </div>
          )}
        </Card>

        {result && (
          <Alert tone="success">
            <p className="font-semibold">{i18n.t("admin:x.promotion_complete")}</p>
            <p>
              {i18n.t("admin:x.promoted_moved_up_repeated_repeating_graduated", { promoted: result.promoted, repeated: result.repeated, graduated: result.graduated })}
              {result.excluded ? i18n.t("admin:x.excluded_left_out", { excluded: result.excluded }) : ""}
              {result.alreadyPlaced
                ? i18n.t("admin:x.alreadyplaced_already_placed", { alreadyPlaced: result.alreadyPlaced })
                : ""}
              .
              {result.classesCreated.length
                ? i18n.t("admin:x.created_join", { join: result.classesCreated.join(", ") })
                : ""}{" "}{i18n.t("admin:x.carried_over_formteacherscarried_form_teacher_s", { formTeachersCarried: result.formTeachersCarried, assignmentsCarried: result.assignmentsCarried })}
              {result.timetableSlotsCarried
                ? i18n.t("admin:x.timetableslotscarried_timetable_lesson_s", { timetableSlotsCarried: result.timetableSlotsCarried })
                : ""}
              .
              {result.skippedTeachers.length
                ? i18n.t("admin:x.not_carried_because_the_account_is_not_active", { join: result.skippedTeachers.join(", ") })
                : ""}
            </p>
            <p className="mt-1">
              {i18n.t("admin:x.remember_to_make_the_new_session_current_under")}
            </p>
          </Alert>
        )}

        {preview && t && (
          <Card title={i18n.t("admin:x.2_check_the_plan")}>
            {preview.alreadyDone && (
              <div className="mb-4">
                <Alert tone="error">
                  {i18n.t("admin:x.this_promotion_has_already_been_done")}
                </Alert>
              </div>
            )}
            {preview.blockers.map((b) => (
              <div key={b} className="mb-2">
                <Alert tone="error">{b}</Alert>
              </div>
            ))}
            <p className="mb-4 text-sm">
              {i18n.t("admin:x.promote_move_up_repeat_repeat_graduate_graduate", { promote: t.promote, repeat: t.repeat, graduate: t.graduate, excluded: t.excluded, alreadyPlaced: t.alreadyPlaced, toSession: preview.toSession })}
              {preview.classesToCreate.length
                ? i18n.t("admin:x.will_create_join", { join: preview.classesToCreate.join(", ") })
                : ""}
            </p>
            {!preview.classes.length && (
              <Empty>
                {i18n.t("admin:x.there_are_no_active_students_in_fromsession", { fromSession: preview.fromSession })}
              </Empty>
            )}
            <div className="space-y-5">
              {preview.classes.map((c) => (
                <div
                  key={c.fromClassId}
                  className="rounded-lg border border-line p-3"
                >
                  <div className="mb-2 flex flex-wrap items-end justify-between gap-3">
                    <h3 className="font-semibold">
                      {c.fromClassName}{" "}
                      <span className="font-normal text-muted">
                        {i18n.t("admin:x.students_in_group", { count: c.students.length })}
                      </span>
                    </h3>
                    <div className="min-w-[12rem]">
                      <Select
                        label={i18n.t("admin:x.moves_to")}
                        value={
                          classMap[c.fromClassId] ??
                          (c.target
                            ? c.target.graduate
                              ? "graduate"
                              : (c.target.classId ?? "")
                            : "")
                        }
                        onChange={(e) => {
                          const m = { ...classMap };
                          if (e.target.value) m[c.fromClassId] = e.target.value;
                          else delete m[c.fromClassId];
                          setClassMap(m);
                          setPreview(null);
                        }}
                      >
                        <option value="">
                          {c.target
                            ? `${c.target.className}${c.target.willBeCreated ? " " + i18n.t("admin:x.will_be_created") : ""} ${i18n.t("admin:x.suggested")}`
                            : i18n.t("admin:x.not_decided")}
                        </option>
                        <option value="graduate">{i18n.t("admin:x.graduate")}</option>
                        {classes.data?.map((k) => (
                          <option key={k.id} value={k.id}>
                            {k.name}
                          </option>
                        ))}
                      </Select>
                    </div>
                  </div>
                  <ul className="divide-y divide-line text-sm">
                    {c.students.map((s) => (
                      <li
                        key={s.studentId}
                        className="flex flex-wrap items-center justify-between gap-2 py-1.5"
                      >
                        <span>
                          {s.name}
                          {s.admissionNumber ? (
                            <span className="text-muted">
                              {" "}
                              · {s.admissionNumber}
                            </span>
                          ) : (
                            ""
                          )}
                        </span>
                        <span className="flex items-center gap-2">
                          <Badge
                            tone={
                              s.outcome === "promote" ||
                              s.outcome === "graduate"
                                ? "good"
                                : s.outcome === "repeat"
                                  ? "warn"
                                  : "neutral"
                            }
                          >
                            {outcomeLabel[s.outcome]}
                          </Badge>
                          {s.outcome !== "skip-already" && (
                            <>
                              <SmallButton
                                onClick={() =>
                                  toggle(
                                    repeat,
                                    setRepeat,
                                    exclude,
                                    setExclude,
                                    s.studentId,
                                  )
                                }
                              >
                                {repeat.has(s.studentId)
                                  ? i18n.t("admin:x.undo_repeat")
                                  : i18n.t("admin:x.repeat_class")}
                              </SmallButton>
                              <SmallButton
                                onClick={() =>
                                  toggle(
                                    exclude,
                                    setExclude,
                                    repeat,
                                    setRepeat,
                                    s.studentId,
                                  )
                                }
                              >
                                {exclude.has(s.studentId)
                                  ? i18n.t("admin:x.undo")
                                  : i18n.t("admin:x.leave_out")}
                              </SmallButton>
                            </>
                          )}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
            <p className="mt-4 text-sm text-muted">
              {i18n.t("admin:x.after_changing_a_choice_press_preview_again")}
            </p>
            <div className="mt-4 max-w-xs">
              <Button
                loading={run.busy}
                disabled={!preview.canRun}
                onClick={go}
              >
                {i18n.t("admin:x.run_promotion")}
              </Button>
            </div>
            {run.error && (
              <div className="mt-3">
                <Alert tone="error">{run.error}</Alert>
              </div>
            )}
          </Card>
        )}
      </div>
    </>
  );
}
