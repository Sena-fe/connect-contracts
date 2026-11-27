import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

export function PdfReader({ url }: { url: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [error, setError] = useState('');
  useEffect(() => {
    let disposed = false;
    let cleanup = () => {};
    async function render() {
      try {
        const pdfjs = await import('pdfjs-dist');
        pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;
        const loading = pdfjs.getDocument({ url });
        cleanup = () => { void loading.destroy(); };
        const document = await loading.promise;
        if (disposed) { cleanup(); return; }
        setTotal(document.numPages);
        const pdfPage = await document.getPage(page);
        const element = canvas.current;
        if (!element || disposed) return;
        const viewport = pdfPage.getViewport({ scale: 1.5 });
        element.width = viewport.width;
        element.height = viewport.height;
        await pdfPage.render({ canvas: element, viewport }).promise;
      } catch {
        if (!disposed) setError('This PDF could not be displayed. Download the document to read it.');
      }
    }
    void render();
    return () => { disposed = true; cleanup(); };
  }, [url, page]);
  return <div>
    <div className="flex items-center justify-center gap-3 border-b py-1"><Button variant="ghost" size="icon" title="Previous page" aria-label="Previous PDF page" disabled={page<=1} onClick={()=>setPage(p=>p-1)}><ChevronLeft className="size-4"/></Button><span className="text-xs tabular-nums">{page} / {total || '…'}</span><Button variant="ghost" size="icon" title="Next page" aria-label="Next PDF page" disabled={page>=total} onClick={()=>setPage(p=>p+1)}><ChevronRight className="size-4"/></Button></div>
    <div className="h-[65vh] min-h-80 overflow-auto bg-muted p-2">{error ? <p role="alert" className="text-sm">{error}</p> : <canvas ref={canvas} aria-label={`PDF page ${page}`} className="h-auto w-full bg-background"/>}</div>
  </div>;
}