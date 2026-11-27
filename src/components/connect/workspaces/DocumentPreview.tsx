import type { ReactNode } from 'react';
import { FileText } from 'lucide-react';
import { Pill } from '@/components/connect/primitives';

export function DocumentPreview({ title, status, children, className = '' }: { title: string; status: string; children: ReactNode; className?: string }) {
  return <aside aria-label={title} className={`flex min-w-0 flex-col overflow-hidden rounded-lg border bg-muted/40 ${className}`}>
    <div className="flex flex-wrap items-center justify-between gap-2 border-b bg-card px-4 py-3 text-xs"><span className="flex items-center gap-2 font-semibold"><FileText className="size-4" />{title}</span><Pill>{status}</Pill></div>
    <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-6"><article className="mx-auto max-w-[680px] rounded-sm bg-card px-5 py-8 text-sm leading-relaxed shadow-md sm:px-8">{children}</article></div>
  </aside>;
}