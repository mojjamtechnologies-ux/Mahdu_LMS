import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Alert, Badge, Button, Card, DataState, Empty, Field, PageHeader, Select, SmallButton, TextArea } from '../../components/ui';
import { api } from '../../lib/api';
import { fmtDate } from '../../lib/format';
import { useAction, useFetch } from '../../lib/useFetch';
import { useTranslation } from "react-i18next";
import i18n from "../../i18n";
import { tl } from "../../i18n";

interface Req { id: string; kind: 'relationship' | 'remove' | 'add'; status: string; studentName: string | null; proposedRelationship: string | null; childName: string | null; note: string; decisionNote: string | null; createdAt: string }
interface Family {
  contact: { firstName: string; lastName: string; email: string; phone: string | null; address: string | null };
  children: { studentId: string; name: string; relationship: string; isPrimary: boolean; className: string | null }[]; requests: Req[];
}
const REL = ['mother', 'father', 'guardian', 'other'];
const KIND = { get relationship() { return i18n.t("parent:x.correct_a_relationship"); }, get remove() { return i18n.t("parent:x.remove_a_child"); }, get add() { return i18n.t("parent:x.add_a_child"); } } as const;
const tone = (s: string) => (s === 'approved' ? 'good' : s === 'pending' ? 'warn' : undefined);

export default function ParentAccount() {
  const { t } = useTranslation();
  const d = useFetch<Family>('/family/me');
  const save = useAction(); const send = useAction(); const other = useAction();
  const [phone, setPhone] = useState(''); const [address, setAddress] = useState(''); const [saved, setSaved] = useState(false);
  const [kind, setKind] = useState<'relationship' | 'remove' | 'add'>('relationship');
  const [studentId, setStudentId] = useState(''); const [rel, setRel] = useState('mother'); const [childName, setChildName] = useState(''); const [adm, setAdm] = useState(''); const [note, setNote] = useState('');
  useEffect(() => { if (d.data) { setPhone(d.data.contact.phone ?? ''); setAddress(d.data.contact.address ?? ''); } }, [d.data]);

  const saveContact = async () => { setSaved(false); if (await save.run(() => api('/family/me/contact', { method: 'PATCH', body: { phone, address } }))) { setSaved(true); d.reload(); } };
  const submit = async () => {
    const body = kind === 'add' ? { kind, childName: childName || undefined, admissionNumber: adm || undefined, proposedRelationship: rel, note }
      : { kind, studentId, proposedRelationship: kind === 'relationship' ? rel : undefined, note };
    if (await send.run(() => api('/family/me/requests', { body }))) { setNote(''); setChildName(''); setAdm(''); d.reload(); }
  };
  const cancel = async (id: string) => { if (await other.run(() => api(`/family/me/requests/${id}/cancel`, { body: {} }))) d.reload(); };

  return (
    <>
      <PageHeader title={t("parent:x.my_account")} intro={t("parent:x.your_contact_details_the_children_linked_to_you")} />
      <p className="mb-5 rounded-lg border border-line bg-surface px-4 py-3 text-sm"><Link className="font-medium text-brand-700 underline" to="/parent/profile">{t("parent:x.my_profile")}</Link>{t("parent:x.change_your_photograph_language_and_theme")}</p>
      <DataState loading={d.loading} error={d.error}>
        {d.data && (
          <div className="space-y-6">
            <Card title={t("parent:x.contact_details")}>
              <div className="space-y-3">
                {save.error && <Alert tone="error">{save.error}</Alert>}{saved && <Alert tone="success">{t("parent:x.saved")}</Alert>}
                <p className="text-sm text-muted">{t("parent:x.firstname_lastname_email_to_change_your_name_or", { firstName: d.data.contact.firstName, lastName: d.data.contact.lastName, email: d.data.contact.email })}</p>
                <Field label={t("parent:x.phone_number")} value={phone} maxLength={30} onChange={(e) => setPhone(e.target.value)} />
                <TextArea label={t("parent:x.home_address")} rows={3} maxLength={300} value={address} onChange={(e) => setAddress(e.target.value)} />
                <Button onClick={saveContact} loading={save.busy}>{t("parent:x.save_details")}</Button>
              </div>
            </Card>

            <Card title={t("parent:x.children_linked_to_you")}>
              {d.data.children.length === 0 ? <Empty>{t("parent:x.no_children_are_linked_yet")}</Empty> : (
                <ul className="space-y-1 text-sm">{d.data.children.map((c) => <li key={c.studentId}><b>{c.name}</b> · {tl(c.relationship, "parent")}{c.isPrimary ? t("parent:x.primary_contact") : ''}{c.className ? ` · ${c.className}` : ''}</li>)}</ul>
              )}
              <p className="mt-2 text-xs text-muted">{t("parent:x.only_the_school_can_change_these_links_if")}</p>
            </Card>

            <Card title={t("parent:x.ask_the_school_to_correct_a_link")}>
              <div className="space-y-3">
                {send.error && <Alert tone="error">{send.error}</Alert>}
                <Select label={t("parent:x.what_do_you_need")} value={kind} onChange={(e) => setKind(e.target.value as typeof kind)}>{(Object.keys(KIND) as (keyof typeof KIND)[]).map((k) => <option key={k} value={k}>{KIND[k]}</option>)}</Select>
                {kind !== 'add' ? (
                  <Select label={t("parent:x.which_child")} value={studentId} onChange={(e) => setStudentId(e.target.value)}><option value="">{t("parent:x.choose")}</option>{d.data.children.map((c) => <option key={c.studentId} value={c.studentId}>{c.name}</option>)}</Select>
                ) : (
                  <><Field label={t("parent:x.child_s_full_name")} value={childName} maxLength={120} onChange={(e) => setChildName(e.target.value)} /><Field label={t("parent:x.admission_number_if_you_know_it")} value={adm} maxLength={40} onChange={(e) => setAdm(e.target.value)} /></>
                )}
                {kind !== 'remove' && <Select label={kind === 'add' ? t("parent:x.your_relationship_to_the_child") : t("parent:x.the_correct_relationship")} value={rel} onChange={(e) => setRel(e.target.value)}>{REL.map((r) => <option key={r} value={r}>{tl(r, "parent")}</option>)}</Select>}
                <TextArea label={t("parent:x.what_should_change_and_why")} rows={4} maxLength={1000} value={note} onChange={(e) => setNote(e.target.value)} />
                <Button onClick={submit} loading={send.busy} disabled={!note.trim() || (kind !== 'add' && !studentId) || (kind === 'add' && !childName.trim() && !adm.trim())}>{t("parent:x.send_request")}</Button>
              </div>
            </Card>

            <Card title={t("parent:x.your_requests")}>
              {other.error && <Alert tone="error">{other.error}</Alert>}
              {d.data.requests.length === 0 ? <Empty>{t("parent:x.you_have_not_sent_any_requests")}</Empty> : (
                <ul className="space-y-3 text-sm">{d.data.requests.map((r) => (
                  <li key={r.id} className="rounded-lg border border-line p-3">
                    <div className="flex flex-wrap items-center justify-between gap-2"><b>{KIND[r.kind]}{r.studentName ? `: ${r.studentName}` : r.childName ? `: ${r.childName}` : ''}</b><Badge tone={tone(r.status)}>{tl(r.status, "parent")}</Badge></div>
                    <p className="mt-1 text-muted">{fmtDate(r.createdAt)} · {r.note}</p>
                    {r.decisionNote && <p className="mt-1">{t("parent:x.school_s_reply_decisionnote", { decisionNote: r.decisionNote })}</p>}
                    {r.status === 'pending' && <div className="mt-2"><SmallButton onClick={() => cancel(r.id)}>{t("parent:x.cancel_request")}</SmallButton></div>}
                  </li>
                ))}</ul>
              )}
            </Card>
            <p className="text-sm"><Link className="text-brand-700 underline" to="/parent/preferences">{t("parent:x.choose_which_notifications_you_receive")}</Link></p>
          </div>
        )}
      </DataState>
    </>
  );
}
