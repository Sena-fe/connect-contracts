import { isClosedContract } from '@/lib/close-out';
import { Link } from "@tanstack/react-router";
import { useMemo } from "react";
import { Pill } from "@/components/connect/primitives";
import { useRequests } from "@/components/connect/RequestContext";
import { MODULES } from "@/lib/modules";
import { usePersona } from '@/components/connect/PersonaContext';
import { notificationsForPersona } from '@/lib/personas';
import { NotificationLink } from '@/components/connect/NotificationLink';

function Column({ title, count, link, children }: { title: string; count: number; link: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="rounded-sm border bg-card p-3">
      <div className="mb-2 flex items-center justify-between"><h2 className="text-sm font-semibold">{title} <span className="text-muted-foreground">({count})</span></h2>{link}</div>
      <ul className="divide-y text-sm">{children}</ul>
    </section>
  );
}

export function HomeSnapshot() {
  const { notifications, spendTasks, repositoryRecords } = useRequests();
  const { persona } = usePersona();
  const coverageTasks = persona === 'Buyer' ? spendTasks.filter(t => t.status !== 'Covered') : [];
  const tasks = useMemo(() => (MODULES["my-tasks"]?.rows() ?? []).filter(r => !r.contractId || !isClosedContract(r.contractId, repositoryRecords)), [repositoryRecords]);
  const requests = useMemo(() => (MODULES["my-requests"]?.rows() ?? []).filter(r => !r.contractId || !isClosedContract(r.contractId, repositoryRecords)), [repositoryRecords]);
  const unread = notificationsForPersona(persona, notifications).filter((n) => !n.read);
  const more = "text-xs font-medium hover:underline";
  return (
    <div className="mb-4 grid gap-3 lg:grid-cols-3">
      <Column title="My tasks" count={tasks.length + coverageTasks.length} link={<Link to="/my-tasks" className={more}>View all</Link>}>
        {coverageTasks.slice(0, 3).map(t => <li key={t.id} className="py-2"><Link to="/my-tasks" search={{ taskId: t.id }} className="font-medium hover:underline">Commercial coverage · {t.supplier}</Link><p className="truncate text-xs text-muted-foreground">Demo USD {t.amount.toLocaleString('en-US')} · {t.status} · {t.owner}</p></li>)}
        {tasks.slice(0, Math.max(0, 3 - coverageTasks.length)).map((t) => <li key={t.id} className="py-2"><Link to="/repository/$id" params={{ id: t.contractId ?? "" }} className="font-medium hover:underline">{t.cells["Task"]}</Link><p className="truncate text-xs text-muted-foreground">{t.cells["Contract"]} · Due {t.cells["Due"]}</p></li>)}
      </Column>
      <Column title="My requests" count={requests.length} link={<Link to="/my-requests" className={more}>View all</Link>}>
        {requests.slice(0, 3).map((r) => <li key={r.id} className="flex items-center justify-between gap-2 py-2"><Link to="/repository/$id" params={{ id: r.contractId ?? "" }} className="truncate font-medium hover:underline">{r.cells["Contract"]}</Link><Pill>{r.status}</Pill></li>)}
      </Column>
      <Column title="Notifications & alerts" count={unread.length} link={<Link to="/notifications" className={more}>View all</Link>}>
        {unread.slice(0, 3).map((n) => <li key={n.id} className="py-2"><NotificationLink record={n} className="font-medium hover:underline">{n.title}</NotificationLink><p className="truncate text-xs text-muted-foreground">{n.body}</p></li>)}
        {!unread.length && <li className="py-2 text-muted-foreground">All caught up.</li>}
      </Column>
    </div>
  );
}
