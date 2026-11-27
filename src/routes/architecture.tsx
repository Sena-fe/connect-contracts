import { createFileRoute } from "@tanstack/react-router";
import { ArrowLeft, ArrowLeftRight, ArrowRight } from "lucide-react";
import { PageHeader, Panel, Pill } from "@/components/connect/primitives";
import { pageHead } from "@/lib/meta";

export const Route = createFileRoute("/architecture")({
  head: pageHead("Architecture", "How Connect Contracts connects to the ERP, Ariba, Brewdata and the wider Connect environment (demo view)."),
  component: Page,
});

function Page() {
  return (
    <>
      <PageHeader
        eyebrow="Settings"
        title="Architecture"
        description="How this tool sits between the ERP landscape, sourcing and the One Connect environment in this demo."
        right={<Pill tone="neutral">Illustrative · no live connections</Pill>}
      />

      <Panel title="System landscape" description="Connect Contracts exchanges supplier, contract, price and spend data with the surrounding systems." padded={false}>
        <div className="overflow-x-auto p-4">
          <svg viewBox="0 0 1040 620" className="mx-auto h-auto w-full max-w-5xl min-w-[760px]" role="img" aria-label="Architecture diagram: ERP, SAP Ariba and Brewdata exchange data with Connect Contracts, which syncs with the One Connect platform">
            <defs>
              <marker id="arch-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                <path d="M0,0 L10,5 L0,10 z" fill="currentColor" />
              </marker>
            </defs>

            {/* ERP <-> Connect Contracts */}
            <line x1={250} y1={66} x2={410} y2={272} className="stroke-muted-foreground" strokeWidth={1.5} markerEnd="url(#arch-arrow)" />
            <line x1={410} y1={312} x2={250} y2={104} className="stroke-muted-foreground" strokeWidth={1.5} markerEnd="url(#arch-arrow)" />
            <line x1={410} y1={356} x2={250} y2={140} className="stroke-muted-foreground" strokeWidth={1.5} markerEnd="url(#arch-arrow)" />
            <FlowLabel x={318} y={138}>Supplier master data</FlowLabel>
            <FlowLabel x={352} y={214}>Active contracts</FlowLabel>
            <FlowLabel x={352} y={296}>Price sheets</FlowLabel>

            {/* SAP Ariba <-> Connect Contracts */}
            <line x1={250} y1={322} x2={410} y2={332} className="stroke-muted-foreground" strokeWidth={1.5} markerStart="url(#arch-arrow)" markerEnd="url(#arch-arrow)" />
            <FlowLabel x={325} y={348}>Awards & contracts sync</FlowLabel>

            {/* Brewdata -> Connect Contracts */}
            <line x1={250} y1={520} x2={410} y2={388} className="stroke-muted-foreground" strokeWidth={1.5} markerEnd="url(#arch-arrow)" />
            <FlowLabel x={330} y={472}>Spend per supplier</FlowLabel>

            {/* Connect Contracts <-> One Connect platform */}
            <line x1={640} y1={330} x2={790} y2={330} className="stroke-muted-foreground" strokeWidth={1.5} markerStart="url(#arch-arrow)" markerEnd="url(#arch-arrow)" />
            <FlowLabel x={715} y={312}>Live Connect sync</FlowLabel>

            {/* Nodes */}
            <Node x={40} y={40} w={210} h={110} title="ERP (SAP)" sub="Supplier master · POs · invoices" />
            <Node x={40} y={260} w={210} h={110} title="SAP Ariba" sub="Sourcing awards & contracts" />
            <Node x={40} y={470} w={210} h={110} title="Brewdata" sub="Spend per supplier" />
            <Node x={410} y={250} w={230} h={160} title="Connect Contracts" sub="Procurement & contract lifecycle" hub />
            <Node x={790} y={270} w={210} h={120} title="One Connect platform" sub="Buyers · Sourcing · Analytics" />
          </svg>
        </div>
      </Panel>

      <Panel title="What each connection does" description="Every flow shown above, in words." padded={false}>
        <div className="grid gap-px bg-border sm:grid-cols-2 xl:grid-cols-3">
          {FLOWS.map((f) => (
            <div key={f.title} className="bg-card p-4">
              <div className="flex items-center gap-2">
                <f.icon className="size-4 shrink-0 text-primary" />
                <span className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">{f.direction}</span>
              </div>
              <h3 className="mt-1.5 text-sm font-semibold">{f.title}</h3>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{f.note}</p>
            </div>
          ))}
        </div>
      </Panel>
    </>
  );
}

function FlowLabel({ x, y, children }: { x: number; y: number; children: string }) {
  const w = children.length * 6.4 + 16;
  return (
    <g>
      <rect x={x - w / 2} y={y - 10} width={w} height={20} rx={5} className="fill-card stroke-border" strokeWidth={1} />
      <text x={x} y={y + 4} textAnchor="middle" className="fill-foreground text-[10px] font-medium">{children}</text>
    </g>
  );
}

function Node({ x, y, w, h, title, sub, hub = false }: { x: number; y: number; w: number; h: number; title: string; sub: string; hub?: boolean }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={10} className={hub ? "fill-primary-soft stroke-primary" : "fill-card stroke-border"} strokeWidth={hub ? 2 : 1} />
      <text x={x + w / 2} y={y + h / 2 - 4} textAnchor="middle" className={`text-[13px] font-semibold ${hub ? "fill-primary" : "fill-foreground"}`}>{title}</text>
      <text x={x + w / 2} y={y + h / 2 + 14} textAnchor="middle" className="fill-muted-foreground text-[10px]">{sub}</text>
    </g>
  );
}

const FLOWS = [
  { icon: ArrowRight, direction: "ERP → Contracts", title: "Supplier master data", note: "The ERP feeds supplier master data into this tool, keeping the supplier directory current." },
  { icon: ArrowLeft, direction: "Contracts → ERP", title: "Active contracts", note: "Active contracts flow from this tool back into the ERP for purchasing and compliance." },
  { icon: ArrowLeft, direction: "Contracts → ERP", title: "Price sheets", note: "Agreement price sheets push current material prices into the ERP conditions." },
  { icon: ArrowRight, direction: "Brewdata → Contracts", title: "Spend per supplier", note: "Brewdata feeds spend per supplier, powering alerts, analytics and the supplier 360 view." },
  { icon: ArrowLeftRight, direction: "Ariba ↔ Contracts", title: "Awards & contracts sync", note: "Ariba syncs with this tool so sourcing awards and their contracts are fed in and kept aligned." },
  { icon: ArrowLeftRight, direction: "Contracts ↔ One Connect", title: "Whole Connect environment", note: "This tool stays synced with the whole Connect environment — Buyers, Sourcing and shared services." },
] as const;
