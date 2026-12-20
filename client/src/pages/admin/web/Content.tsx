import { useEffect, useState } from "react";
import {
  Alert,
  Badge,
  Button,
  Card,
  DataState,
  Field,
  PageHeader,
  SmallButton,
  TextArea,
} from "../../../components/ui";
import { api } from "../../../lib/api";
import { useAction, useFetch } from "../../../lib/useFetch";
import { useTranslation } from "react-i18next";
import i18n from "../../../i18n";

type F =
  | { key: string; label: string; kind: "text" | "email"; hint?: string }
  | {
      key: string;
      label: string;
      kind: "textarea";
      rows?: number;
      hint?: string;
    }
  | {
      key: string;
      label: string;
      kind: "titled" | "lines" | "leaders";
      hint?: string;
    };
const SECTIONS: { id: string; label: string; intro?: string; fields: F[] }[] = [
  {
    id: "contact",
    get label() { return i18n.t("admin:x.contact_details"); },
    get intro() { return i18n.t("admin:x.only_details_you_enter_here_are_shown_to_the"); },
    fields: [
      { key: "phone", get label() { return i18n.t("admin:x.phone_number"); }, kind: "text" },
      { key: "whatsapp", get label() { return i18n.t("admin:x.whatsapp_number"); }, kind: "text" },
      { key: "email", get label() { return i18n.t("admin:x.school_email_address"); }, kind: "email" },
      {
        key: "officeHours",
        get label() { return i18n.t("admin:x.office_hours"); },
        kind: "text",
        get hint() { return i18n.t("admin:x.for_example_monday_to_friday_8am_to_3pm"); },
      },
      {
        key: "mapQuery",
        get label() { return i18n.t("admin:x.map_search_text"); },
        kind: "text",
        get hint() { return i18n.t("admin:x.the_contact_page_map_searches_for_this_text"); },
      },
    ],
  },
  {
    id: "home",
    get label() { return i18n.t("admin:x.home_page"); },
    fields: [
      { key: "heroTitle", get label() { return i18n.t("admin:x.headline"); }, kind: "text" },
      {
        key: "heroSubtitle",
        get label() { return i18n.t("admin:x.welcome_line_under_the_headline"); },
        kind: "textarea",
        rows: 2,
      },
      { key: "intro", get label() { return i18n.t("admin:x.introduction"); }, kind: "textarea", rows: 4 },
      { key: "highlights", get label() { return i18n.t("admin:x.highlights_up_to_6"); }, kind: "titled" },
    ],
  },
  {
    id: "about",
    get label() { return i18n.t("admin:x.about_us"); },
    fields: [
      {
        key: "overview",
        get label() { return i18n.t("admin:x.overview_and_history"); },
        kind: "textarea",
        rows: 6,
      },
      { key: "mission", get label() { return i18n.t("admin:x.mission"); }, kind: "textarea", rows: 3 },
      { key: "vision", get label() { return i18n.t("admin:x.vision"); }, kind: "textarea", rows: 3 },
      {
        key: "philosophy",
        get label() { return i18n.t("admin:x.educational_philosophy"); },
        kind: "textarea",
        rows: 5,
      },
      { key: "values", get label() { return i18n.t("admin:x.values_up_to_10"); }, kind: "titled" },
      { key: "leadership", get label() { return i18n.t("admin:x.leadership_up_to_12"); }, kind: "leaders" },
    ],
  },
  {
    id: "academics",
    get label() { return i18n.t("admin:x.academics"); },
    get intro() { return i18n.t("admin:x.the_list_of_subjects_for_each_class_is_taken"); },
    fields: [
      { key: "intro", get label() { return i18n.t("admin:x.introduction"); }, kind: "textarea", rows: 3 },
      { key: "curriculum", get label() { return i18n.t("admin:x.curriculum"); }, kind: "textarea", rows: 6 },
      {
        key: "programmes",
        get label() { return i18n.t("admin:x.programmes_and_extra_support"); },
        kind: "textarea",
        rows: 6,
      },
    ],
  },
  {
    id: "admissions",
    get label() { return i18n.t("admin:x.admissions"); },
    fields: [
      {
        key: "openNote",
        get label() { return i18n.t("admin:x.admission_status_note"); },
        kind: "textarea",
        rows: 2,
        get hint() { return i18n.t("admin:x.for_example_whether_admissions_for_the_next"); },
      },
      { key: "intro", get label() { return i18n.t("admin:x.how_admission_works"); }, kind: "textarea", rows: 5 },
      {
        key: "requirements",
        get label() { return i18n.t("admin:x.requirements_one_per_line"); },
        kind: "lines",
      },
      {
        key: "process",
        get label() { return i18n.t("admin:x.what_happens_after_applying"); },
        kind: "textarea",
        rows: 5,
      },
    ],
  },
];
const isPh = (v: unknown): boolean =>
  typeof v === "string"
    ? v.includes("[Placeholder]")
    : Array.isArray(v)
      ? v.some(isPh)
      : v && typeof v === "object"
        ? Object.values(v).some(isPh)
        : false;

export default function Content() {
  const { t } = useTranslation("admin");
  const data = useFetch<{
    content: Record<string, any>;
    placeholders: { section: string; field: string }[];
  }>("/admin/site/content");
  const [tab, setTab] = useState("contact");
  const [draft, setDraft] = useState<Record<string, any>>({});
  const save = useAction();
  const [msg, setMsg] = useState("");
  useEffect(() => {
    if (data.data) setDraft(structuredClone(data.data.content));
  }, [data.data]);
  const sec = SECTIONS.find((s) => s.id === tab)!;
  const v = draft[tab] ?? {};
  const set = (key: string, val: unknown) => {
    setMsg("");
    setDraft({ ...draft, [tab]: { ...v, [key]: val } });
  };
  const left = data.data?.placeholders ?? [];

  async function submit() {
    setMsg("");
    if (
      await save.run(() =>
        api(`/admin/site/content/${tab}`, { method: "PUT", body: v }),
      )
    ) {
      setMsg(t("admin:x.saved_the_public_website_now_shows_this"));
      data.reload();
    }
  }

  return (
    <>
      <PageHeader
        title={t("portal.websiteContent")}
        intro={t("portal.websiteContentIntro")}
      />
      <DataState loading={data.loading && !data.data} error={data.error}>
        <div className="mb-6">
          <Card title={t("admin:x.before_you_launch")}>
            {left.length ? (
              <>
                <p>
                  {t("admin:x.pieces_of_text_still_say", { count: left.length })}{" "} <strong>{t("admin:x.placeholder")}</strong>{t("admin:x.visitors_will_see_these_words_until_you_replace")}
                </p>
                <p className="mt-2 text-sm text-muted">
                  {t("admin:x.still_to_fill_in")}{" "}
                  {[
                    ...new Set(
                      left.map(
                        (p) =>
                          SECTIONS.find((s) => s.id === p.section)?.label ??
                          p.section,
                      ),
                    ),
                  ].join(", ")}
                  .
                </p>
              </>
            ) : (
              <p className="text-brand-700">
                {t("admin:x.every_page_has_real_text_well_done")}
              </p>
            )}
            {!(draft.contact?.phone || draft.contact?.email) && (
              <p className="mt-2 text-sm text-muted">
                {t("admin:x.no_phone_number_or_email_is_shown_on_the")}
              </p>
            )}
          </Card>
        </div>
        <div
          role="tablist"
          aria-label={t("admin:x.website_sections")}
          className="mb-4 flex flex-wrap gap-2"
        >
          {SECTIONS.map((s) => (
            <button
              key={s.id}
              role="tab"
              aria-selected={tab === s.id}
              onClick={() => {
                setTab(s.id);
                setMsg("");
                save.clear();
              }}
              className={`rounded-full border px-4 py-1.5 text-sm font-medium ${tab === s.id ? "border-brand-500 bg-brand-500 text-white" : "border-line bg-white hover:bg-brand-50"}`}
            >
              {s.label}
              {s.id !== "contact" && left.some((p) => p.section === s.id) && (
                <span
                  className="ml-1.5 inline-block h-2 w-2 rounded-full bg-gold-400"
                  aria-label={t("admin:x.has_placeholders")}
                />
              )}
            </button>
          ))}
        </div>
        <Card title={sec.label}>
          {sec.intro && <p className="mb-4 text-sm text-muted">{sec.intro}</p>}
          <div className="grid gap-5 lg:max-w-3xl">
            {sec.fields.map((f) => {
              const val = v[f.key];
              const ph = isPh(val);
              const hint = (f as any).hint as string | undefined;
              const tag = ph ? (
                <Badge tone="warn">{t("admin:x.still_a_placeholder")}</Badge>
              ) : null;
              if (f.kind === "text" || f.kind === "email")
                return (
                  <div key={f.key}>
                    <Field
                      label={f.label}
                      type={f.kind === "email" ? "email" : "text"}
                      value={val ?? ""}
                      hint={hint}
                      onChange={(e) => set(f.key, e.target.value)}
                    />
                    {tag}
                  </div>
                );
              if (f.kind === "textarea")
                return (
                  <div key={f.key}>
                    <TextArea
                      label={f.label}
                      rows={f.rows ?? 4}
                      value={val ?? ""}
                      hint={hint}
                      onChange={(e) => set(f.key, e.target.value)}
                    />
                    {tag}
                  </div>
                );
              const list: any[] = val ?? [];
              const upd = (i: number, patch: object) =>
                set(
                  f.key,
                  list.map((x, j) => (j === i ? { ...x, ...patch } : x)),
                );
              const del = (i: number) =>
                set(
                  f.key,
                  list.filter((_, j) => j !== i),
                );
              return (
                <fieldset key={f.key} className="space-y-3">
                  <legend className="mb-1 font-medium">
                    {f.label} {tag}
                  </legend>
                  {f.kind === "lines" &&
                    list.map((x, i) => (
                      <div key={i} className="flex gap-2">
                        <div className="flex-1">
                          <Field
                            label={t("admin:x.item_n", { n: i + 1 })}
                            value={x}
                            onChange={(e) =>
                              set(
                                f.key,
                                list.map((y, j) =>
                                  j === i ? e.target.value : y,
                                ),
                              )
                            }
                          />
                        </div>
                        <div className="self-end pb-1">
                          <SmallButton
                            type="button"
                            tone="danger"
                            onClick={() => del(i)}
                          >
                            {t("admin:x.remove")}
                          </SmallButton>
                        </div>
                      </div>
                    ))}
                  {f.kind === "titled" &&
                    list.map((x, i) => (
                      <div
                        key={i}
                        className="space-y-2 rounded-lg border border-line p-3"
                      >
                        <Field
                          label={t("admin:x.title_n", { n: i + 1 })}
                          value={x.title}
                          onChange={(e) => upd(i, { title: e.target.value })}
                        />
                        <TextArea
                          label={t("admin:x.text")}
                          rows={2}
                          value={x.text}
                          onChange={(e) => upd(i, { text: e.target.value })}
                        />
                        <SmallButton
                          type="button"
                          tone="danger"
                          onClick={() => del(i)}
                        >
                          {t("admin:x.remove")}
                        </SmallButton>
                      </div>
                    ))}
                  {f.kind === "leaders" &&
                    list.map((x, i) => (
                      <div
                        key={i}
                        className="space-y-2 rounded-lg border border-line p-3"
                      >
                        <div className="grid gap-3 sm:grid-cols-2">
                          <Field
                            label={t("admin:x.name")}
                            value={x.name}
                            onChange={(e) => upd(i, { name: e.target.value })}
                          />
                          <Field
                            label={t("admin:x.role")}
                            value={x.role}
                            onChange={(e) => upd(i, { role: e.target.value })}
                          />
                        </div>
                        <TextArea
                          label={t("admin:x.short_biography")}
                          rows={3}
                          value={x.bio}
                          onChange={(e) => upd(i, { bio: e.target.value })}
                        />
                        <SmallButton
                          type="button"
                          tone="danger"
                          onClick={() => del(i)}
                        >
                          {t("admin:x.remove")}
                        </SmallButton>
                      </div>
                    ))}
                  <SmallButton
                    type="button"
                    onClick={() =>
                      set(f.key, [
                        ...list,
                        f.kind === "lines"
                          ? ""
                          : f.kind === "titled"
                            ? { title: "", text: "" }
                            : { name: "", role: "", bio: "" },
                      ])
                    }
                  >
                    {t("admin:x.add_another")}
                  </SmallButton>
                </fieldset>
              );
            })}
          </div>
          {save.error && (
            <div className="mt-5">
              <Alert tone="error">
                {save.error}
                {save.fields && Object.keys(save.fields).length > 0 && (
                  <ul className="mt-1 list-disc pl-5">
                    {Object.entries(save.fields).map(([k, m]) => (
                      <li key={k}>
                        {k}: {m}
                      </li>
                    ))}
                  </ul>
                )}
              </Alert>
            </div>
          )}
          {msg && (
            <div className="mt-5">
              <Alert tone="success">{msg}</Alert>
            </div>
          )}
          <div className="mt-5 max-w-xs">
            <Button onClick={submit} loading={save.busy}>
              {t("admin:x.save_tolowercase", { section: sec.label.toLowerCase() })}
            </Button>
          </div>
        </Card>
      </DataState>
    </>
  );
}
