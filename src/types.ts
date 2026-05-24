/**
 * Who is looking at this scorecard?
 *
 * - `manager`: leadership / dashboard view. Shows named ranks and peer
 *   counts as cct-dash does today (`Team median: X. Rank Y of N.`).
 * - `self`:    member viewing their own scorecard. Shows median + percentile
 *   band only — no named peers, no rank counts (`Team median: X. Top tertile.`).
 *
 * Every component takes this prop. Cultural principle (non-negotiable):
 * celebrate in public, coach in private. Members never see named peers'
 * numbers or ranks; manager dashboard stays manager-only.
 */
export type ViewerRole = 'manager' | 'self';

/** Tertile band for self-view; never exposes named peers. */
export type PercentileBand = 'top-tertile' | 'middle-tertile' | 'bottom-tertile';

/** Manager-mode peer context — rank + total. Never passed for `self`. */
export interface ManagerContext {
  /** Pre-formatted median display value (e.g. "175" or "4.85"). */
  median: string;
  /** 1-based rank within the active peer cohort. */
  rank: number;
  /** Total active peers (the "of N" in "Rank Y of N"). */
  n: number;
}

/** Self-mode peer context — median + tertile band, no rank, no peer count. */
export interface SelfContext {
  median: string;
  band: PercentileBand;
}

export type TileContext = ManagerContext | SelfContext;

// --- Tile data ---

export interface ScorecardHeaderData {
  /** Display title (typically the person's name on the manager view). */
  title: string;
  /** Pre-formatted primary value (e.g. "85.4"). Caller decides precision + em-dash for null. */
  value: string;
  /** Optional suffix (e.g. "%"). */
  suffix?: string;
  /** Tooltip / info hover text. */
  hint?: string;
  /** Fallback sub-line when no `context` is provided (e.g. the metric label). */
  sub?: string;
  /** Optional peer context. Pass `ManagerContext` for `manager`, `SelfContext` for `self`. */
  context?: TileContext | null;
}

export interface ScorecardTileData {
  title: string;
  /** Pre-formatted value. Caller decides precision + em-dash for null. */
  value: string;
  suffix?: string;
  /** Optional value colour (caller decides via thresholds). */
  color?: string;
  /** Static target text under the value (e.g. "80%"). Rendered as "Target: …". */
  target?: string;
  /** Free-form sub-text (e.g. "1234 min / 5678 min"). */
  sub?: string;
  hint?: string;
  context?: TileContext | null;
}

// --- Monthly trend ---

export interface MonthlyTrendPoint {
  /** ISO-ish month key (e.g. "2026-04"). Display uses `month.slice(5)` to match cct-dash. */
  month: string;
  cases: number;
  rate: number;
}

export interface MonthlyTrendData {
  monthly: MonthlyTrendPoint[];
  /** All-time service rate reference line. */
  allTimeRate?: number | null;
}

// --- Period comparison ---

export interface PeriodComparisonRow {
  period: string;
  cases: number;
  converted: number;
  rate: number;
}

export interface PeriodComparisonData {
  periods: PeriodComparisonRow[];
  allTimeRate?: number | null;
  /** Custom ordering; defaults to {'180-365d':1,'90-180d':2,'last 90':3}. */
  periodOrder?: Record<string, number>;
  /** Optional rate colour resolver (caller's thresholds). Defaults to theme.charcoal. */
  rateColor?: (rate: number) => string;
}

// --- Hourly activity ---

export interface HourlyActivityCell {
  /** ISO day-of-week as cct-dash uses it: 1=Sun..7=Sat. */
  day_num: number;
  /** AEST hour 0..23 (rendered range is 6..23 to match cct-dash). */
  hour_aest: number;
  phone_min: number;
  task_min: number;
  /** Productive % 0..100. */
  productive_pct: number;
  call_count: number;
  task_count: number;
}

export interface HourlyActivityData {
  cells: HourlyActivityCell[];
}
