import { useEffect, useState, type FormEvent } from "react";
import {
  Alert,
  Badge,
  Button,
  Card,
  DataState,
  Empty,
  Field,
  PageHeader,
  Select,
  SmallButton,
  Table,
  Td,
  Th,
} from "../../components/ui";
import { api } from "../../lib/api";
import { naira, nairaInput, toKobo } from "../../lib/format";
import type { FeeCategory, SchoolClass, Session, Term } from "../../lib/types";
import { useAction, useFetch } from "../../lib/useFetch";
import { useTranslation } from "react-i18next";

function useTermOptions() {
  const sessions = useFetch<Session[]>("/academic/sessions");
  const terms = useFetch<Term[]>("/academic/terms");
  const label = (t: Term) =>
    `${sessions.data?.find((s) => s.id === t.sessionId)?.name ?? ""} · ${t.name}`;
  const sorted = [...(terms.data ?? [])].sort((a, b) =>
    b.startDate > a.startDate ? 1 : -1,
  );
  return {
    terms: sorted,
    label,
    current: sorted.find((t) => t.isCurrent) ?? sorted[0],
    loading: sessions.loading || terms.loading,
    error: sessions.error || terms.error,
  };
}

export default function FeeSetup() {
  const { t } = useTranslation("admin");
  const {
    terms,
    label,
    current,
    loading: tLoading,
    error: tError,
  } = useTermOptions();
  const classes = useFetch<SchoolClass[]>("/academic/classes");
  const cats = useFetch<FeeCategory[]>("/fees/categories");

  const [termId, setTermId] = useState("");
  const [classId, setClassId] = useState("");
  const tid = termId || current?.id || "";
  const cid = classId || classes.data?.[0]?.id || "";
  const sched = useFetch<{
    items: { categoryId: string; amountKobo: number }[];
    totalKobo: number;
  }>(tid && cid ? `/fees/schedule?termId=${tid}&classId=${cid}` : null);
  const [amounts, setAmounts] = useState<Record<string, string>>({});
  useEffect(() => {
    const m: Record<string, string> = {};
    sched.data?.items.forEach((i) => {
      m[i.categoryId] = nairaInput(i.amountKobo);
    });
    setAmounts(m);
  }, [sched.data]);

  const addCat = useAction();
  const [cf, setCf] = useState({ name: "", description: "" });
  const saveSched = useAction();
  const [saved, setSaved] = useState("");
  const gen = useAction();
  const [genTerm, setGenTerm] = useState("");
  const [genClass, setGenClass] = useState("");
  const [due, setDue] = useState("");
  const [genResult, setGenResult] = useState("");
  const catAct = useAction();

  const parsed = Object.entries(amounts)
    .filter(([, v]) => v.trim() !== "")
    .map(([categoryId, v]) => ({ categoryId, kobo: toKobo(v) }));
  const bad = parsed.some((p) => p.kobo === null || p.kobo <= 0);
  const total = parsed.reduce((s, p) => s + (p.kobo ?? 0), 0);

  async function addCategory(e: FormEvent) {
    e.preventDefault();
    if (await addCat.run(() => api("/fees/categories", { body: cf }))) {
      setCf({ name: "", description: "" });
      cats.reload();
    }
  }
  async function toggle(c: FeeCategory) {
    if (
      await catAct.run(() =>
        api(`/fees/categories/${c.id}`, {
          method: "PATCH",
          body: { active: !c.active },
        }),
      )
    )
      cats.reload();
  }
  async function saveSchedule() {
    setSaved("");
    const items = parsed.map((p) => ({
      categoryId: p.categoryId,
      amountKobo: p.kobo!,
    }));
    if (
      await saveSched.run(() =>
        api("/fees/schedule", {
          method: "PUT",
          body: { termId: tid, classId: cid, items },
        }),
      )
    ) {
      setSaved(t("admin:x.fees_saved_for_this_class_and_term"));
      sched.reload();
    }
  }
  async function generate(e: FormEvent) {
    e.preventDefault();
    setGenResult("");
    let r:
      | { created: number; skippedExisting: number; classesWithoutFees: number }
      | undefined;
    if (
      await gen.run(async () => {
        r = await api("/fees/invoices/generate", {
          body: {
            termId: genTerm || tid,
            ...(genClass ? { classId: genClass } : {}),
            ...(due ? { dueDate: due } : {}),
          },
        });
      })
    ) {
      setGenResult(
        [t("admin:x.invoices_created", { count: r!.created }), t("admin:x.students_already_had_one", { count: r!.skippedExisting }), r!.classesWithoutFees ? t("admin:x.this_class_has_no_fees_set_for_the_term_so") : ""].filter(Boolean).join(" "),
      );
    }
  }

  return (
    <>
      <PageHeader title={t("screens.feeTitle")} intro={t("screens.feeIntro")} />
      {catAct.error && (
        <div className="mb-4">
          <Alert tone="error">{catAct.error}</Alert>
        </div>
      )}
      <div className="grid gap-6 xl:grid-cols-2">
        <Card title={t("admin:x.1_fee_categories")}>
          <DataState loading={cats.loading} error={cats.error}>
            {cats.data?.length ? (
              <Table>
                <thead>
                  <tr>
                    <Th>{t("admin:x.category")}</Th>
                    <Th />
                  </tr>
                </thead>
                <tbody>
                  {cats.data.map((c) => (
                    <tr key={c.id}>
                      <Td>
                        <div className="font-medium">
                          {c.name}{" "}
                          {!c.active && (
                            <Badge tone="neutral">{t("admin:x.not_in_use")}</Badge>
                          )}
                        </div>
                        {c.description && (
                          <div className="text-muted">{c.description}</div>
                        )}
                      </Td>
                      <Td className="text-right">
                        <SmallButton
                          onClick={() => toggle(c)}
                          disabled={catAct.busy}
                        >
                          {c.active ? t("admin:x.stop_using") : t("admin:x.use_again")}
                        </SmallButton>
                      </Td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            ) : (
              <Empty>
                {t("admin:x.no_categories_yet_for_example_tuition_books")}
              </Empty>
            )}
          </DataState>
          <form
            onSubmit={addCategory}
            className="mt-5 grid gap-4 border-t border-line pt-5 sm:grid-cols-2"
            noValidate
          >
            <Field
              label={t("admin:x.category_name")}
              value={cf.name}
              error={addCat.fields.name}
              onChange={(e) => setCf({ ...cf, name: e.target.value })}
            />
            <Field
              label={t("admin:x.note_optional")}
              value={cf.description}
              onChange={(e) => setCf({ ...cf, description: e.target.value })}
            />
            <div className="sm:col-span-2">
              {addCat.error && (
                <div className="mb-3">
                  <Alert tone="error">{addCat.error}</Alert>
                </div>
              )}
              <Button type="submit" loading={addCat.busy}>
                {t("admin:x.add_category")}
              </Button>
            </div>
          </form>
        </Card>

        <Card title={t("admin:x.2_fees_for_a_class_and_semester")}>
          <DataState loading={tLoading} error={tError}>
            {!terms.length ? (
              <Empty>
                {t("admin:x.add_a_session_and_its_terms_first_sessions_and")}
              </Empty>
            ) : (
              <>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Select
                    label={t("admin:x.semester")}
                    value={tid}
                    onChange={(e) => {
                      setTermId(e.target.value);
                      setSaved("");
                    }}
                  >
                    {terms.map((t) => (
                      <option key={t.id} value={t.id}>
                        {label(t)}
                      </option>
                    ))}
                  </Select>
                  <Select
                    label={t("admin:x.class")}
                    value={cid}
                    onChange={(e) => {
                      setClassId(e.target.value);
                      setSaved("");
                    }}
                  >
                    {classes.data?.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </Select>
                </div>
                <div className="mt-4">
                  <DataState
                    loading={sched.loading || cats.loading}
                    error={sched.error}
                  >
                    {cats.data?.some((c) => c.active) ? (
                      <div className="space-y-3">
                        {cats.data
                          .filter((c) => c.active || amounts[c.id])
                          .map((c) => (
                            <Field
                              key={c.id}
                              label={`${c.name} (₦)`}
                              inputMode="decimal"
                              placeholder={t("admin:x.leave_empty_if_not_charged")}
                              value={amounts[c.id] ?? ""}
                              error={
                                amounts[c.id] && toKobo(amounts[c.id]) === null
                                  ? t("admin:x.enter_an_amount_like_150000_or_150000_50")
                                  : undefined
                              }
                              onChange={(e) => {
                                setSaved("");
                                setAmounts({
                                  ...amounts,
                                  [c.id]: e.target.value,
                                });
                              }}
                            />
                          ))}
                        <p className="font-medium">
                          {t("admin:x.total_per_student_naira", { naira: naira(total) })}
                        </p>
                      </div>
                    ) : (
                      <Empty>{t("admin:x.add_a_fee_category_first")}</Empty>
                    )}
                  </DataState>
                </div>
                {saveSched.error && (
                  <div className="mt-4">
                    <Alert tone="error">{saveSched.error}</Alert>
                  </div>
                )}
                {saved && (
                  <div className="mt-4">
                    <Alert tone="success">{saved}</Alert>
                  </div>
                )}
                <div className="mt-4 max-w-xs">
                  <Button
                    onClick={saveSchedule}
                    loading={saveSched.busy}
                    disabled={bad || !cats.data?.length}
                  >
                    {t("admin:x.save_fees")}
                  </Button>
                </div>
                <p className="mt-3 text-sm text-muted">
                  {t("admin:x.changing_fees_later_does_not_change_invoices")}
                </p>
              </>
            )}
          </DataState>
        </Card>

        <div className="xl:col-span-2">
          <Card title={t("admin:x.3_create_invoices")}>
            <form
              onSubmit={generate}
              className="grid gap-4 sm:grid-cols-4"
              noValidate
            >
              <Select
                label={t("admin:x.semester")}
                value={genTerm || tid}
                onChange={(e) => setGenTerm(e.target.value)}
              >
                {terms.map((t) => (
                  <option key={t.id} value={t.id}>
                    {label(t)}
                  </option>
                ))}
              </Select>
              <Select
                label={t("admin:x.class")}
                value={genClass}
                onChange={(e) => setGenClass(e.target.value)}
              >
                <option value="">{t("admin:x.all_classes_that_have_fees_set")}</option>
                {classes.data?.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </Select>
              <Field
                label={t("admin:x.payment_deadline_optional")}
                type="date"
                value={due}
                error={gen.fields.dueDate}
                onChange={(e) => setDue(e.target.value)}
              />
              <div className="flex items-end">
                <Button
                  type="submit"
                  loading={gen.busy}
                  disabled={!terms.length}
                >
                  {t("admin:x.create_invoices")}
                </Button>
              </div>
            </form>
            <p className="mt-3 text-sm text-muted">
              {t("admin:x.each_student_placed_in_the_class_for_that")}
            </p>
            {gen.error && (
              <div className="mt-4">
                <Alert tone="error">{gen.error}</Alert>
              </div>
            )}
            {genResult && (
              <div className="mt-4">
                <Alert tone="success">{genResult}</Alert>
              </div>
            )}
          </Card>
        </div>
      </div>
    </>
  );
}
