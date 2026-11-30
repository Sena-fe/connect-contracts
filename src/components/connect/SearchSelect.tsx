import { useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { Check, ChevronsUpDown, Search } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';

const LIMIT = 50;

/** Searchable single-select that renders at most LIMIT matches, so it stays fast with thousands of options. */
type Opt = string | { value: string; label: string };
export function SearchSelect({ value, options: raw, onChange, ariaLabel, placeholder = 'Search…', className = '', emptyLabel = 'Select…', renderOptionAction }: {
  value: string; options: Opt[]; emptyLabel?: string; onChange: (v: string) => void; ariaLabel: string; placeholder?: string; className?: string;
  renderOptionAction?: (option: { value: string; label: string }) => ReactNode;
}) {
  const options = useMemo(() => raw.map(o => typeof o === 'string' ? { value: o, label: o } : o), [raw]);
  const current = options.find(o => o.value === value);
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const matches = useMemo(() => {
    const t = q.trim().toLowerCase();
    return t ? options.filter(o => o.label.toLowerCase().includes(t)) : options;
  }, [q, options]);
  const shown = matches.slice(0, LIMIT);
  return (
    <Popover open={open} onOpenChange={o => { setOpen(o); if (!o) setQ(''); }}>
      <PopoverTrigger asChild>
        <button type="button" role="combobox" aria-expanded={open} aria-label={ariaLabel} className={`flex items-center justify-between text-left ${className}`}>
          <span className="truncate">{(value && current?.label) || emptyLabel}</span>
          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 text-muted-foreground" />
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-[var(--radix-popover-trigger-width)] min-w-[260px] p-0" align="start">
        <div className="flex items-center gap-2 border-b px-3">
          <Search className="h-4 w-4 text-muted-foreground" />
          <input autoFocus value={q} onChange={e => setQ(e.target.value)} placeholder={placeholder} aria-label={`Search ${ariaLabel}`}
            onKeyDown={e => { if (e.key === 'Enter' && shown[0]) { onChange(shown[0].value); setOpen(false); setQ(''); } }}
            className="h-10 w-full bg-transparent text-sm outline-none" />
        </div>
        <ul role="listbox" className="max-h-64 overflow-y-auto p-1">
          {shown.length === 0 && <li className="px-3 py-6 text-center text-sm text-muted-foreground">No matches</li>}
          {shown.map(o => (
            <li key={o.value} role="option" aria-selected={o.value === value} className="flex items-center gap-1 rounded pr-1 hover:bg-accent hover:text-accent-foreground">
              <button type="button" onClick={() => { onChange(o.value); setOpen(false); setQ(''); }}
                className="flex min-w-0 flex-1 items-center gap-2 rounded px-2 py-2 text-left text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                <Check className={`h-4 w-4 shrink-0 ${o.value === value ? 'opacity-100' : 'opacity-0'}`} />
                <span className="truncate">{o.label}</span>
              </button>
              {renderOptionAction?.(o)}
            </li>
          ))}
        </ul>
        {matches.length > LIMIT && <div className="border-t px-3 py-1.5 text-xs text-muted-foreground">Showing {LIMIT} of {matches.length} — keep typing to narrow</div>}
      </PopoverContent>
    </Popover>
  );
}
