import { useRef, useState } from 'react';
import { FileText, Upload, X } from 'lucide-react';

/** Drag-and-drop or click-to-browse zone for the supplier's own contract document. */
export function FileDrop({ fileName, onFile, onSelect, accept = '.pdf,.docx,.txt', label = 'Supplier document' }: { fileName: string; onFile: (name: string) => void; onSelect?: (file: File) => void; accept?: string; label?: string }) {
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  if (fileName) return (
    <div className="flex items-center gap-3 rounded-md border bg-muted/40 px-3 py-2 text-sm">
      <FileText className="h-5 w-5 text-primary" />
      <span className="flex-1 truncate font-medium">{fileName}</span>
      <button type="button" aria-label="Remove supplier document" onClick={() => onFile('')} className="rounded p-1 hover:bg-muted"><X className="h-4 w-4" /></button>
    </div>
  );
  return (
    <div role="button" tabIndex={0} aria-label={`Upload ${label.toLowerCase()}`}
      onClick={() => input.current?.click()}
      onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') input.current?.click(); }}
      onDragOver={e => { e.preventDefault(); setOver(true); }}
      onDragLeave={() => setOver(false)}
      onDrop={e => { e.preventDefault(); setOver(false); const f = e.dataTransfer.files?.[0]; if (f) { onFile(f.name); onSelect?.(f); } }}
      className={`flex cursor-pointer flex-col items-center gap-1 rounded-md border-2 border-dashed px-4 py-6 text-center text-sm transition-colors ${over ? 'border-primary bg-primary/5' : 'hover:border-primary/60 hover:bg-muted/40'}`}>
      <Upload className="h-5 w-5 text-muted-foreground" />
      <span><span className="font-medium text-primary">Choose file</span> or drag and drop</span>
      <span className="text-xs text-muted-foreground">{label} · PDF, DOCX or TXT</span>
      <input ref={input} type="file" accept={accept} className="hidden" onChange={e => { const f = e.target.files?.[0]; if (f) { onFile(f.name); onSelect?.(f); } e.target.value = ''; }} />
    </div>
  );
}
