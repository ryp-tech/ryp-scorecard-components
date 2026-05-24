# @ryp/scorecard-components

Shared React components for the RYP **Member Scorecard**. One source of truth
for scorecard rendering, used by:

- **`cct-dash`** (manager / leadership dashboard — `viewerRole="manager"`)
- **`cct-portal`** *My KPIs* tab (member self-view — `viewerRole="self"`)

Components are **presentational only**. Each takes a `data` prop the consumer
fetches itself; no data fetching happens inside the package.

## Status

- **Step 1 — scaffold + stubs (current).** Package builds; all five components
  exported as typed stubs.
- **Step 2 — extract.** Lift the real implementations from `cct-dash`'s
  Member Scorecard page (one PR per component or one big PR, TBD).
- **Step 3 — refactor `cct-dash`** to import from this package.
- **Step 4 — add the *My KPIs* tab to `cct-portal`** consuming the same components.

## Exports

| Component | Role |
| --- | --- |
| `ScorecardHeader` | Primary metric tile (Service Rate %) |
| `ScorecardTile` | Supporting metric tile (Cases, Booked, CSAT, Productivity %, Actual hours, Time-between-calls, AHT, ASA) |
| `MonthlyTrendChart` | 12-month bars + trend line |
| `PeriodComparisonTable` | Rolling period comparison |
| `HourlyActivityHeatmap` | Last 7 days × hour, productivity % |

Each component takes `{ viewerRole, data }`:

```ts
type ViewerRole = 'manager' | 'self';
```

`viewerRole` switches the comparative copy:
- `manager`: shows named ranks and peer counts as cct-dash does today
  (e.g. *"Team median: 175. Rank 18 of 22"*).
- `self`: shows **median + percentile band only** — no named peers, no rank
  counts (e.g. *"Team median: 175. Top tertile"*).

**Cultural principle:** celebrate in public, coach in private. Members never
see named peers' numbers or ranks. The manager dashboard stays manager-only;
CCT Portal users never get a link to it.

## Install (git URL)

```jsonc
// package.json
"dependencies": {
  "@ryp/scorecard-components": "github:<owner>/ryp-scorecard-components#main"
}
```

The package's `prepare` script runs `vite build` after install, so consumers
get the built `dist/` even though it isn't committed.

## Consumer Tailwind setup

When the components ship Tailwind class strings (Step 2 onward), consumers
must add this package to their `tailwind.config.*` `content` glob so the
classes survive the JIT purge:

```js
content: [
  './index.html',
  './src/**/*.{js,ts,jsx,tsx}',
  './node_modules/@ryp/scorecard-components/dist/**/*.{js,cjs}',
],
```

## Local develop

```bash
npm install
npm run build      # vite library build -> dist/index.{js,cjs,d.ts}
npm run typecheck  # tsc --noEmit
```

## Architecture rationale

See the Phase 2 spec (CCT Portal *My KPIs*). One package > duplicating the
scorecard in cct-portal; presentational-only > pulling data fetching into the
package; `viewerRole` prop > forking the components per audience.
