import { HandshakeLoader } from '@/components/connect/HandshakeLoader';
import { PERSONA_OWNER, personalClause, proposeClause, paymentTiersText } from '@/lib/contract-extras';
import { PaymentTiersEditor } from '@/components/connect/PaymentTiersEditor';
import { usePersona } from "@/components/connect/PersonaContext";
import { canAct, rowsForPersona } from "@/lib/personas";
import { useEffect, useRef, useState } from 'react';
import { SearchSelect } from '@/components/connect/SearchSelect';
import { FileDrop } from '@/components/connect/FileDrop';
import { toast } from 'sonner';
import { Pencil, Plus, X, Save, Download, Sparkles, ArrowUp, ArrowDown, RotateCcw, Send, Check, ChevronLeft, ChevronRight, History, Lightbulb, FileText, MessageSquare } from 'lucide-react';
import { Pill } from '@/components/connect/primitives';
import { Button } from '@/components/ui/button';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { ShieldCheck, Scale, Eye } from 'lucide-react';
import { Sheet, SheetContent, SheetTitle, SheetDescription } from '@/components/ui/sheet';
import { LibraryClausePicker } from '@/components/connect/LibraryClausePicker';
import type { LibraryClause } from '@/data/contracts';
import { CONTRACTS, LEGAL_ENTITIES, SUPPLIERS, TEMPLATES, authoringErrors, authoringFindings, draftContent, draftTemplateClauses, isCommercial, newAuthoringDraft, saveDraftVersion, sendAuthoringDraft, sendDraftToLegal, validateDraftByLegal, isLegalValidated, suggestedPaymentDays, CURRENCIES, simulateAI, fmtMoney, type AuthoringDraft, type DraftClause } from '@/data/contracts';
import { useRequests } from '@/components/connect/RequestContext';
import { returnDraftToProcurement } from '@/lib/legal-review';

const field = 'mt-1 w-full rounded-md border bg-background px-3 py-2 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/30';
const STEPS = [
  { id: 'type', title: 'What are you buying?', hint: 'Pick a template and the parties.' },
  { id: 'terms', title: 'Commercial terms', hint: 'Value, dates and law.' },
  { id: 'clauses', title: 'Scope & clauses', hint: 'Describe the work, tune the clauses.' },
  { id: 'legal', title: 'Legal validation', hint: 'Legal checks the saved version before it leaves the company.' },
  { id: 'review', title: 'Send to supplier', hint: 'Share the Legal-validated version.' },
] as const;
type StepId = (typeof STEPS)[number]['id'];
const fmtAmount = (raw: string) => { if (!raw) return ''; const [i, d] = raw.split('.'); const int = (i ?? '').replace(/^0+(?=\d)/, '').replace(/\B(?=(\d{3})+(?!\d))/g, ','); return d !== undefined ? `${int}.${d}` : int; };
const parseAmount = (text: string) => { const clean = text.replace(/[^0-9.]/g, ''); const [i, ...rest] = clean.split('.'); return rest.length ? `${i}.${rest.join('').slice(0, 2)}` : (i ?? ''); };
const TEMPLATE_BLURB: Record<string, string> = { MSA: 'Long-term services framework', SOW: 'Specific project under an MSA', NDA: 'Protect confidential info', DPA: 'Personal-data processing', SaaS: 'Software subscription', Supply: 'Goods & materials supply' };

export function AuthoringWorkspace({ requestId, draftId, onNegotiate }: { requestId?: string | undefined; draftId?: string | undefined; onNegotiate?: (id: string) => void }) {
  const { requests, drafts, saveDraft, library, saveClause } = useRequests(); const { persona } = usePersona();
  const me = PERSONA_OWNER[persona] ?? persona;
  const myClauses = library.filter(c => c.owner === me && ['Personal', 'Proposed', 'Rejected', 'Approved'].includes(c.status) && c.activity.some(a => a.startsWith('Saved to my clauses')));
  const saveMine = (c: { name: string; text: string }) => { saveClause(personalClause(`CL-MY-${Date.now()}`, me, c.name, c.text, draft.templateId ? (TEMPLATES.find(t => t.id === draft.templateId)?.type ?? 'MSA') : 'MSA')); toast.success(`${c.name} saved to my clauses`); };
  const propose = (c: LibraryClause) => { saveClause(proposeClause(c, '')); toast.success(`${c.name} sent to Legal for the shared library`); };
  const approvedLibrary = library.filter(c => c.status === 'Approved');
  const intake = requests.find(r => r.id === requestId && r.status === 'In authoring');
  const [draft, setDraft] = useState<AuthoringDraft>(() => drafts.find(d => d.id === draftId || (requestId && d.requestId === requestId)) ?? (!requestId && !draftId ? drafts[0] : undefined) ?? newAuthoringDraft(requestId ? `D-${requestId}` : 'D-1001', intake, approvedLibrary));
  const [step, setStep] = useState<StepId>(persona === 'Legal' ? 'legal' : 'type');
  const [legalNote, setLegalNote] = useState('');
  const [focusClause, setFocusClause] = useState('');
  const [note, setNote] = useState('');
  const [history, setHistory] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const [findings, setFindings] = useState<ReturnType<typeof authoringFindings> | null>(null);
  const [busy, setBusy] = useState(false);
  const [comment, setComment] = useState('');
  const [commenting, setCommenting] = useState('');
  const [customName, setCustomName] = useState('');
  const [confirm, setConfirm] = useState<'legal' | 'supplier' | 'procurement' | null>(null);
  const [viewVersion, setViewVersion] = useState<number | null>(null);
  const docRef = useRef<HTMLDivElement>(null);
  useEffect(() => { if (!requestId || !intake) return; const existing = drafts.find(d => d.requestId === requestId); setDraft(existing ?? newAuthoringDraft(`D-${requestId}`, intake, approvedLibrary)); }, [requestId, intake?.id]);
  const savedDraft = drafts.find(d => d.id === draftId);
  useEffect(() => { if (savedDraft) setDraft(savedDraft); }, [draftId, savedDraft?.versions.length, savedDraft?.status]);
  useEffect(() => { if (!focusClause) return; docRef.current?.querySelector(`[data-clause="${focusClause}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }); }, [focusClause]);
  const template = TEMPLATES.find(t => t.id === draft.templateId);
  const type = template?.type ?? 'MSA';
  const typeLibrary = approvedLibrary.filter(c => c.contractTypes.includes(type));
  const commercial = isCommercial(type);
  const latest = draft.versions.at(-1);
  const dirty = !latest || JSON.stringify(draftContent(draft)) !== JSON.stringify(latest.content);
  const currency = draft.currency ?? 'USD';
  const legalOk = isLegalValidated(draft) && !dirty;
  const legalPending = draft.legal?.status === 'In review' && draft.legal.version === draft.versions.length && !dirty;
  const pay = suggestedPaymentDays(draft.supplier);
  const viewed = viewVersion ? draft.versions.find(v => v.version === viewVersion) : undefined;
  const doc = viewed ? { ...draft, ...viewed.content } : draft;
  const docCurrency = doc.currency ?? 'USD';
  const unavailable = !!requestId && !intake;
  const stepIndex = STEPS.findIndex(s => s.id === step);
  const stepDone: Record<StepId, boolean> = {
    type: !!draft.title.trim() && !!draft.supplier && !!draft.entity,
    terms: !!draft.start && !!draft.end && draft.end > draft.start && (!commercial || Number(draft.value) >= 0),
    clauses: !!draft.scope.trim() && draft.clauses.length > 0 && draft.clauses.every(c => c.text.trim()),
    legal: legalOk || draft.status === 'Negotiation',
    review: draft.status === 'Negotiation',
  };
  const progress = Math.round((Object.values(stepDone).filter(Boolean).length / STEPS.length) * 100);
  const custom = draft.clauses.filter(c => c.position === 'Custom').length;
  const hints: string[] = [
    ...(Number(draft.value) >= 1_000_000 && commercial ? ['Above $1M — Finance approval will be added automatically.'] : []),
    ...(draft.personalData ? ['Personal data involved — add Data Protection and plan a DPA.'] : []),
    ...(draft.origin === 'Supplier paper' ? ['Supplier paper — Legal will review deviations from your playbook.'] : []),
    ...(custom ? [`${custom} custom clause${custom > 1 ? 's' : ''} — these need Legal review.`] : []),
    ...(['SOW', 'DPA'].includes(type) && !draft.parentId ? ['Link this to the parent MSA so terms flow down.'] : []),
  ];
  function update(patch: Partial<AuthoringDraft>) { setDraft(d => ({ ...d, ...patch, status: 'Draft' })); setFindings(null); setErrors([]); }
  function applyFromLibrary(c: LibraryClause, text: string, position: 'Standard' | 'Fallback') { if (draft.clauses.some(d => d.id === c.id)) editClause(c.id, { text, position }); else update({ clauses: [...draft.clauses, { id: c.id, name: c.name, text, position, comments: [] }] }); setFocusClause(c.id); toast.success(`${c.name} · ${position} wording from library`); }
  function editClause(id: string, patch: Partial<DraftClause>) { update({ clauses: draft.clauses.map(c => c.id === id ? { ...c, ...patch } : c) }); }
  function move(index: number, direction: number) { const list = [...draft.clauses]; const a = list[index]; const b = list[index + direction]; if (!a || !b) return; list[index] = b; list[index + direction] = a; update({ clauses: list }); }
  function pickTemplate(id: string) { const t = TEMPLATES.find(t => t.id === id); if (t) update({ templateId: t.id, clauses: draftTemplateClauses(t.type, approvedLibrary.filter(c => c.contractTypes.includes(t.type))), value: isCommercial(t.type) ? draft.value : '0', title: draft.title.startsWith('New ') ? `New ${t.name.toLowerCase()}` : draft.title }); }
  function save() { const saved = saveDraftVersion(draft, note); saveDraft(saved); setDraft(saved); setNote(''); toast.success(`Draft v${saved.versions.length} saved`); return saved; }
  function ask(kind: 'legal' | 'supplier') { const issues = authoringErrors(draft); setErrors(issues); if (issues.length || unavailable) return; setConfirm(kind); }
  async function sendLegal() {
    const saved = dirty ? saveDraftVersion(draft, note || 'Legal review copy') : draft;
    const sent = sendDraftToLegal(saved); saveDraft(sent); setDraft(sent); setNote(''); toast.success(`v${sent.versions.length} sent to Legal · simulated`);
    await simulateAI(sent, 300);
  }
  function send() {
    const saved = draft;
    const sent = sendAuthoringDraft(saved); saveDraft(sent); setDraft(sent); toast.success('Sent to supplier for review · simulated'); onNegotiate?.(sent.id);
  }
  async function review() { setBusy(true); setFindings(await simulateAI(authoringFindings(draft))); setBusy(false); }
  function exportDocument() {
    const text = `${draft.title}\n${draft.id} · ${template?.name}\n${draft.entity} / ${draft.supplier}\nEffective: ${draft.start} · End: ${draft.end}\nCommitted value: ${commercial ? fmtAmount(draft.value) : '0'} ${currency}\nPayment terms: ${draft.paymentTiers ? paymentTiersText(draft.paymentTiers) : `${draft.paymentDays} days`}\nLegal: ${legalOk ? `validated v${draft.legal?.version}` : 'not validated'}\nScope: ${draft.scope}\nParent agreement: ${draft.parentId || 'None'}\nGoverning law: ${draft.law}\n\n${draft.clauses.map((c, i) => `${i + 1}. ${c.name}\n${c.text}`).join('\n\n')}\n\nDRAFT · Fictional presentation document · Not executed`;
    const url = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' })); const a = document.createElement('a'); a.href = url; a.download = `${draft.id}-draft.txt`; a.click(); URL.revokeObjectURL(url);
  }
  const hl = (s: StepId) => (step === s ? 'rounded bg-primary-soft/70 px-1 -mx-1 transition-colors' : 'transition-colors');

  return <div className="grid gap-6 lg:grid-cols-2">
    {/* LEFT · guided builder */}
    <div className="min-w-0">
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div role="tablist" aria-label="Open drafts" className="flex min-w-0 flex-1 gap-1 overflow-x-auto">
          {[...drafts.filter(d => !requestId || d.requestId === requestId).filter(d => d.id !== draft.id), draft].sort((x, y) => x.id.localeCompare(y.id)).map(d => { const active = d.id === draft.id; return <button key={d.id} type="button" role="tab" aria-selected={active} title={`${d.title} · ${d.status}`} onClick={() => { if (active) return; saveDraft(draft); setDraft(drafts.find(x => x.id === d.id) ?? d); setStep('type'); setFindings(null); setErrors([]); setViewVersion(null); }} className={`flex shrink-0 items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs transition ${active ? 'border-primary bg-primary-soft font-medium' : 'bg-card text-muted-foreground hover:bg-muted'}`}><span className="max-w-[140px] truncate">{d.title || 'Untitled draft'}</span><span className="opacity-70">v{d.versions.length}</span></button>; })}
        </div>
        <Button size="sm" variant="outline" onClick={() => { saveDraft(draft); const n = newAuthoringDraft(`D-${Date.now()}`, intake, approvedLibrary); saveDraft(n); setDraft(n); setStep('type'); setErrors([]); setFindings(null); setViewVersion(null); toast.success('New draft started'); }}><Plus className="size-4" />New draft</Button>
        <Button size="sm" variant="ghost" onClick={() => setHistory(true)}><History className="size-4" />History</Button>
        <span className="text-xs text-muted-foreground">{dirty ? 'Unsaved changes' : 'All changes saved'}</span>
      </div>
      {intake && <div className="mb-4 rounded-md border-l-4 border-primary bg-primary-soft/40 p-3 text-sm"><b>From request {intake.id}</b> · {intake.supplier} · needed by {intake.neededBy}<p className="text-xs text-muted-foreground">{intake.purpose}</p></div>}
      {unavailable && <div className="mb-4 rounded-md bg-unfavorable-soft p-3 text-sm">This request must finish intake review before drafting.</div>}
      <div className="mb-4 flex flex-wrap items-center gap-2 border-y py-3 text-sm" aria-label="Contract handoff"><span className="font-semibold">{draft.status === 'Negotiation' ? 'In negotiation · wording is managed in Negotiate' : legalPending ? 'With Legal' : legalOk ? 'Returned to Buyer · Legal validated' : 'With Buyer'}</span><span className="text-muted-foreground">Buyer → Legal → Buyer → Supplier</span>{draft.status === 'Negotiation' && <Button size="sm" variant="outline" onClick={()=>onNegotiate?.(draft.id)}>Open Negotiate</Button>}</div>
      {draft.legal?.status === 'Changes proposed' && <div className="mb-4 border-l-4 border-primary bg-primary-soft/40 p-3 text-sm"><strong>Legal returned v{draft.legal.version} to Procurement</strong><p className="mt-1 whitespace-pre-wrap">{draft.legal.note}</p></div>}

      <ol className="mb-5 grid grid-cols-5 gap-2" aria-label="Builder steps">
        {STEPS.map((s, i) => <li key={s.id}><button type="button" onClick={() => setStep(s.id)} className={`w-full rounded-md border px-2 py-2 text-left transition ${step === s.id ? 'border-primary bg-primary-soft/50 shadow-sm' : 'hover:bg-muted'}`}>
          <span className={`mb-1 flex size-6 items-center justify-center rounded-full text-xs font-bold ${stepDone[s.id] ? 'bg-favorable text-primary-foreground' : step === s.id ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'}`}>{stepDone[s.id] ? <Check className="size-3.5" /> : i + 1}</span>
          <span className="block truncate text-xs font-semibold">{s.title}</span>
        </button></li>)}
      </ol>

      <section className="rounded-lg border bg-card p-5 shadow-sm">
        <h2 className="text-lg font-semibold">{STEPS[stepIndex]?.title}</h2>
        <p className="mb-5 text-sm text-muted-foreground">{STEPS[stepIndex]?.hint}</p>

        {step === 'type' && <div className="space-y-5">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">{TEMPLATES.map(t => <button key={t.id} type="button" onClick={() => pickTemplate(t.id)} aria-pressed={draft.templateId === t.id} className={`rounded-md border p-3 text-left transition ${draft.templateId === t.id ? 'border-primary bg-primary-soft/50 ring-2 ring-primary/30' : 'hover:border-foreground/30 hover:bg-muted'}`}><span className="block text-sm font-semibold">{t.type}</span><span className="block text-xs text-muted-foreground">{TEMPLATE_BLURB[t.type] ?? t.name}</span></button>)}</div>
          <label className="block text-sm font-medium">Contract title<input className={field} value={draft.title} onChange={e => update({ title: e.target.value })} /></label>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="text-sm font-medium">Supplier<SearchSelect ariaLabel="Draft counterparty" placeholder="Search suppliers…" className={field} value={draft.supplier} options={SUPPLIERS} onChange={v => update({ supplier: v, parentId: '' })} /></div>
            <div className="text-sm font-medium">Our legal entity<SearchSelect ariaLabel="Draft legal entity" placeholder="Search legal entities…" className={field} value={draft.entity} options={LEGAL_ENTITIES} onChange={v => update({ entity: v })} /></div>
          </div>
          <div className="flex flex-wrap gap-2 text-sm">{(['Buyer template', 'Supplier paper'] as const).map(o => <button key={o} type="button" onClick={() => update({ origin: o })} className={`rounded-full border px-3 py-1 ${draft.origin === o ? 'border-foreground bg-foreground text-background' : 'hover:bg-muted'}`}>{o === 'Buyer template' ? 'Our paper' : 'Supplier paper'}</button>)}</div>
          {draft.origin === 'Supplier paper' && <FileDrop fileName={draft.sourceName} onFile={n => update({ sourceName: n })} />}
          <div className="block text-sm font-medium">Parent agreement<SearchSelect ariaLabel="Parent agreement" placeholder="Search agreements…" className={field} value={draft.parentId} emptyLabel={['SOW', 'DPA'].includes(type) ? 'Select related MSA' : 'None'} options={[{ value: '', label: 'None' }, ...CONTRACTS.filter(c => c.supplier === draft.supplier && c.type === 'MSA' && ['Active', 'Renewal'].includes(c.stage)).map(c => ({ value: c.id, label: `${c.id} · ${c.title}` }))]} onChange={v => update({ parentId: v })} /></div>
        </div>}

        {step === 'terms' && <div className="space-y-5">
          {commercial ? <div className="grid gap-4 sm:grid-cols-2">
            <div className="text-sm font-medium">Committed value<div className="mt-1 flex gap-2"><select aria-label="Currency" className={`${field} !mt-0 w-24`} value={currency} onChange={e => update({ currency: e.target.value })}>{CURRENCIES.map(c => <option key={c}>{c}</option>)}</select><input inputMode="decimal" aria-label="Committed value" className={`${field} !mt-0 flex-1 text-right tabular-nums`} value={fmtAmount(draft.value)} onChange={e => update({ value: parseAmount(e.target.value) })} placeholder="0.00" /></div><span className="mt-1 block text-xs text-muted-foreground">{fmtMoney(Number(draft.value) || 0)} {currency}</span></div>
            <div className="text-sm font-medium">Payment terms<div className="relative mt-1"><input inputMode="numeric" aria-label="Payment terms in days" className={`${field} !mt-0 pr-12`} value={draft.paymentDays} onChange={e => update({ paymentDays: e.target.value.replace(/[^0-9]/g, '') })} placeholder="Days" /><span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">days</span></div>{draft.paymentDays !== String(pay.days) ? <button type="button" onClick={() => update({ paymentDays: String(pay.days) })} className="mt-1 inline-flex items-center gap-1 rounded-full bg-primary-soft px-2 py-0.5 text-xs font-normal hover:underline"><Lightbulb className="size-3" />Suggested for {pay.category}: {pay.days} days</button> : <span className="mt-1 block text-xs font-normal text-favorable">Matches {pay.category} suggestion</span>}</div>
          </div> : <p className="rounded-md bg-muted p-3 text-sm">A {type} has no committed value — just dates and law.</p>}
          {commercial && <PaymentTiersEditor value={draft.paymentTiers} onChange={v => update({ paymentTiers: v })} />}
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="text-sm font-medium">Effective date<input type="date" className={field} value={draft.start} onChange={e => update({ start: e.target.value })} /></label>
            <label className="text-sm font-medium">End date<input type="date" className={field} value={draft.end} onChange={e => update({ end: e.target.value })} /></label>
          </div>
          <div className="flex flex-wrap gap-1">{[12, 24, 36].map(m => <Button key={m} size="sm" variant="outline" disabled={!draft.start} onClick={() => { const d = new Date(draft.start); d.setMonth(d.getMonth() + m); d.setDate(d.getDate() - 1); update({ end: d.toISOString().slice(0, 10) }); }}>{m} months</Button>)}</div>
          <div className="text-sm font-medium">Governing law<div className="mt-1 flex flex-wrap gap-1">{['England and Wales', 'New York', 'Illinois'].map(law => <button key={law} type="button" onClick={() => update({ law, clauses: draft.clauses.map(c => c.name === 'Governing Law' ? { ...c, text: `This Agreement is governed by the laws of ${law}.`, position: law === 'England and Wales' ? 'Standard' : 'Fallback' } : c) })} className={`rounded-full border px-3 py-1 text-sm ${draft.law === law ? 'border-foreground bg-foreground text-background' : 'hover:bg-muted'}`}>{law}</button>)}</div></div>
          <label className="flex items-center gap-2 rounded-md border p-3 text-sm"><input type="checkbox" checked={draft.personalData} onChange={e => update({ personalData: e.target.checked })} />The supplier will process personal data</label>
        </div>}

        {step === 'clauses' && <div className="space-y-4">
          <label className="block text-sm font-medium">Scope / deliverables<textarea rows={3} className={field} value={draft.scope} onChange={e => update({ scope: e.target.value })} /></label>
          <ol className="space-y-2">{draft.clauses.map((c, i) => { const approved = approvedLibrary.find(a => a.id === c.id && a.contractTypes.includes(type)); const open = focusClause === c.id; return <li key={c.id} className={`rounded-md border transition ${open ? 'border-primary shadow-sm' : ''}`}>
            <div className="flex items-center gap-2 px-3 py-2">
              <button type="button" className="min-w-0 flex-1 truncate text-left text-sm font-medium" onClick={() => setFocusClause(open ? '' : c.id)}>{i + 1}. {c.name}</button>
              <Pill tone={c.position === 'Custom' ? 'unfavorable' : c.position === 'Fallback' ? 'primary' : 'neutral'}>{c.position}</Pill>
              <Button variant="ghost" size="icon" className="size-7" aria-label={`Move ${c.name} up`} disabled={i === 0} onClick={() => move(i, -1)}><ArrowUp className="size-3.5" /></Button>
              <Button variant="ghost" size="icon" className="size-7" aria-label={`Move ${c.name} down`} disabled={i === draft.clauses.length - 1} onClick={() => move(i, 1)}><ArrowDown className="size-3.5" /></Button>
              <Button variant="ghost" size="icon" className="size-7" aria-label={`Remove ${c.name}`} onClick={() => update({ clauses: draft.clauses.filter(d => d.id !== c.id) })}><X className="size-3.5" /></Button>
            </div>
            {open && <div className="border-t px-3 pb-3">
              <textarea aria-label={`Edit ${c.name}`} rows={4} className={field} value={c.text} onChange={e => editClause(c.id, { text: e.target.value, position: 'Custom' })} />
              <div className="mt-2 flex flex-wrap items-center gap-2">
                {approved && <><Button variant="outline" size="sm" onClick={() => editClause(c.id, { text: approved.standard, position: 'Standard' })}><RotateCcw className="size-3" />Standard</Button>{approved.fallbacks.map((f, n) => <Button key={n} variant="outline" size="sm" title={f} onClick={() => editClause(c.id, { text: f, position: 'Fallback' })}>Fallback {n + 1}</Button>)}</>}
                {c.position === 'Custom' && c.text.trim() && <Button variant="outline" size="sm" onClick={() => saveMine(c)}><Save className="size-3" />Save to my clauses</Button>}
                <Button variant="ghost" size="sm" onClick={() => { setCommenting(c.id); setComment(''); }}><MessageSquare className="size-3" />Comment{c.comments.length ? ` (${c.comments.length})` : ''}</Button>
              </div>
              {c.comments.map((t, n) => <p key={n} className="mt-1 text-xs text-muted-foreground">L. Coelho: {t}</p>)}
              {commenting === c.id && <div className="mt-2 flex gap-2"><input aria-label="Clause comment" className={`${field} mt-0`} value={comment} onChange={e => setComment(e.target.value)} /><Button size="sm" disabled={!comment.trim()} onClick={() => { editClause(c.id, { comments: [...c.comments, comment.trim()] }); setCommenting(''); }}>Add</Button></div>}
            </div>}
          </li>; })}</ol>
          <details className="rounded-md border p-3"><summary className="cursor-pointer text-sm font-medium"><Plus className="mr-1 inline size-4" />Add a clause</summary>
            <div className="mt-2"><LibraryClausePicker library={typeLibrary} mine={myClauses} onPropose={propose} clauses={draft.clauses} onUse={applyFromLibrary} title="Approved clauses" /></div>
            <div className="mt-3 flex gap-2"><input aria-label="Custom clause name" placeholder="Or name a custom clause" className={`${field} mt-0`} value={customName} onChange={e => setCustomName(e.target.value)} /><Button variant="outline" disabled={!customName.trim()} onClick={() => { const id = `CUSTOM-${Date.now()}`; update({ clauses: [...draft.clauses, { id, name: customName.trim(), text: '', position: 'Custom', comments: [] }] }); setCustomName(''); setFocusClause(id); }}>Add</Button></div>
          </details>
        </div>}

        {step === 'legal' && <div className="space-y-4">
          <div className={`rounded-md border p-3 text-sm ${legalOk ? 'border-favorable bg-favorable-soft' : ''}`}><div className="flex items-center gap-2 font-medium">{legalOk ? <ShieldCheck className="size-4 text-favorable" /> : <Scale className="size-4" />}{legalOk ? `Legal validated · v${draft.legal?.version}` : legalPending ? 'Legal is reviewing…' : 'Not yet validated'}</div><p className="mt-0.5 text-xs text-muted-foreground">{legalOk ? 'You can now send this version to the supplier.' : 'Legal must validate the current version before it goes to the supplier. Any edit needs a new validation.'}</p></div>
          <ol className="space-y-2 text-sm">{[['Version saved', draft.versions.length > 0 && !dirty], ['Sent to Legal', !!draft.legal && draft.legal.version === draft.versions.length && !dirty], ['Legal validated', legalOk]].map(([l, ok], i) => <li key={String(l)} className="flex items-center gap-2"><span className={`flex size-5 items-center justify-center rounded-full text-[10px] font-bold ${ok ? 'bg-favorable text-primary-foreground' : 'bg-muted text-muted-foreground'}`}>{ok ? <Check className="size-3" /> : i + 1}</span>{l}</li>)}</ol>
          {dirty && draft.legal && <p className="rounded-md bg-unfavorable-soft p-2 text-xs">You changed the contract after Legal's review. Send the new version to Legal again.</p>}
          {errors.length > 0 && <div role="alert" className="rounded-md bg-unfavorable-soft p-3 text-sm"><ul className="list-inside list-disc">{errors.map(e => <li key={e}>{e}</li>)}</ul></div>}
          {canAct(persona, 'draft.returnProcurement') && <div className="space-y-3">
            <LibraryClausePicker library={typeLibrary} clauses={draft.clauses} onUse={applyFromLibrary} title="Propose library wording" />
            <Button variant="outline" onClick={() => setStep('clauses')}><Pencil className="size-4" />Edit clauses by hand</Button>
            <label className="block text-sm font-medium">Note to Procurement<textarea className={field} rows={3} value={legalNote} onChange={e => setLegalNote(e.target.value)} /></label>
            <Button variant="outline" disabled={!draft.legal || draft.legal.status === 'Changes proposed' || draft.status === 'Negotiation' || !legalNote.trim()} onClick={() => setConfirm('procurement')}><Send className="size-4" />Send back to Procurement</Button>
          </div>}
          {canAct(persona, 'draft.validateLegal') && <div className="grid"><Button disabled={!legalPending} onClick={() => { const done = validateDraftByLegal(draft); saveDraft(done); setDraft(done); toast.success(`Legal validated v${done.legal?.version}`); }}><ShieldCheck className="size-4" />{legalOk ? 'Validated' : legalPending ? persona === 'Legal' ? 'Validate as Legal' : 'Simulate Legal validation' : 'Awaiting Legal submission'}</Button></div>}
          {canAct(persona, 'draft.sendLegal') && <div className="grid"><Button variant={legalOk ? 'outline' : 'default'} disabled={unavailable || legalPending || legalOk} onClick={() => ask('legal')}><Scale className="size-4" />{legalPending ? 'With Legal…' : legalOk ? 'Validated' : 'Send to Legal'}</Button></div>}
        </div>}

        {step === 'review' && <div className="space-y-4">
          <ul className="space-y-1.5 text-sm">{STEPS.slice(0, 4).map(s => <li key={s.id} className="flex items-center gap-2">{stepDone[s.id] ? <Check className="size-4 text-favorable" /> : <X className="size-4 text-unfavorable" />}<button type="button" className="hover:underline" onClick={() => setStep(s.id)}>{s.title}</button></li>)}</ul>
          <Button variant="outline" className="w-full" disabled={busy} onClick={review}>{busy?<HandshakeLoader size="sm" />:<Sparkles className="size-4"/>}{busy ? 'Connect is reviewing…' : 'Review against our playbook'}</Button>
          {findings && (findings.length === 0 ? <p className="rounded-md bg-favorable-soft p-3 text-sm">No deviations found. Legal approval stays separate.</p> : <ul className="space-y-2">{findings.map((f, i) => <li key={i} className="rounded-md border-l-4 border-primary bg-muted/50 p-3"><div className="text-sm font-semibold">{f.title}</div><p className="text-xs text-muted-foreground">{f.detail}</p>{f.clauseId && <Button size="sm" variant="link" className="h-auto p-0" onClick={() => { setStep('clauses'); setFocusClause(f.clauseId ?? ''); }}>Fix clause</Button>}</li>)}</ul>)}
          <label className="block text-sm font-medium">Version note<input className={field} value={note} onChange={e => setNote(e.target.value)} placeholder="What changed? (optional)" /></label>
          {errors.length > 0 && <div role="alert" className="rounded-md bg-unfavorable-soft p-3 text-sm"><ul className="list-inside list-disc">{errors.map(e => <li key={e}>{e}</li>)}</ul></div>}
          <div className="flex flex-wrap gap-2"><Button variant="outline" disabled={unavailable || draft.status === 'Negotiation'} title={draft.status === 'Negotiation' ? 'Wording is managed in Negotiate' : undefined} onClick={save}><Save className="size-4" />Save version</Button><Button variant="outline" onClick={exportDocument}><Download className="size-4" />Export</Button></div>
          {!legalOk && <div className="rounded-md border p-3 text-sm"><p>Legal hasn't validated this version yet.</p><Button size="sm" variant="link" className="h-auto p-0" onClick={() => setStep('legal')}>Go to Legal validation</Button></div>}
          {canAct(persona, 'draft.sendSupplier') && <div className="flex"><span className="flex-1" /><Button disabled={unavailable || !legalOk || draft.status === 'Negotiation'} onClick={() => ask('supplier')}><Send className="size-4" />Send to supplier</Button></div>}
        </div>}

        <div className="mt-6 flex items-center justify-between border-t pt-4">
          <Button variant="ghost" disabled={stepIndex === 0} onClick={() => setStep(STEPS[stepIndex - 1]?.id ?? 'type')}><ChevronLeft className="size-4" />Back</Button>
          {stepIndex < STEPS.length - 1 && <Button onClick={() => setStep(STEPS[stepIndex + 1]?.id ?? 'review')}>Next<ChevronRight className="size-4" /></Button>}
        </div>
      </section>

      {hints.length > 0 && <aside className="mt-4 rounded-lg border bg-card p-4"><div className="mb-2 flex items-center gap-2 text-sm font-semibold"><Lightbulb className="size-4 text-primary" />Connect suggests</div><ul className="space-y-1 text-sm text-muted-foreground">{hints.map(h => <li key={h}>• {h}</li>)}</ul></aside>}
    </div>

    {/* RIGHT · live contract */}
    <div className="min-w-0 lg:sticky lg:top-[92px] lg:h-[calc(100vh-110px)]">
      <div className="flex h-full flex-col overflow-hidden rounded-lg border bg-muted/40">
        <div className="flex items-center gap-2 border-b bg-card px-4 py-2 text-xs">
          <FileText className="size-4" /><span className="font-semibold">Live contract</span>
          <Pill tone={draft.status === 'Negotiation' ? 'primary' : 'neutral'}>{draft.status}</Pill>
          {legalOk && <span className="inline-flex items-center gap-1 rounded-full bg-favorable-soft px-2 py-0.5 font-medium text-favorable"><ShieldCheck className="size-3" />Legal validated</span>}
          <span className="text-muted-foreground">{draft.id}</span>
          <div className="flex items-center gap-0.5 rounded-md border bg-background" aria-label="Version navigator">
            <button type="button" aria-label="Previous version" disabled={!draft.versions.length || viewVersion === 1} onClick={() => setViewVersion(v => v ? v - 1 : draft.versions.length)} className="rounded p-1 hover:bg-muted disabled:opacity-40"><ChevronLeft className="size-3.5" /></button>
            <select aria-label="View version" className="bg-transparent px-1 text-xs" value={viewVersion ?? ''} onChange={e => setViewVersion(e.target.value ? Number(e.target.value) : null)}><option value="">Working copy</option>{[...draft.versions].reverse().map(v => <option key={v.version} value={v.version}>v{v.version}{draft.legal?.status === 'Validated' && draft.legal.version === v.version ? ' ✓ Legal' : ''} · {v.note}</option>)}</select>
            <button type="button" aria-label="Next version" disabled={!viewVersion} onClick={() => setViewVersion(v => v && v < draft.versions.length ? v + 1 : null)} className="rounded p-1 hover:bg-muted disabled:opacity-40"><ChevronRight className="size-3.5" /></button>
          </div>
          <div className="ml-auto flex items-center gap-2"><div className="h-1.5 w-20 overflow-hidden rounded-full bg-muted"><div className="h-full bg-primary transition-all" style={{ width: `${progress}%` }} /></div><span className="text-muted-foreground">{progress}%</span></div>
        </div>
        {viewed && <div className="flex items-center gap-2 border-b bg-primary-soft/60 px-4 py-1.5 text-xs"><Eye className="size-3.5" />Viewing v{viewed.version} · {viewed.note} (read-only)<Button size="sm" variant="link" className="ml-auto h-auto p-0 text-xs" onClick={() => { update(viewed.content); setViewVersion(null); toast.info(`Restored v${viewed.version} into working copy`); }}>Restore</Button><Button size="sm" variant="link" className="h-auto p-0 text-xs" onClick={() => setViewVersion(null)}>Back to working copy</Button></div>}
        <div ref={docRef} className="flex-1 overflow-y-auto p-4 sm:p-6">
          <article className="mx-auto max-w-[680px] rounded-sm bg-card px-8 py-10 font-serif text-[13px] leading-relaxed shadow-md sm:px-12">
            <p className="text-center text-[10px] uppercase tracking-[0.3em] text-muted-foreground">Draft · not executed{viewed ? ` · v${viewed.version}` : ''}</p>
            {legalOk && !viewed && <div className="mx-auto mt-2 flex w-fit items-center gap-1 rounded border border-favorable px-2 py-0.5 font-sans text-[10px] font-semibold uppercase tracking-wide text-favorable"><ShieldCheck className="size-3" />Legal validated · v{draft.legal?.version}</div>}
            <p role="heading" aria-level={2} className={`mt-3 text-center text-xl font-bold ${hl('type')}`}>{doc.title || 'Untitled agreement'}</p>
            <p className="mt-1 text-center text-xs text-muted-foreground">{template?.name}</p>
            <p className={`mt-6 ${hl('type')}`}>This agreement is made between <b>{doc.entity}</b> (“Buyer”) and <b>{doc.supplier}</b> (“Supplier”){doc.parentId && <> under master agreement <b>{doc.parentId}</b></>}.</p>
            <p className={`mt-3 ${hl('terms')}`}>It is effective from <b>{doc.start || '—'}</b> until <b>{doc.end || '—'}</b>{commercial && <>, with a committed value of <b>{fmtAmount(doc.value)} {docCurrency}</b> payable {doc.paymentTiers ? <b>as follows: {paymentTiersText(doc.paymentTiers)}</b> : <>within <b>{doc.paymentDays} days</b></>}</>}, and is governed by the laws of <b>{doc.law}</b>.{doc.personalData && ' The Supplier will process personal data on the Buyer’s behalf.'}</p>
            <h2 className={`mt-6 text-sm font-bold uppercase tracking-wide ${hl('clauses')}`}>Scope</h2>
            <p className={`mt-1 whitespace-pre-wrap ${hl('clauses')}`}>{doc.scope || <span className="text-muted-foreground">Describe the scope…</span>}</p>
            {doc.clauses.map((c, i) => <section key={c.id} data-clause={c.id} onClick={() => { setStep('clauses'); setFocusClause(c.id); }} className={`group -mx-3 mt-4 cursor-pointer rounded px-3 py-1 transition ${focusClause === c.id && step === 'clauses' ? 'bg-primary-soft/70 ring-1 ring-primary' : 'hover:bg-muted/60'}`}>
              <h3 className="flex items-center gap-2 text-sm font-bold">{i + 1}. {c.name}{c.position !== 'Standard' && <span className={`rounded px-1.5 font-sans text-[10px] font-medium ${c.position === 'Custom' ? 'bg-unfavorable-soft text-unfavorable' : 'bg-primary-soft'}`}>{c.position}</span>}{c.comments.length > 0 && <MessageSquare className="size-3 text-muted-foreground" />}</h3>
              <p className="mt-1 whitespace-pre-wrap">{c.text || <span className="text-muted-foreground">Write this clause…</span>}</p>
            </section>)}
            <div className="mt-10 grid grid-cols-2 gap-8 text-xs text-muted-foreground"><div className="border-t pt-2">For {doc.entity}</div><div className="border-t pt-2">For {doc.supplier}</div></div>
          </article>
          <p className="mt-3 text-center text-[11px] text-muted-foreground">Click any clause to edit it · fictional demo document</p>
        </div>
      </div>
    </div>

    <AlertDialog open={!!confirm} onOpenChange={o => !o && setConfirm(null)}><AlertDialogContent>
      <AlertDialogHeader><AlertDialogTitle>{confirm === 'procurement' ? 'Return proposal to Procurement?' : confirm === 'legal' ? 'Send to Legal for validation?' : `Send to ${draft.supplier}?`}</AlertDialogTitle>
      <AlertDialogDescription>{confirm === 'procurement' ? 'Your proposed changes and note will be saved for Procurement. This does not validate the contract or send a message outside this demo.' : confirm === 'legal' ? `${dirty ? 'Your changes will be saved as a new version and' : `v${draft.versions.length} will be`} sent to Legal. You can send to the supplier once Legal validates it. Simulated — no message is sent.` : `The Legal-validated v${draft.legal?.version} will be shared with ${draft.supplier} and the draft moves to negotiation. Simulated — no message is sent.`}</AlertDialogDescription></AlertDialogHeader>
      <AlertDialogFooter><AlertDialogCancel>Cancel</AlertDialogCancel><AlertDialogAction onClick={() => { const k = confirm; setConfirm(null); if (k === 'procurement') { const returned = returnDraftToProcurement(draft, legalNote); saveDraft(returned); setDraft(returned); setLegalNote(''); toast.success('Proposal returned to Procurement · simulated'); } else if (k === 'legal') void sendLegal(); else send(); }}>{confirm === 'procurement' ? 'Return to Procurement' : confirm === 'legal' ? 'Send to Legal' : 'Send to supplier'}</AlertDialogAction></AlertDialogFooter>
    </AlertDialogContent></AlertDialog>
    <Sheet open={history} onOpenChange={setHistory}><SheetContent className="overflow-y-auto"><SheetTitle>Versions & activity</SheetTitle><SheetDescription>Restore an earlier version into the working draft.</SheetDescription>
      <div className="mt-4 space-y-3">{[...draft.versions].reverse().map(v => <div key={v.version} className="border-b pb-3"><div className="text-sm font-semibold">v{v.version} · {v.note}</div><Button variant="link" size="sm" className="px-0" onClick={() => { update(v.content); setHistory(false); toast.info(`Restored v${v.version}`); }}>Restore</Button></div>)}{!draft.versions.length && <p className="text-sm text-muted-foreground">No versions saved yet.</p>}</div>
      <h3 className="mt-6 text-sm font-semibold">Activity</h3><ul className="mt-2 space-y-1 text-xs text-muted-foreground">{draft.activity.map((a, i) => <li key={i}>{a}</li>)}</ul>
    </SheetContent></Sheet>
  </div>;
}
