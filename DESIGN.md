# Design principles

## Direction

- Build a mature enterprise contract product with clear information hierarchy, readable typography, purposeful density, aligned layouts, and restrained visual decoration.
- Keep interactions predictable and reveal secondary detail progressively.
- Use Linear, Stripe, Attio, Notion, and Raycast as references for quality in their respective strengths, never as visual templates.
- Avoid gratuitous gradients, glass effects, card proliferation, arbitrary rounding, decorative badges, meaningless icons, generic filler copy, and excessive whitespace in data-heavy areas.

## Existing implementation baseline

- Styling: Tailwind CSS v4 with CSS variables in `src/styles.css`.
- Component conventions: shadcn/ui New York style, Radix primitives, and Lucide icons (`components.json`).
- Type: Figtree with system sans-serif fallbacks.
- Accent: Connect yellow on neutral surfaces; semantic favorable/unfavorable and chart tokens are already defined in `src/styles.css`.
- Shared application layout and Contracts navigation live in `src/components/connect/AppShell.tsx`.
- Reuse existing tokens and components before adding new patterns or dependencies.

## Quality expectations

- Support keyboard navigation, visible focus, accessible names, adequate contrast, responsive layouts, and useful loading, empty, error, success, and disabled states.
- Keep styling consistent with established tokens. If a new durable token or shared component pattern is approved, record it here and implement it in the design system.
- No new product direction or visual rebrand has been approved for V2 yet; confirm with the user before making broad identity changes.
