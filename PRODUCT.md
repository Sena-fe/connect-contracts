# Product context

## Current product

Connect Contracts is the standalone contract lifecycle experience extracted from One Connect Platform. Its current scope includes contract intake, authoring, negotiation, approvals, signatures, repository, clauses, suppliers, obligations, renewals, and commercial management. The repository is intentionally focused on Contracts and should not grow into the other One Connect apps.

## V2 direction

- Versioning: V1 remains on `main` at the current root URL; V2 is developed independently on branch `v2` and published under `/v2/` so both versions can be tested side by side.
- V2 starts as a copy of the current app. Keep subsequent V2 product changes on the `v2` branch unless the product owner explicitly chooses another approach.
- Product vision: TBD with the product owner.
- Primary users and roles: TBD.
- User problems and jobs to be done: TBD.
- V2 objectives and success measures: TBD.
- Approved V2 features and flows: TBD; implement only after the user defines them.
- Data, integration, and deployment requirements for V2: TBD.

## Existing prototype constraints

- Demo contract lifecycle records and procurement metadata are session-only in `src/data/contracts.ts`.
- Supplier and clause library experiences use the Supabase integration.
- Prototype actions must not send real emails, execute contracts, or imply that simulated data is persisted.
- Contract authoring, negotiation, approvals, and signatures use snapshots and workflow gates; executed seed records are immutable.

This document records known repository context, not unapproved V2 requirements. Update TBD items only from decisions made by the product owner.
