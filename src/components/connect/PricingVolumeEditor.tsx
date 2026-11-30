import { Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from '@/components/ui/input-group';

export type PricingVolumeTable = { columns: { id: string; label: string }[]; rows: string[][] };

export function PricingVolumeEditor({ value, onChange }: { value: PricingVolumeTable | undefined; onChange: (value: PricingVolumeTable | undefined) => void }) {
  const table = value ?? { columns: [{ id: 'item', label: 'Item' }, { id: 'price', label: 'Unit price' }, { id: 'volume', label: 'Volume' }], rows: [['', '', '']] };
  const updateColumn = (columnIndex: number, label: string) => onChange({ ...table, columns: table.columns.map((column, index) => index === columnIndex ? { ...column, label } : column) });
  const removeColumn = (columnIndex: number) => onChange({
    columns: table.columns.filter((_, index) => index !== columnIndex),
    rows: table.rows.map(row => row.filter((_, index) => index !== columnIndex)),
  });
  const updateCell = (rowIndex: number, columnIndex: number, cell: string) => onChange({ ...table, rows: table.rows.map((row, index) => index === rowIndex ? row.map((item, col) => col === columnIndex ? cell : item) : row) });

  return <section className="space-y-3" aria-label="Pricing and volume table">
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div><h3 className="text-sm font-semibold">Pricing & volume</h3><p className="mt-1 text-xs text-muted-foreground">Build a schedule with editable column names and values.</p></div>
      <div className="flex gap-2"><Button type="button" size="sm" variant="outline" onClick={() => onChange({ ...table, columns: [...table.columns, { id: `col-${Date.now()}`, label: 'New column' }], rows: table.rows.map(row => [...row, '']) })}><Plus className="size-3.5"/>Add column</Button><Button type="button" size="sm" variant="outline" onClick={() => onChange({ ...table, rows: [...table.rows, table.columns.map(() => '')] })}><Plus className="size-3.5"/>Add row</Button></div>
    </div>
    <div className="overflow-x-auto rounded-md border">
      <table className="w-full min-w-[520px] border-collapse text-sm"><thead className="bg-muted/60"><tr>{table.columns.map((column, index) => <th key={column.id} className="min-w-36 border-b p-2 text-left font-medium"><label className="sr-only" htmlFor={`pv-head-${column.id}`}>Column {index + 1} name</label><InputGroup className="h-8 bg-background"><InputGroupInput id={`pv-head-${column.id}`} aria-label={`Column ${index + 1} name`} value={column.label} onChange={event => updateColumn(index, event.target.value)} className="min-w-0 px-2 font-medium"/><InputGroupAddon align="inline-end" className="!mr-0 pr-2"><InputGroupButton type="button" variant="ghost" size="icon-xs" className="mr-1" aria-label={`Remove ${column.label || `column ${index + 1}`} column`} title="Remove column" disabled={table.columns.length <= 1} onClick={() => removeColumn(index)}><Trash2 className="size-3.5"/></InputGroupButton></InputGroupAddon></InputGroup></th>)}<th className="w-10 border-b p-1"><span className="sr-only">Remove row</span></th></tr></thead><tbody>{table.rows.map((row, rowIndex) => <tr key={rowIndex}>{table.columns.map((column, columnIndex) => <td key={column.id} className="border-b p-1.5"><Input aria-label={`${column.label || `Column ${columnIndex + 1}`}, row ${rowIndex + 1}`} value={row[columnIndex] ?? ''} onChange={event => updateCell(rowIndex, columnIndex, event.target.value)} className="h-9" /></td>)}<td className="border-b p-1"><Button type="button" variant="ghost" size="icon" aria-label={`Remove row ${rowIndex + 1}`} onClick={() => onChange({ ...table, rows: table.rows.filter((_, index) => index !== rowIndex) })}><Trash2 className="size-4"/></Button></td></tr>)}</tbody></table>
    </div>
  </section>;
}
