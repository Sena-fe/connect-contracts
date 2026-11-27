import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Search, Settings2 } from "lucide-react";
import { PageHeader, Panel } from "@/components/connect/primitives";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { useRequests } from "@/components/connect/RequestContext";
import { ProcessCard, useProcessCenter } from "@/components/connect/ProcessCenter";
import { pageHead } from "@/lib/meta";
import { NOTIFICATION_PREFERENCES } from "@/lib/notifications";
import { PROCESS_MODULES, filterProcess, groupOf, type ProcessGroup, type ProcessModule } from "@/lib/process-center";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/notifications")({
  head: pageHead("Process Center", "Review and act on contract lifecycle notifications."),
  component: ProcessCenterPage,
});

const GROUPS: ProcessGroup[] = ["Needs action", "Waiting on others", "Done"];

function ProcessCenterPage() {
  const { saveNotificationPref, notificationPrefs } = useRequests();
  const pc = useProcessCenter();
  const [module, setModule] = useState<ProcessModule | "All">("All");
  const [query, setQuery] = useState("");
  const rows = useMemo(() => filterProcess(pc.items, pc.log, { module, group: "All", query }), [pc.items, pc.log, module, query]);
  const count = (g: ProcessGroup) => pc.items.filter((i) => groupOf(i, pc.log) === g).length;

  return (
    <>
      <PageHeader eyebrow="Support" title="Process Center" description="Contract lifecycle decisions waiting for your review. Act here or open the full record." />

      <div className="mb-4 flex flex-wrap gap-x-6 gap-y-2 border-y py-2 text-xs">
        {GROUPS.map((g) => (
          <div key={g} className="flex items-baseline gap-2"><span className="text-muted-foreground">{g}</span><span className="text-sm font-semibold">{count(g)}</span></div>
        ))}
      </div>

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="flex flex-wrap gap-1">
          {(["All", ...PROCESS_MODULES] as const).map((m) => (
            <button key={m} type="button" onClick={() => setModule(m)} className={cn("rounded-full border px-3 py-1 text-xs", module === m ? "border-primary bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted")}>{m}</button>
          ))}
        </div>
        <div className="relative min-w-56 flex-1">
          <Search className="absolute left-3 top-2.5 size-4 text-muted-foreground" />
          <Input aria-label="Search process items" placeholder="Search title, supplier or ID" className="pl-9" value={query} onChange={(e) => setQuery(e.target.value)} />
        </div>
      </div>

      {GROUPS.map((g) => {
        const list = rows.filter((i) => groupOf(i, pc.log) === g);
        if (g === "Done" && !list.length) return null;
        return (
          <Panel key={g} title={g} description={`${list.length} item${list.length === 1 ? "" : "s"}`} padded={false}>
            {!list.length && <p className="px-4 py-8 text-center text-sm text-muted-foreground">Nothing here.</p>}
            {list.map((item) => <ProcessCard key={item.id} item={item} run={pc.run} log={pc.log} record={pc.record} />)}
          </Panel>
        );
      })}

      <Panel title="Alert preferences" description="Choose which Contracts alert channels you follow. Changes apply to this demo session only." padded={false}>
        <div id="preferences" className="scroll-mt-24 divide-y">
          {NOTIFICATION_PREFERENCES.map((pref) => (
            <label key={pref.kind} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
              <span className="min-w-0">
                <span className="flex items-center gap-2 text-sm font-medium"><Settings2 className="size-3.5 text-muted-foreground" /> {pref.label}</span>
                <span className="mt-0.5 block text-xs text-muted-foreground">{pref.note}</span>
              </span>
              <Switch aria-label={`${pref.label} notifications`} checked={notificationPrefs.includes(pref.kind)}
                onCheckedChange={(checked) => { saveNotificationPref(pref.kind, checked); toast(`${pref.label} ${checked ? "enabled" : "muted"}.`); }} />
            </label>
          ))}
        </div>
      </Panel>
    </>
  );
}
