import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { ArrowDown, ArrowUp, ArrowUpDown, Columns3, GripVertical, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { td, th } from '@/components/connect/primitives';

export type Column<T> = {
  id: string;
  header: string;
  cell: (row: T) => ReactNode;
  /** Value used to sort; omit to make the column unsortable. */
  sort?: (row: T) => string | number;
  hidden?: boolean;
  /** Column cannot be hidden (e.g. the record title). */
  locked?: boolean;
  className?: string;
};
type Layout = { order: string[]; hidden: string[]; sort?: { id: string; desc: boolean } | undefined };
/** Session cache plus local preference persistence for the user's table layout. */
const layouts = new Map<string, Layout>();
const storageKey = (id: string) => `connect-contracts:table-layout:v1:${id}`;
const initial = <T,>(cols: Column<T>[]): Layout => ({ order: cols.map(c => c.id), hidden: cols.filter(c => c.hidden).map(c => c.id) });

export function applyLayout<T>(rows: T[], cols: Column<T>[], layout: Layout) {
  const byId = new Map(cols.map(c => [c.id, c]));
  const ordered = [...layout.order.filter(id => byId.has(id)), ...cols.map(c => c.id).filter(id => !layout.order.includes(id))].map(id => byId.get(id)!);
  const visible = ordered.filter(c => !layout.hidden.includes(c.id));
  const s = layout.sort && byId.get(layout.sort.id);
  const sorted = s?.sort ? [...rows].sort((a, b) => {
    const x = s.sort!(a), y = s.sort!(b);
    return (typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y), undefined, { numeric: true })) * (layout.sort!.desc ? -1 : 1);
  }) : rows;
  return { ordered, visible, sorted };
}

export function DataTable<T>({ tableId, rows, columns, rowKey, empty = 'No records match your filters.', pageSize, rowClassName, toolbar }: {
  tableId: string; rows: T[]; columns: Column<T>[]; rowKey: (row: T) => string; empty?: string; pageSize?: number; rowClassName?: (row: T) => string; toolbar?: ReactNode;
}) {
  const columnKey = columns.map(c => c.id).join('|');
  const [layout, setLayoutState] = useState<Layout>(() => layouts.get(tableId) ?? initial(columns));
  useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey(tableId));
      if (!raw) return;
      const saved = JSON.parse(raw) as Partial<Layout>;
      if (!Array.isArray(saved.order) || !Array.isArray(saved.hidden)) return;
      const valid = new Set(columnKey.split('|'));
      const next: Layout = {
        order: saved.order.filter((id): id is string => typeof id === 'string' && valid.has(id)),
        hidden: saved.hidden.filter((id): id is string => typeof id === 'string' && valid.has(id)),
        sort: saved.sort && typeof saved.sort.id === 'string' && valid.has(saved.sort.id) && typeof saved.sort.desc === 'boolean' ? saved.sort : undefined,
      };
      layouts.set(tableId, next);
      setLayoutState(next);
    } catch { /* Keep the default layout when stored preferences are unavailable. */ }
  }, [tableId, columnKey]);
  const setLayout = (l: Layout) => {
    layouts.set(tableId, l);
    setLayoutState(l);
    try { localStorage.setItem(storageKey(tableId), JSON.stringify(l)); } catch { /* Storage can be disabled or full. */ }
  };
  const [drag, setDrag] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const { ordered, visible, sorted } = useMemo(() => applyLayout(rows, columns, layout), [rows, columns, layout]);
  const pages = pageSize ? Math.max(1, Math.ceil(sorted.length / pageSize)) : 1;
  const current = Math.min(page, pages);
  const shown = pageSize ? sorted.slice((current - 1) * pageSize, current * pageSize) : sorted;
  const move = (from: string, to: string) => {
    if (from === to) return;
    const order = ordered.map(c => c.id).filter(id => id !== from);
    order.splice(order.indexOf(to), 0, from);
    setLayout({ ...layout, order });
  };
  const toggleSort = (c: Column<T>) => {
    if (!c.sort) return;
    const s = layout.sort;
    setLayout({ ...layout, sort: s?.id !== c.id ? { id: c.id, desc: false } : s.desc ? undefined : { id: c.id, desc: true } });
  };
  const dragProps = (id: string) => ({
    draggable: true,
    onDragStart: (e: React.DragEvent) => { setDrag(id); e.dataTransfer.effectAllowed = 'move'; },
    onDragOver: (e: React.DragEvent) => { e.preventDefault(); },
    onDrop: (e: React.DragEvent) => { e.preventDefault(); if (drag) move(drag, id); setDrag(null); },
    onDragEnd: () => setDrag(null),
  });

  return <div className="min-w-0">
    <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
      <span>{sorted.length} records{layout.sort && ` · sorted by ${columns.find(c => c.id === layout.sort!.id)?.header} ${layout.sort.desc ? '↓' : '↑'}`} · drag headers to reorder</span>
      <div className="flex items-center gap-1">{toolbar}
        <Popover><PopoverTrigger asChild><Button variant="outline" size="default"><Columns3 className="size-4" />Customize columns</Button></PopoverTrigger>
          <PopoverContent align="end" className="w-64 p-2">
            <div className="mb-1 flex items-center justify-between px-1"><span className="text-xs font-medium text-muted-foreground">Choose and reorder columns. Saved automatically.</span><Button variant="ghost" size="icon" className="size-7" aria-label="Reset columns" title="Reset columns" onClick={() => setLayout(initial(columns))}><RotateCcw className="size-3.5" /></Button></div>
            <ul>{ordered.map(c => <li key={c.id} {...dragProps(c.id)} className={`flex cursor-grab items-center gap-2 rounded px-1 py-1.5 text-sm hover:bg-muted ${drag === c.id ? 'opacity-40' : ''}`}>
              <GripVertical className="size-4 text-muted-foreground" />
              <label className="flex flex-1 items-center gap-2"><input type="checkbox" disabled={c.locked} checked={!layout.hidden.includes(c.id)} onChange={e => setLayout({ ...layout, hidden: e.target.checked ? layout.hidden.filter(h => h !== c.id) : [...layout.hidden, c.id] })} />{c.header || 'Actions'}</label>
            </li>)}</ul>
          </PopoverContent>
        </Popover>
      </div>
    </div>
    <div className="overflow-x-auto rounded-sm border bg-card">
      <table className="w-full">
        <thead className="bg-muted/30"><tr>{visible.map(c => {
          const active = layout.sort?.id === c.id;
          return <th key={c.id} {...dragProps(c.id)} aria-sort={active ? (layout.sort!.desc ? 'descending' : 'ascending') : undefined} className={`${th} cursor-grab select-none whitespace-nowrap ${drag === c.id ? 'opacity-40' : ''}`}>
            {c.sort ? <button type="button" onClick={() => toggleSort(c)} className={`inline-flex items-center gap-1 uppercase hover:text-foreground ${active ? 'text-foreground' : ''}`}>{c.header}{active ? (layout.sort!.desc ? <ArrowDown className="size-3" /> : <ArrowUp className="size-3" />) : <ArrowUpDown className="size-3 opacity-40" />}</button> : c.header}
          </th>;
        })}</tr></thead>
        <tbody>{shown.map(r => <tr key={rowKey(r)} className={rowClassName?.(r) ?? 'hover:bg-muted/40'}>{visible.map(c => <td key={c.id} className={`${td} ${c.className ?? ''}`}>{c.cell(r)}</td>)}</tr>)}</tbody>
      </table>
      {!shown.length && <p className="p-10 text-center text-sm text-muted-foreground">{empty}</p>}
    </div>
    {pageSize && pages > 1 && <div className="mt-3 flex items-center justify-between text-sm"><span className="text-muted-foreground">Page {current} of {pages}</span><div className="flex gap-2"><Button variant="outline" size="sm" disabled={current <= 1} onClick={() => setPage(current - 1)}>Previous</Button><Button variant="outline" size="sm" disabled={current >= pages} onClick={() => setPage(current + 1)}>Next</Button></div></div>}
  </div>;
}
