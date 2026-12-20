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
  Table,
  Td,
  TextArea,
  Th,
} from "../../../components/ui";
import { api } from "../../../lib/api";
import { fmtDate, fmtDateTime } from "../../../lib/format";
import type { Paged, SchoolClass } from "../../../lib/types";
import { useAction, useFetch } from "../../../lib/useFetch";
import { useTranslation } from "react-i18next";
import i18n from "../../../i18n";
import { tl } from "../../../i18n";

interface App {
  id: string;
  reference: string;
  applicantName: string;
  applyingFor: string;
  status: string;
  statusLabel: string;
  guardianName: string;
  guardianEmail: string;
  guardianPhone: string;
  submittedAt: string;
  emailStatus: string | null;
  dateOfBirth?: string;
  previousSchool?: string | null;
  address?: string | null;
  message?: string | null;
  convertedStudentId?: string | null;
  publicNote?: string | null;
  adminNote?: string | null;
  consentAt?: string;
}
const STATUSES: [string, string][] = [
  ["received", "Received"],
  ["under_review", "Under review"],
  ["interview", "Invited for an interview"],
  ["offered", "Offer made"],
  ["declined", "Not successful"],
  ["withdrawn", "Withdrawn"],
];
const TONE: Record<string, "warn" | "neutral" | "good" | "bad"> = {
  received: "warn",
  under_review: "neutral",
  interview: "neutral",
  offered: "good",
  declined: "bad",
  withdrawn: "neutral",
};
const EMAIL: Record<string, string> = {
  get accepted() { return i18n.t("admin:x.email_accepted_by_the_email_service_not_proof"); },
  get not_sent() { return i18n.t("admin:x.no_email_was_sent_no_email_service_is_set_up"); },
  get failed() { return i18n.t("admin:x.the_email_service_refused_the_email"); },
};

function Convert({ a, onDone }: { a: App; onDone: () => void }) {
  const { t } = useTranslation();
  const classes = useFetch<SchoolClass[]>("/academic/classes");
  const fits =
    classes.data?.filter((c) => c.name.startsWith(a.applyingFor)) ?? [];
  const [email, setEmail] = useState("");
  const [adm, setAdm] = useState("");
  const [classId, setClassId] = useState("");
  const [parent, setParent] = useState(true);
  const act = useAction();
  const [msg, setMsg] = useState("");
  async function go() {
    setMsg("");
    let r: { parent: string; studentEmailAccepted: boolean } | undefined;
    if (
      await act.run(async () => {
        r = await api("/admin/site/applications/" + a.id + "/convert", {
          body: {
            email,
            admissionNumber: adm,
            ...(classId ? { classId } : {}),
            createParent: parent,
          },
        });
      })
    ) {
      setMsg(
        [
          t("admin:x.name_is_now_a_student", { name: a.applicantName }),
          r!.parent === "created"
            ? t("admin:x.a_guardian_account_was_created_and_linked")
            : r!.parent === "linked"
              ? t("admin:x.linked_to_the_guardian_s_existing_account")
              : r!.parent === "email_belongs_to_other_role"
                ? t("admin:x.the_guardian_s_email_already_belongs_to_a_non")
                : t("admin:x.no_guardian_account_was_created_link_one_under"),
          r!.studentEmailAccepted
            ? t("admin:x.activation_emails_were_accepted_by_the_email")
            : t("admin:x.activation_emails_were_not_sent_no_email"),
        ].join(" "),
      );
      onDone();
    }
  }
  return (
    <div className="border-t border-line pt-5 lg:max-w-xl">
      <h3 className="mb-1 font-semibold">{t("admin:x.make_this_applicant_a_student")}</h3>
      <p className="mb-3 text-sm text-muted">
        {t("admin:x.creates_the_student_account_from_this")}
      </p>
      <div className="grid gap-4">
        <Field
          label={t("admin:x.student_s_own_email_address")}
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          hint={t("admin:x.every_account_needs_its_own_address_different")}
        />
        <Field
          label={t("admin:x.admission_number")}
          value={adm}
          onChange={(e) => setAdm(e.target.value)}
        />
        <Select
          label={t("admin:x.class_optional")}
          value={classId}
          onChange={(e) => setClassId(e.target.value)}
        >
          <option value="">{t("admin:x.do_not_place_in_a_class_yet")}</option>
          {fits.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </Select>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={parent}
            onChange={(e) => setParent(e.target.checked)}
          />{" "}{t("admin:x.create_a_guardian_account_for_guardianname", { guardianName: a.guardianName, guardianEmail: a.guardianEmail })}
        </label>
        {act.error && <Alert tone="error">{act.error}</Alert>}
        {msg && <Alert tone="success">{msg}</Alert>}
        <div className="max-w-xs">
          <Button onClick={go} loading={act.busy} disabled={!email || !adm}>
            {t("admin:x.create_student_account")}
          </Button>
        </div>
      </div>
    </div>
  );
}

function Detail({ id, onSaved }: { id: string; onSaved: () => void }) {
  const { t } = useTranslation();
  const d = useFetch<App>(`/admin/site/applications/${id}`);
  const [status, setStatus] = useState("");
  const [pub, setPub] = useState("");
  const [priv, setPriv] = useState("");
  const act = useAction();
  const [msg, setMsg] = useState("");
  useEffect(() => {
    if (d.data) {
      setStatus(d.data.status);
      setPub(d.data.publicNote ?? "");
      setPriv(d.data.adminNote ?? "");
    }
  }, [d.data]); // keep the "saved" message on screen after the reload
  async function save() {
    setMsg("");
    if (
      await act.run(() =>
        api(`/admin/site/applications/${id}/status`, {
          method: "PATCH",
          body: { status, publicNote: pub, adminNote: priv },
        }),
      )
    ) {
      setMsg(
        status !== d.data?.status
          ? t("admin:x.saved_the_guardian_was_emailed_about_the_change")
          : t("admin:x.saved"),
      );
      d.reload();
      onSaved();
    }
  }
  const a = d.data;
  return (
    <Card title={a ? `${a.applicantName} · ${a.reference}` : t("admin:x.application")}>
      <DataState loading={d.loading && !a} error={d.error}>
        {a && (
          <div className="space-y-5">
            <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-muted">{t("admin:x.applying_for")}</dt>
                <dd className="font-medium">{a.applyingFor}</dd>
              </div>
              <div>
                <dt className="text-muted">{t("admin:x.date_of_birth")}</dt>
                <dd className="font-medium">
                  {fmtDate(a.dateOfBirth ?? null)}
                </dd>
              </div>
              <div>
                <dt className="text-muted">{t("admin:x.parent_or_guardian")}</dt>
                <dd className="font-medium">{a.guardianName}</dd>
              </div>
              <div>
                <dt className="text-muted">{t("admin:x.phone")}</dt>
                <dd className="font-medium">
                  <a
                    className="underline"
                    href={`tel:${a.guardianPhone.replace(/\s/g, "")}`}
                  >
                    {a.guardianPhone}
                  </a>
                </dd>
              </div>
              <div>
                <dt className="text-muted">{t("admin:x.email")}</dt>
                <dd className="break-all font-medium">
                  <a className="underline" href={`mailto:${a.guardianEmail}`}>
                    {a.guardianEmail}
                  </a>
                </dd>
              </div>
              <div>
                <dt className="text-muted">{t("admin:x.previous_school")}</dt>
                <dd className="font-medium">{a.previousSchool || "-"}</dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-muted">{t("admin:x.home_address")}</dt>
                <dd className="font-medium">{a.address || "-"}</dd>
              </div>
              {a.message && (
                <div className="sm:col-span-2">
                  <dt className="text-muted">{t("admin:x.message")}</dt>
                  <dd className="whitespace-pre-line">{a.message}</dd>
                </div>
              )}
              <div className="sm:col-span-2 text-muted">
                {t("admin:x.submitted_datetime_guardian_agreed_to_the", { dateTime: fmtDateTime(a.submittedAt) })}{" "} {fmtDateTime(a.consentAt ?? null)}
              </div>
            </dl>
            <div className="grid gap-4 border-t border-line pt-5 lg:max-w-xl">
              <Select
                label={t("admin:x.status")}
                value={status}
                onChange={(e) => setStatus(e.target.value)}
              >
                {STATUSES.map(([k, l]) => (
                  <option key={k} value={k}>
                    {tl(l, "admin")}
                  </option>
                ))}
              </Select>
              <TextArea
                label={t("admin:x.note_the_family_will_see_optional")}
                rows={3}
                value={pub}
                onChange={(e) => setPub(e.target.value)}
                hint={t("admin:x.shown_on_the_status_page_and_in_the_email_for")}
              />
              <TextArea
                label={t("admin:x.private_note_only_administrators_see_this")}
                rows={3}
                value={priv}
                onChange={(e) => setPriv(e.target.value)}
              />
              {a.emailStatus && (
                <p className="text-sm text-muted">
                  {t("admin:x.last_email_to_the_guardian")}{" "}
                  {EMAIL[a.emailStatus] ?? a.emailStatus}
                </p>
              )}
              {act.error && <Alert tone="error">{act.error}</Alert>}
              {msg && <Alert tone="success">{msg}</Alert>}
              <div className="max-w-xs">
                <Button onClick={save} loading={act.busy}>
                  {t("admin:x.save")}
                </Button>
              </div>
            </div>
            {a.convertedStudentId ? (
              <p className="border-t border-line pt-5 text-sm">
                <Badge tone="good">{t("admin:x.already_a_student")}</Badge> {" "}{t("admin:x.this_applicant_has_been_made_a_student_find")}
              </p>
            ) : a.status === "offered" ? (
              <Convert
                a={a}
                onDone={() => {
                  d.reload();
                  onSaved();
                }}
              />
            ) : (
              <p className="border-t border-line pt-5 text-sm text-muted">
                {t("admin:x.to_create_a_student_account_from_this")}
              </p>
            )}
          </div>
        )}
      </DataState>
    </Card>
  );
}

export default function Applications() {
  const { t } = useTranslation("admin");
  const [status, setStatus] = useState("");
  const [q, setQ] = useState("");
  const [open, setOpen] = useState("");
  const list = useFetch<Paged<App>>(
    `/admin/site/applications?pageSize=100${status ? `&status=${status}` : ""}${q.trim() ? `&q=${encodeURIComponent(q.trim())}` : ""}`,
  );
  return (
    <>
      <PageHeader
        title={t("portal.applications")}
        intro={t("portal.applicationsIntro")}
      />
      <Card>
        <div className="mb-4 grid gap-3 sm:grid-cols-3">
          <Field
            label={t("Search")}
            placeholder={t("Name, reference or email")}
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
          <Select
            label={t("Status")}
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          >
            <option value="">{t("Any status")}</option>
            {STATUSES.map(([k, l]) => (
              <option key={k} value={k}>
                {tl(l, "admin")}
              </option>
            ))}
          </Select>
        </div>
        <DataState loading={list.loading && !list.data} error={list.error}>
          {list.data?.items.length ? (
            <Table>
              <thead>
                <tr>
                  <Th>{t("Applicant")}</Th>
                  <Th>{t("For")}</Th>
                  <Th>{t("Status")}</Th>
                  <Th>{t("Received")}</Th>
                  <Th />
                </tr>
              </thead>
              <tbody>
                {list.data.items.map((a) => (
                  <tr key={a.id} className={open === a.id ? "bg-brand-50" : ""}>
                    <Td>
                      <div className="font-medium">{a.applicantName}</div>
                      <div className="text-muted">{a.reference}</div>
                    </Td>
                    <Td>{a.applyingFor}</Td>
                    <Td>
                      <Badge tone={TONE[a.status]}>{a.statusLabel}</Badge>
                    </Td>
                    <Td>{fmtDate(a.submittedAt.slice(0, 10))}</Td>
                    <Td className="text-right">
                      <button
                        className="font-medium text-brand-700 underline"
                        onClick={() => setOpen(a.id)}
                      >
                        {t("Open")}
                      </button>
                    </Td>
                  </tr>
                ))}
              </tbody>
            </Table>
          ) : (
            <Empty>
              {t(
                "No applications yet. They appear here when families apply on the website.",
              )}
            </Empty>
          )}
        </DataState>
      </Card>
      {open && (
        <div className="mt-6">
          <Detail key={open} id={open} onSaved={list.reload} />
        </div>
      )}
    </>
  );
}
