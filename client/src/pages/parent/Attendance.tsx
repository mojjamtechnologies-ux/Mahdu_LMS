import { useState, type FormEvent } from 'react';
import { Alert, Badge, Button, Card, DataState, Empty, PageHeader, Select, SmallButton, Table, Td, TextArea, Th } from '../../components/ui';
import { api } from '../../lib/api';
import type { Child, Session, Term } from '../../lib/types';
import { useAction, useFetch } from '../../lib/useFetch';
import { useTranslation } from "react-i18next";

interface Explanation { id: string; status: 'pending' | 'accepted' | 'declined'; reason: string; reviewNote: string | null }
interface Day { date: string; status: 'late' | 'absent'; explanation: Explanation | null }
interface Summary { opened: number; present: number; onTime: number; late: number; absent: number; excused: number; unexplainedAbsent: number; percentPresent: number | null }
const fmt = (d: string) => new Date(d + 'T12:00:00').toLocaleDateString('en-NG', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });

function Stat({ label, value, hint }: { label: string; value: string | number; hint?: string }) {
  return <div className="rounded-xl border border-line bg-white p-4"><p className="text-xs uppercase tracking-wide text-muted">{label}</p><p className="mt-1 text-2xl font-semibold">{value}</p>{hint && <p className="text-xs text-muted">{hint}</p>}</div>;
}

function ChildAttendance({ child, termId }: { child: Child; termId: string }) {
  const { t } = useTranslation();
  const data = useFetch<{ summary: Summary; days: Day[] }>(`/parents/me/children/${child.id}/attendance?termId=${termId}`);
  const [open, setOpen] = useState<string | null>(null); const [reason, setReason] = useState(''); const [msg, setMsg] = useState('');
  const act = useAction();

  function start(d: Day) { setMsg(''); act.clear(); setOpen(d.date); setReason(d.explanation?.status === 'pending' ? d.explanation.reason : ''); }
  async function submit(e: FormEvent) {
    e.preventDefault(); setMsg('');
    if (await act.run(() => api(`/parents/me/children/${child.id}/explanations`, { body: { date: open, reason } }))) { setOpen(null); setReason(''); setMsg(t("parent:x.explanation_sent_the_form_teacher_has_been_told")); data.reload(); }
  }

  const s = data.data?.summary; const days = data.data?.days ?? [];
  return (
    <DataState loading={data.loading && !data.data} error={data.error}>
      {s && !s.opened ? <Card><Empty>{t("parent:x.no_attendance_has_been_recorded_for_firstname", { firstName: child.firstName })}</Empty></Card> : s && (
        <div className="space-y-6">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <Stat label={t("parent:x.school_days")} value={s.opened} hint={t("parent:x.register_taken")} />
            <Stat label={t("parent:x.present")} value={s.present} hint={s.late ? t("parent:x.including_late_late", { late: s.late }) : undefined} />
            <Stat label={t("parent:x.late")} value={s.late} />
            <Stat label={t("parent:x.absent")} value={s.absent} hint={s.excused ? t("parent:x.excused_excused", { excused: s.excused }) : undefined} />
            <Stat label={t("parent:x.attendance")} value={s.percentPresent === null ? '-' : `${s.percentPresent}%`} />
          </div>
          {msg && <Alert tone="success">{msg}</Alert>}
          <Card title={t("parent:x.days_missed_or_late")}>
            {days.length ? (
              <Table>
                <thead><tr><Th>{t("parent:x.day")}</Th><Th>{t("parent:x.recorded_as")}</Th><Th>{t("parent:x.reason_you_gave")}</Th><Th /></tr></thead>
                <tbody>
                  {days.map((d) => (
                    <tr key={d.date}>
                      <Td className="whitespace-nowrap font-medium">{fmt(d.date)}</Td>
                      <Td><Badge tone={d.status === 'absent' ? 'bad' : 'warn'}>{d.status === 'absent' ? t("parent:x.absent") : t("parent:x.late")}</Badge></Td>
                      <Td>
                        {!d.explanation && <span className="text-muted">{t("parent:x.no_reason_given_yet")}</span>}
                        {d.explanation && (
                          <div className="space-y-1">
                            <p className="break-words">{d.explanation.reason}</p>
                            {d.explanation.status === 'pending' && <Badge tone="neutral">{t("parent:x.waiting_for_the_school")}</Badge>}
                            {d.explanation.status === 'accepted' && <Badge tone="good">{t("parent:x.accepted")}</Badge>}
                            {d.explanation.status === 'declined' && <Badge tone="bad">{t("parent:x.not_accepted")}</Badge>}
                            {d.explanation.reviewNote && <p className="text-sm text-muted">{t("parent:x.school_s_reply_reviewnote", { reviewNote: d.explanation.reviewNote })}</p>}
                          </div>
                        )}
                      </Td>
                      <Td className="text-right">
                        {(!d.explanation || d.explanation.status === 'pending') && <SmallButton onClick={() => start(d)}>{d.explanation ? t("parent:x.edit") : t("parent:x.explain")}</SmallButton>}
                      </Td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            ) : <Empty>{t("parent:x.firstname_has_no_absences_or_late_arrivals_this", { firstName: child.firstName })}</Empty>}
            {open && (
              <form onSubmit={submit} className="mt-5 space-y-3 border-t border-line pt-5 lg:max-w-xl" noValidate>
                <p className="font-medium">{days.find((x) => x.date === open)?.status === 'late' ? t("parent:x.why_was_firstname_late_on_date", { firstName: child.firstName, date: fmt(open) }) : t("parent:x.why_was_firstname_absent_on_date", { firstName: child.firstName, date: fmt(open) })}</p>
                <TextArea label={t("parent:x.reason")} rows={3} value={reason} error={act.fields.reason} hint={t("parent:x.for_example_he_had_malaria_and_was_at_the")} onChange={(e) => setReason(e.target.value)} />
                {act.error && !act.fields.reason && <Alert tone="error">{act.error}</Alert>}
                <div className="flex flex-wrap gap-3"><div className="w-48"><Button type="submit" loading={act.busy} disabled={reason.trim().length < 3}>{t("parent:x.send_to_the_school")}</Button></div><button type="button" onClick={() => setOpen(null)} className="rounded-lg border border-line px-4 py-2.5 font-medium">{t("parent:x.cancel")}</button></div>
              </form>
            )}
            <p className="mt-4 text-sm text-muted">{t("parent:x.the_school_s_register_is_the_official_record")}</p>
          </Card>
        </div>
      )}
    </DataState>
  );
}

export default function ParentAttendance() {
  const { t } = useTranslation();
  const kids = useFetch<Child[]>('/parents/me/children');
  const sessions = useFetch<Session[]>('/academic/sessions'); const termsQ = useFetch<Term[]>('/academic/terms');
  const terms = [...(termsQ.data ?? [])].sort((a, b) => (b.startDate > a.startDate ? 1 : -1));
  const label = (t: Term) => `${sessions.data?.find((s) => s.id === t.sessionId)?.name ?? ''} · ${t.name}`;
  const [kidPick, setKidPick] = useState(''); const kid = kids.data?.find((k) => k.id === kidPick) ?? kids.data?.[0];
  const [termPick, setTermPick] = useState(''); const tid = termPick || (terms.find((t) => t.isCurrent) ?? terms[0])?.id || '';

  return (
    <>
      <PageHeader title={t("parent:x.attendance")} intro={t("parent:x.your_child_s_daily_attendance_and_a_place_to")} />
      <DataState loading={kids.loading || termsQ.loading} error={kids.error || termsQ.error}>
        {!kids.data?.length ? <Card><Empty>{t("parent:x.no_children_are_linked_to_your_account_yet_2")}</Empty></Card> : !terms.length ? <Card><Empty>{t("parent:x.the_school_has_not_set_up_its_terms_yet")}</Empty></Card> : (
          <>
            <div className="mb-6 grid gap-4 sm:max-w-xl sm:grid-cols-2">
              {kids.data.length > 1 && <Select label={t("parent:x.child")} value={kid?.id ?? ''} onChange={(e) => setKidPick(e.target.value)}>{kids.data.map((k) => <option key={k.id} value={k.id}>{k.firstName} {k.lastName}</option>)}</Select>}
              <Select label={t("parent:x.semester")} value={tid} onChange={(e) => setTermPick(e.target.value)}>{terms.map((t) => <option key={t.id} value={t.id}>{label(t)}</option>)}</Select>
            </div>
            {kid && <ChildAttendance key={`${kid.id}-${tid}`} child={kid} termId={tid} />}
          </>
        )}
      </DataState>
    </>
  );
}
