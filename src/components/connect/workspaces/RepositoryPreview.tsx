import { useEffect, useState } from 'react';
import { Link } from '@tanstack/react-router';
import { ArrowUpRight, Download, X, FileText } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { useRequests } from '@/components/connect/RequestContext';
import { PdfReader } from './PdfReader';
import { newRepositoryState, fmtMoney, type RepositoryRow } from '@/data/contracts';

export function RepositoryPreview({ row, onClose }: { row: RepositoryRow; onClose: () => void }) {
  const context = useRequests();
  const record = context.repositoryRecords.find(r => r.id === row.id) ?? newRepositoryState(row);
  const revisions = record.files.flatMap(f => [...f.revisions].reverse().map(v => ({ ...v, key: `${f.id}:${v.version}` })));
  const [fileKey, setFileKey] = useState(() => revisions.find(v => v.mime === 'application/pdf')?.key ?? revisions[0]?.key ?? '');
  const file = revisions.find(v => v.key === fileKey) ?? revisions[0];
  const [pdfUrl, setPdfUrl] = useState('');
  useEffect(() => {
    if (!file?.dataUrl || file.mime !== 'application/pdf') { setPdfUrl(''); return; }
    const encoded = file.dataUrl.split(',')[1];
    if (!encoded) return;
    const bytes = Uint8Array.from(atob(encoded), c => c.charCodeAt(0));
    const url = URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' }));
    setPdfUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file?.dataUrl, file?.mime]);
  const details = [
    ['Supplier', row.supplier], ['Status', row.stage], ['Contract type', row.type],
    ['Committed value', fmtMoney(row.value)], ['Start', row.start || 'Not set'], ['End', row.end || 'Not set'],
    ['Owner', record.owner], ['Legal entity', row.legalEntity], ['Business unit', record.businessUnit],
    ['Version', String(row.version)], ['Cost center', record.costCenter || 'Unassigned'],
    ['Governing law', row.contract?.law ?? row.draft?.law ?? 'Not set'],
    ['Payment terms', `${row.contract?.paymentTerms ?? row.draft?.paymentDays ?? 'Not set'} days`],
    ['Confidentiality', record.confidentiality], ['Tags', record.tags || 'None'], ['Notes', record.notes || 'None'],
  ];
  return <aside aria-label="Contract preview" className="min-w-0 border bg-background lg:sticky lg:top-4 lg:self-start">
    <div className="flex items-start justify-between gap-2 border-b p-3">
      <div className="min-w-0"><p className="text-xs text-muted-foreground">{row.id} · {row.draft ? 'Contract draft' : 'Contract'}</p><h2 className="mt-1 break-words text-base font-semibold">{row.title}</h2></div>
      <div className="flex shrink-0"><Button asChild variant="ghost" size="icon" title="Open full contract"><Link to="/repository/$id" params={{id: row.id}} aria-label="Open full contract"><ArrowUpRight className="size-4"/></Link></Button><Button variant="ghost" size="icon" aria-label="Close contract preview" title="Close preview" onClick={onClose}><X className="size-4"/></Button></div>
    </div>
    <Tabs defaultValue="details" className="gap-0">
      <TabsList className="m-3"><TabsTrigger value="details">Details</TabsTrigger><TabsTrigger value="document"><FileText className="size-4"/>Document</TabsTrigger></TabsList>
      <TabsContent value="details" className="max-h-[65vh] overflow-y-auto px-3 pb-3"><dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">{details.map(([label,value])=><div key={label} className="min-w-0 border-b pb-2"><dt className="text-xs text-muted-foreground">{label}</dt><dd className="mt-1 break-words">{value}</dd></div>)}</dl><Button asChild variant="link" className="mt-2 px-0"><Link to="/repository/$id" params={{id:row.id}}>All metadata & versions <ArrowUpRight className="size-4"/></Link></Button></TabsContent>
      <TabsContent value="document" className="min-w-0">
        <div className="flex items-center gap-2 border-y p-3"><select aria-label="Document version" value={file?.key ?? ''} onChange={e=>setFileKey(e.target.value)} className="min-w-0 flex-1 rounded-sm border bg-background p-2 text-xs">{revisions.map(v=><option key={v.key} value={v.key}>{v.name} · v{v.version}</option>)}</select>{file&&<Button variant="ghost" size="icon" aria-label="Download document" title="Download document" onClick={()=>{const url=file.dataUrl||URL.createObjectURL(new Blob([file.text],{type:file.mime}));const a=document.createElement('a');a.href=url;a.download=file.name;a.click();if(!file.dataUrl)URL.revokeObjectURL(url);}}><Download className="size-4"/></Button>}</div>
        {file?.mime === 'application/pdf' ? (pdfUrl ? <PdfReader key={pdfUrl} url={pdfUrl}/> : <p className="p-4 text-sm text-muted-foreground">Loading PDF…</p>) : file?.text ? <pre className="h-[65vh] min-h-80 overflow-y-auto whitespace-pre-wrap break-words p-4 font-sans text-sm leading-relaxed">{file.text}</pre> : <div className="p-4 text-sm text-muted-foreground"><p>No readable PDF is attached.</p><Button asChild variant="link" className="px-0"><Link to="/repository/$id" params={{id:row.id}}>Manage contract files <ArrowUpRight className="size-4"/></Link></Button></div>}
      </TabsContent>
    </Tabs>
  </aside>;
}