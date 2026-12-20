import { useEffect, useState } from "react";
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
import type { AssessmentColumn, Band, Session } from "../../lib/types";
import { useAction, useFetch } from "../../lib/useFetch";
import { useTranslation } from "react-i18next";

type Row = { minPercent: string; grade: string; remark: string };

function Scale() {
  const { t } = useTranslation();
  const data = useFetch<{ bands: Band[] }>("/results/grading");
  const [rows, setRows] = useState<Row[]>([]);
  const save = useAction();
  const tpl = useAction();
  const [msg, setMsg] = useState("");
  useEffect(() => {
    if (data.data)
      setRows(
        data.data.bands.map((b) => ({
          minPercent: String(b.minPercent),
          grade: b.grade,
          remark: b.remark,
        })),
      );
  }, [data.data]);
  const upd = (i: number, k: keyof Row, v: string) => {
    setMsg("");
    setRows(rows.map((r, j) => (j === i ? { ...r, [k]: v } : r)));
  };
  const bad = rows.some(
    (r) =>
      r.minPercent.trim() === "" ||
      isNaN(Number(r.minPercent)) ||
      Number(r.minPercent) < 0 ||
      Number(r.minPercent) > 100 ||
      !r.grade.trim(),
  );
  async function submit() {
    setMsg("");
    if (
      await save.run(() =>
        api("/results/grading", {
          method: "PUT",
          body: {
            bands: rows.map((r) => ({
              minPercent: Number(r.minPercent),
              grade: r.grade.trim(),
              remark: r.remark.trim(),
            })),
          },
        }),
      )
    ) {
      setMsg(t("admin:x.grading_scale_saved"));
      data.reload();
    }
  }
  async function template() {
    if (
      data.data?.bands.length &&
      !window.confirm(
        t("admin:x.replace_the_current_grading_scale_with_the_waec"),
      )
    )
      return;
    setMsg("");
    if (
      await tpl.run(() =>
        api("/results/grading/template", { method: "POST", body: {} }),
      )
    ) {
      setMsg(
        t("admin:x.the_waec_style_template_is_now_in_place_edit"),
      );
      data.reload();
    }
  }
  return (
    <Card
      title={t("admin:x.grading_scale")}
      action={
        <SmallButton onClick={template} disabled={tpl.busy}>
          {t("admin:x.use_waec_style_template_a1_to_f9")}
        </SmallButton>
      }
    >
      <DataState loading={data.loading && !data.data} error={data.error}>
        {!rows.length && (
          <Empty>
            {t("admin:x.no_grading_scale_yet_use_the_template_or_add")}
          </Empty>
        )}
        {rows.length > 0 && (
          <Table>
            <thead>
              <tr>
                <Th>{t("admin:x.from")}</Th>
                <Th>{t("admin:x.grade")}</Th>
                <Th>{t("admin:x.remark")}</Th>
                <Th />
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={i}>
                  <Td>
                    <div className="w-24">
                      <Field
                        label={t("admin:x.from_2")}
                        inputMode="decimal"
                        value={r.minPercent}
                        onChange={(e) => upd(i, "minPercent", e.target.value)}
                      />
                    </div>
                  </Td>
                  <Td>
                    <div className="w-24">
                      <Field
                        label={t("admin:x.grade")}
                        value={r.grade}
                        onChange={(e) => upd(i, "grade", e.target.value)}
                      />
                    </div>
                  </Td>
                  <Td>
                    <div className="min-w-[8rem]">
                      <Field
                        label={t("admin:x.remark")}
                        value={r.remark}
                        onChange={(e) => upd(i, "remark", e.target.value)}
                      />
                    </div>
                  </Td>
                  <Td className="text-right">
                    <SmallButton
                      tone="danger"
                      onClick={() => {
                        setMsg("");
                        setRows(rows.filter((_, j) => j !== i));
                      }}
                    >
                      {t("admin:x.remove")}
                    </SmallButton>
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
        <p className="mt-3 text-sm text-muted">
          {t("admin:x.each_band_runs_from_its_from_percentage_up_to")}
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          <SmallButton
            onClick={() => {
              setMsg("");
              setRows([...rows, { minPercent: "", grade: "", remark: "" }]);
            }}
          >
            {t("admin:x.add_a_band")}
          </SmallButton>
        </div>
        {(save.error || tpl.error) && (
          <div className="mt-4">
            <Alert tone="error">{save.error || tpl.error}</Alert>
          </div>
        )}
        {msg && (
          <div className="mt-4">
            <Alert tone="success">{msg}</Alert>
          </div>
        )}
        <div className="mt-4 max-w-xs">
          <Button
            onClick={submit}
            loading={save.busy}
            disabled={bad || !rows.length}
          >
            {t("admin:x.save_grading_scale")}
          </Button>
        </div>
      </DataState>
    </Card>
  );
}

function ColumnRow({ c, reload }: { c: AssessmentColumn; reload: () => void }) {
  const { t } = useTranslation();
  const [name, setName] = useState(c.name);
  const [max, setMax] = useState(String(c.maxScore));
  const act = useAction();
  const dirty = name !== c.name || Number(max) !== c.maxScore;
  return (
    <tr>
      <Td>
        <div className="min-w-[8rem]">
          <Field
            label={t("admin:x.name")}
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </div>
      </Td>
      <Td>
        {c.kind === "exam" ? (
          <Badge tone="warn">{t("admin:x.exam")}</Badge>
        ) : (
          <Badge tone="neutral">{t("admin:x.test_ca")}</Badge>
        )}
      </Td>
      <Td>
        <div className="w-24">
          <Field
            label={t("admin:x.out_of")}
            inputMode="decimal"
            value={max}
            onChange={(e) => setMax(e.target.value)}
            error={act.error || undefined}
          />
        </div>
      </Td>
      <Td className="whitespace-nowrap text-right">
        <span className="inline-flex gap-2">
          {dirty && (
            <SmallButton
              onClick={async () => {
                if (
                  await act.run(() =>
                    api(`/results/components/${c.id}`, {
                      method: "PATCH",
                      body: { name, maxScore: Number(max) },
                    }),
                  )
                )
                  reload();
              }}
              disabled={act.busy}
            >
              {t("admin:x.save")}
            </SmallButton>
          )}
          <SmallButton
            tone="danger"
            disabled={act.busy || c.hasScores}
            title={
              c.hasScores
                ? t("admin:x.scores_have_been_entered_in_this_column")
                : undefined
            }
            onClick={async () => {
              if (
                window.confirm(t("admin:x.delete_the_name_column", { name: c.name })) &&
                (await act.run(() =>
                  api(`/results/components/${c.id}`, { method: "DELETE" }),
                ))
              )
                reload();
            }}
          >
            {t("admin:x.delete")}
          </SmallButton>
        </span>
      </Td>
    </tr>
  );
}

function Columns() {
  const { t } = useTranslation();
  const sessions = useFetch<Session[]>("/academic/sessions");
  const [picked, setPicked] = useState("");
  const sid =
    picked ||
    sessions.data?.find((s) => s.isCurrent)?.id ||
    sessions.data?.[0]?.id ||
    "";
  const cols = useFetch<AssessmentColumn[]>(
    sid ? `/results/components?sessionId=${sid}` : null,
  );
  const [f, setF] = useState({ name: "", kind: "ca", maxScore: "" });
  const add = useAction();
  const tpl = useAction();
  const total = cols.data?.reduce((s, c) => s + c.maxScore, 0) ?? 0;
  async function create() {
    if (
      await add.run(() =>
        api("/results/components", {
          body: {
            sessionId: sid,
            name: f.name,
            kind: f.kind,
            maxScore: Number(f.maxScore),
          },
        }),
      )
    ) {
      setF({ name: "", kind: "ca", maxScore: "" });
      cols.reload();
    }
  }
  return (
    <Card title={t("admin:x.assessment_columns")}>
      <p className="mb-4 text-sm text-muted">
        {t("admin:x.these_are_the_columns_teachers_fill_in_for")}
      </p>
      <div className="max-w-xs">
        <Select
          label={t("admin:x.session")}
          value={sid}
          onChange={(e) => setPicked(e.target.value)}
        >
          {sessions.data?.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </Select>
      </div>
      <div className="mt-4">
        <DataState loading={cols.loading && !cols.data} error={cols.error}>
          {cols.data?.length ? (
            <>
              <Table>
                <thead>
                  <tr>
                    <Th>{t("admin:x.name")}</Th>
                    <Th>{t("admin:x.type")}</Th>
                    <Th>{t("admin:x.out_of")}</Th>
                    <Th />
                  </tr>
                </thead>
                <tbody>
                  {cols.data.map((c) => (
                    <ColumnRow
                      key={`${c.id}-${c.name}-${c.maxScore}`}
                      c={c}
                      reload={cols.reload}
                    />
                  ))}
                </tbody>
              </Table>
              <p className="mt-2 font-medium">
                {t("admin:x.total_per_subject_total_marks", { total })}
              </p>
            </>
          ) : (
            <div className="space-y-3">
              <Empty>{t("admin:x.no_assessment_columns_for_this_session_yet")}</Empty>
              <SmallButton
                onClick={async () => {
                  if (
                    await tpl.run(() =>
                      api("/results/components/template", {
                        body: { sessionId: sid },
                      }),
                    )
                  )
                    cols.reload();
                }}
                disabled={tpl.busy || !sid}
              >
                {t("admin:x.use_a_common_layout_ca_1_20_ca_2_20_exam_60")}
              </SmallButton>
              {tpl.error && <Alert tone="error">{tpl.error}</Alert>}
            </div>
          )}
        </DataState>
      </div>
      {!!cols.data?.length && (
        <div className="mt-5 grid gap-4 border-t border-line pt-5 sm:grid-cols-4">
          <Field
            label={t("admin:x.new_column")}
            placeholder={t("admin:x.for_example_project")}
            value={f.name}
            error={add.fields.name}
            onChange={(e) => setF({ ...f, name: e.target.value })}
          />
          <Select
            label={t("admin:x.type")}
            value={f.kind}
            onChange={(e) => setF({ ...f, kind: e.target.value })}
          >
            <option value="ca">{t("admin:x.test_continuous_assessment")}</option>
            <option value="exam">{t("admin:x.exam")}</option>
          </Select>
          <Field
            label={t("admin:x.out_of")}
            inputMode="decimal"
            value={f.maxScore}
            error={add.fields.maxScore}
            onChange={(e) => setF({ ...f, maxScore: e.target.value })}
          />
          <div className="flex items-end">
            <Button
              onClick={create}
              loading={add.busy}
              disabled={!f.name.trim() || !(Number(f.maxScore) > 0)}
            >
              {t("admin:x.add_column")}
            </Button>
          </div>
          {add.error && !Object.keys(add.fields).length && (
            <div className="sm:col-span-4">
              <Alert tone="error">{add.error}</Alert>
            </div>
          )}
        </div>
      )}
    </Card>
  );
}

export default function Grading() {
  const { t } = useTranslation("admin");
  return (
    <>
      <PageHeader
        title={t("screens.gradingTitle")}
        intro={t("screens.gradingIntro")}
      />
      <div className="space-y-6">
        <Columns />
        <Scale />
      </div>
    </>
  );
}
