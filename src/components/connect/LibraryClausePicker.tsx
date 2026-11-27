import { useState } from 'react';
import { BookOpen, Check, ChevronDown, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { RiskPill } from '@/components/connect/primitives';
import type { DraftClause, LibraryClause } from '@/data/contracts';

type Position = 'Standard' | 'Fallback';

/** Searchable approved clause library: pull standard or fallback wording into a draft instead of typing it. */
export function LibraryClausePicker({ library: shared, clauses, onUse, title = 'Pull from clause library', mine = [], onPropose }: {
  library: LibraryClause[];
  clauses: DraftClause[];
  onUse: (clause: LibraryClause, text: string, position: Position) => void;
  title?: string;
  mine?: LibraryClause[];
  onPropose?: (clause: LibraryClause) => void;
}) {
  const [tab, setTab] = useState<'library' | 'mine'>('library');
  const library = tab === 'mine' ? mine : shared;
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState('');
  const q = query.toLowerCase();
  const list = library.filter(c => `${c.name} ${c.family} ${c.standard}`.toLowerCase().includes(q)).slice(0, 30);
  return <section aria-label={title} className="rounded-md border bg-card">
    <header className="flex items-center gap-2 border-b px-3 py-2 text-sm font-medium"><BookOpen className="size-4" />{title}<span className="ml-auto flex gap-1 text-xs font-normal">{(['library', 'mine'] as const).map(t => <button key={t} type="button" aria-pressed={tab === t} onClick={() => setTab(t)} className={`rounded-full border px-2 py-0.5 ${tab === t ? 'border-foreground bg-foreground text-background' : 'hover:bg-muted'}`}>{t === 'library' ? `Library ${shared.length}` : `My clauses ${mine.length}`}</button>)}</span></header>
    <div className="relative border-b p-2"><Search className="absolute left-4 top-4 size-4 text-muted-foreground" /><input aria-label="Search clause library" placeholder="Search clause, topic or wording" className="w-full rounded-sm border bg-background py-2 pl-8 pr-3 text-sm" value={query} onChange={e => setQuery(e.target.value)} /></div>
    <ul className="max-h-80 divide-y overflow-auto">
      {list.length === 0 && <li className="p-4 text-sm text-muted-foreground">{tab === 'mine' ? 'No personal clauses yet. Write a custom clause and choose "Save to my clauses".' : 'No approved clause matches.'}</li>}
      {list.map(c => {
        const inDraft = clauses.find(d => d.id === c.id);
        const isOpen = open === c.id;
        const options: { label: string; text: string; position: Position }[] = [{ label: 'Standard', text: c.standard, position: 'Standard' }, ...c.fallbacks.map((f, i) => ({ label: `Fallback ${i + 1}`, text: f, position: 'Fallback' as const }))];
        return <li key={c.id}>
          <button type="button" aria-expanded={isOpen} className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm hover:bg-muted/50" onClick={() => setOpen(isOpen ? '' : c.id)}>
            <span className="min-w-0 flex-1"><span className="block truncate font-medium">{c.name}</span><span className="text-xs text-muted-foreground">{tab === 'mine' ? c.status === 'Personal' ? 'Only you' : c.status === 'Proposed' ? 'With Legal' : c.status === 'Rejected' ? `Rejected · ${c.reviewNote}` : 'Approved for everyone' : c.family} · {c.id}{inDraft ? ' · in this contract' : ''}</span></span>
            <RiskPill risk={c.risk} />
            <ChevronDown className={`size-4 shrink-0 transition ${isOpen ? 'rotate-180' : ''}`} />
          </button>
          {isOpen && <div className="space-y-2 bg-muted/30 px-3 pb-3 pt-1">
            {options.map(o => {
              const current = inDraft?.text === o.text;
              return <div key={o.label} className="rounded-sm border bg-background p-2">
                <div className="mb-1 flex items-center justify-between gap-2"><span className="text-xs font-semibold">{o.label}</span>
                  <Button size="sm" variant={current ? 'secondary' : 'outline'} disabled={current} onClick={() => onUse(c, o.text, o.position)}>{current ? <><Check className="size-3" />In use</> : inDraft ? 'Replace with this' : 'Add to contract'}</Button></div>
                <p className="text-xs leading-relaxed text-muted-foreground">{o.text}</p>
              </div>;
            })}
            <p className="text-xs text-muted-foreground"><span className="font-medium text-foreground">Never accept:</span> {c.neverAccept}</p>
            {tab === 'mine' && onPropose && (c.status === 'Personal' || c.status === 'Rejected') && <Button size="sm" variant="outline" onClick={() => onPropose(c)}>Propose for library</Button>}
          </div>}
        </li>;
      })}
    </ul>
  </section>;
}
