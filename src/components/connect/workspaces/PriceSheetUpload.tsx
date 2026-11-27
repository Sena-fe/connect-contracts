import { useRef, useState } from 'react';
import { Download, Upload } from 'lucide-react';
import { toast } from 'sonner';
import Papa from 'papaparse';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { useRequests } from '@/components/connect/RequestContext';
import { usePersona } from '@/components/connect/PersonaContext';
import { canAct } from '@/lib/personas';
import { reviewPriceSheetCSV } from '@/lib/price-sheet-import';
import type { MaterialPrice } from '@/data/contracts';

export function PriceSheetUpload({ contractId, onFill }: { contractId: string; onFill?: (updates: MaterialPrice[]) => void }) {
  const { prices, savePrice } = useRequests();
  const { persona } = usePersona();
  const input = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [review, setReview] = useState<ReturnType<typeof reviewPriceSheetCSV> | null>(null);
  const [reading, setReading] = useState(false);
  if (!onFill && !canAct(persona, 'priceSheet.edit')) return null;
  async function upload(file: File) {
    setReview(null); setName(file.name); setReading(true);
    try {
      if (!file.name.toLowerCase().endsWith('.csv') || file.size > 2_000_000) throw new Error('Choose a CSV file smaller than 2 MB.');
      setReview(reviewPriceSheetCSV(await file.text(), contractId, prices, `${persona} · L. Coelho`, file.name));
    } catch (error) { setReview({ updates: [], errors: [error instanceof Error ? error.message : 'Could not read this file.'] }); }
    finally { setReading(false); }
  }
  function template() {
    const csv = Papa.unparse(prices.filter(p => p.agreementId === contractId).map(p => {
      const r = p.revisions.at(-1);
      return { Agreement: contractId, Material: p.material, Description: p.description, UOM: p.uom, 'Price unit': p.priceUnit, Currency: p.currency, 'Current price': r?.price, 'Valid from': r?.effectiveFrom, 'Valid to': r?.effectiveTo };
    }));
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    const a = document.createElement('a'); a.href = url; a.download = `${contractId}-price-sheet.csv`; a.click(); URL.revokeObjectURL(url);
  }
  return <>
    <Button variant="outline" onClick={() => { setReview(null); setName(''); setOpen(true); }}><Upload className="size-4" />{onFill ? 'Fill from CSV' : 'Upload and apply now'}</Button>
    <Dialog open={open} onOpenChange={setOpen}><DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-2xl">
      <DialogTitle>Upload price sheet</DialogTitle><DialogDescription>{contractId} · CSV · Existing materials · Session-only revisions</DialogDescription>
      <Button variant="outline" onClick={template}><Download className="size-4" />Download current sheet</Button>
      <div className="rounded-md border-2 border-dashed p-6 text-center" onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); const file = e.dataTransfer.files[0]; if (file && !reading) void upload(file); }}>
        <Button variant="ghost" disabled={reading} onClick={() => input.current?.click()}><Upload className="size-4" />{reading ? 'Reading…' : 'Choose CSV or drag and drop'}</Button>
        {name && <p className="mt-2 break-words text-sm text-muted-foreground">{name}</p>}
        <input ref={input} aria-label="Price sheet CSV" className="hidden" type="file" accept=".csv" onChange={e => { const file = e.target.files?.[0]; if (file) void upload(file); e.target.value = ''; }} />
      </div>
      {review?.errors.length ? <ul role="alert" className="text-sm text-unfavorable">{review.errors.map((e, i) => <li key={i}>{e}</li>)}</ul> : review && <div className="space-y-2"><h3 className="text-sm font-semibold">Review {review.updates.length} material revisions</h3>{review.updates.map(p => { const r = p.revisions.at(-1); return <div key={p.id} className="flex flex-wrap justify-between gap-2 border-b py-2 text-sm"><span>{p.material} · {p.description}</span><span>{r?.price} {p.currency} · {r?.effectiveFrom} → {r?.effectiveTo}</span></div>; })}</div>}
      <Button disabled={reading || !review?.updates.length || Boolean(review.errors.length)} onClick={() => {
        if (!review || review.errors.length) return;
        if (onFill) { onFill(review.updates); setOpen(false); return; }
        review.updates.forEach(savePrice); setOpen(false); toast.success(`${review.updates.length} material revisions saved · session only`);
      }}>{onFill ? 'Fill edition' : 'Apply price revisions'}</Button>
    </DialogContent></Dialog>
  </>;
}