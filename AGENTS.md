# Connect Contracts

- Keep this repository focused on the contract lifecycle application. Do not add unrelated One Connect apps as routes or navigation entries.
- Contract demo lifecycle records and procurement metadata stay session-only in `src/data/contracts.ts`; preserve `simulateAI` and do not persist them accidentally.
- `src/components/connect/AppShell.tsx` owns the Contracts navigation and shared layout. `src/routes/__root.tsx` wraps child routes with the shared providers and shell.
- Contract authoring, negotiation, approvals and signatures use immutable snapshots and explicit workflow gates. Preserve those gates and do not mutate executed seed records.
- Supplier and clause library records use the Supabase integration and open demo policies. Do not add secrets or service-role credentials to the client bundle or repository.
- Keep process center actions scoped to Contracts. Do not send emails or execute real contracts from prototype actions.
- Route files use TanStack file-based routing. `src/routeTree.gen.ts` is generated; do not edit it by hand.
