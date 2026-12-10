# @ryp/scorecard-components

Shared React components for the RYP **Member Scorecard**. One source of truth
for scorecard rendering, used by:

- **`cct-dash`** (manager / leadership dashboard — `viewerRole="manager"`)
- **`cct-portal`** *My KPIs* tab (member self-view — `viewerRole="self"`)

Components are **presentational only**. Each takes a `data` prop the consumer
fetches itself; no data fetching happens inside the package.

## Status

- ~~Step 1 — scaffold + stubs.~~ Done.
- **Step 2 — extract (current).** Real implementations lifted from `cct-dash`'s
  Member Scorecard page; concrete `data` types; `recharts` as a peer dep.
- **Step 3 — refactor `cct-dash`** to import from this package (see the
  paired `extract-scorecard-to-package` branch in cct-dash).
- **Step 4 — add the *My KPIs* tab to `cct-portal`** consuming the same
  components with `viewerRole="self"` and a new `/api/cct/my-scorecard`
  endpoint.

## Exports

| Component | Role |
| --- | --- |
| `ScorecardHeader` | Primary metric tile (Service Rate %) |
| `ScorecardTile` | Supporting metric tile (Cases, Booked, CSAT, Productivity %, Actual hours, Time-between-calls, AHT, ASA) |
| `MonthlyTrendChart` | 12-month bars + trend line |
| `PeriodComparisonTable` | Rolling period comparison |
| `HourlyActivityHeatmap` | Last 7 days × hour, productivity % |

Each component takes `{ viewerRole, data, theme? }`:

```ts
type ViewerRole = 'manager' | 'self';
```

`theme` is optional — defaults to the cct-dash `BRAND` palette (`defaultTheme`
export). Pass an override to harmonise with a different portal's palette.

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
  "@ryp/scorecard-components": "github:ryp-tech/ryp-scorecard-components#main",
  "react": "^18.2.0",
  "react-dom": "^18.2.0",
  "recharts": "^2.12.0"
}
```

`react`, `react-dom`, and `recharts` are **peer deps** — consumers must
install them. The package's `prepare` script runs `vite build` after install,
so consumers get the built `dist/` even though it isn't committed.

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

## Conversation Quality (0.3.0)

The Conversation Quality views, **framework-agnostic**: the consumer supplies everything that describes its
scoring, so this public package contains none of it.

| Prop | What the consumer passes |
| --- | --- |
| `framework: CQFramework` | the outcomes, the detail outcome's groups and checkpoints, every checkpoint, the score bands and the baseline window (plain JSON: it can be served by an API) |
| `links?: CQLinks` | `caseUrl(call)`, `listenUrl(call)` and `scoreUrl(call)` builders, each given the whole row; a returned URL is used as is, and without a builder (or on null) no link is rendered |
| `loadCalls?: (cu) => Promise<CQCall[]>` | `ConversationQualityView` / `CoordinatorTable`: loads an opened coordinator's calls (e.g. with quotes); without it they come from `rows`, and on an error the rows show with a note |
| `copy?: CQCopy` | the hint text for each section and the booking-rate label; a missing key shows no hint |
| `theme?: Theme` | colour override (defaults to `defaultTheme`) |

| Export | Role |
| --- | --- |
| `ConversationQualityView` | every section below for `{ all, rows }` (all calls for the baseline; the picked range) |
| `OutcomeAverages`, `Outcome2Section`, `WeeklyTrend`, `CoordinatorTable`, `CallList`, `ScoreVsBooked`, `BookedByScore` | the individual sections |
| `CriteriaSection` | renders a criteria document passed as `md` (fetched from your own backend; nothing is bundled). Collapsed; `onOpen` fires when it is opened so `md` can be loaded only then, showing `version` and a loading line meanwhile (or `error`) |
| `createConversationQuality(framework)` | the pure maths: `summarise`, `weekly`, `baseline`, `byCoordinator`, `outcome2Detail`, `bookedByCheckpoint`, `bookedByBand`, … |
| `DateRangeSelector`, `filterByRange` | range picking (`react-day-picker` is a peer dependency, needed by any import of this package; import `react-day-picker/style.css` yourself) |
| `parseBlocks`, `parseInline`, `criteriaVersion` | the small, HTML-free markdown reader |
| `exampleFramework` | a synthetic framework for tests and previews; not a real scorecard |

Rows are `CQCall` objects. Every share, average and rate is weighted by the row's sample weight (`w`, or `wb` for
the baseline; missing = 1), counts are scored calls, and a figure on fewer than `MIN_CALLS` (10) scored calls is
blank.

**This repository is public.** `test/public-safety.test.ts` fails the build if `src/`, `dist/`, this README or
`package.json` contains a service URL, bucket, project or store name, or if a criteria document is bundled. All
tests use synthetic data only.
