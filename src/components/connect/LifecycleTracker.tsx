import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { LIFECYCLE_STEPS, LIFECYCLE_TRIGGERS } from "@/lib/lifecycle";

export function LifecycleTracker({ current, compact = false, status }: { current?: number; compact?: boolean; status?: string }) {
  return (
    <section aria-label="Contract lifecycle" className={`mb-6 rounded-sm border bg-card ${compact ? "p-3" : "p-5"}`}>
      {!compact && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-[11px] font-medium uppercase tracking-widest text-muted-foreground">Contract lifecycle</h2>
          <p className="text-xs text-muted-foreground">Triggers: {LIFECYCLE_TRIGGERS.join(" · ")}</p>
        </div>
      )}
      {status==='Terminated'&&<p className="mb-3 text-xs font-medium text-muted-foreground">Lifecycle closed · Terminated</p>}
      <ol className="flex items-start justify-between gap-1">
        {LIFECYCLE_STEPS.map((s, i) => {
          const done = current !== undefined && s.n < current;
          const now = current === s.n;
          return (
            <li key={s.n} className="flex flex-1 items-start">
              <Link to={s.to} className="group flex flex-1 flex-col items-center text-center">
                <span className={`flex items-center justify-center rounded-full font-semibold ${compact ? "h-7 w-7 text-xs" : "h-10 w-10"} ${now ? "bg-primary text-primary-foreground ring-4 ring-primary-soft" : done || current === undefined ? (s.n === 5 ? "bg-favorable text-primary-foreground" : "bg-secondary text-secondary-foreground") : "border bg-muted text-muted-foreground"}`}>{s.n}</span>
                <span className={`mt-2 font-semibold group-hover:underline ${compact ? "text-xs" : "text-sm"}`}>{s.title}</span>
                <span className="text-xs text-muted-foreground">{s.sub}</span>
              </Link>
              {i < LIFECYCLE_STEPS.length - 1 && <ArrowRight className={`shrink-0 text-muted-foreground ${compact ? "mt-1.5 size-4" : "mt-3 size-4"}`} />}
            </li>
          );
        })}
      </ol>
      {!compact && <p className="mt-4 rounded-sm bg-muted px-3 py-2 text-center text-xs font-medium">AI + Workflow Orchestration + Supplier &amp; Commercial Data</p>}
    </section>
  );
}
