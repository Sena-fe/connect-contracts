# Connect Contracts

Standalone procurement contract lifecycle application, extracted from One Connect Platform. This repository keeps the Contracts experience: intake, authoring, negotiation, approvals, signature, repository, clauses, suppliers, obligations, renewals and commercial management.

Other One Connect apps such as Requestor, MDM, Ops, Vendor and Tech Team Manager are not included as application routes.

## Development

Requirements: Bun 1.x and Node.js 22 or newer.

```sh
bun install --frozen-lockfile
bun run dev
```

The demo lifecycle data stays in browser session state. Supplier and clause library pages use Supabase. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` in a local `.env` file to connect those pages to a Supabase project. Never commit `.env` or service-role keys.

## Checks

```sh
bun run build
bun run test
```

## Source

This standalone app was separated from [OneConnectPlatform](https://github.com/lucacoelhosilva/oneconnectplatform). The original checkout remains unchanged.
