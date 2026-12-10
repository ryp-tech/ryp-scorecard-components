// Public API.
//
// One source of truth for the RYP Member Scorecard. Components are
// presentational only — each takes a `data` prop the consumer fetches
// itself (no fetching inside the package). `viewerRole` switches the
// comparative copy between the manager (cct-dash) and self (cct-portal)
// views: members never see named peers' numbers or ranks.

export type {
  ViewerRole,
  PercentileBand,
  TileContext,
  ManagerContext,
  SelfContext,
  ScorecardHeaderData,
  ScorecardTileData,
  MonthlyTrendData,
  MonthlyTrendPoint,
  PeriodComparisonData,
  PeriodComparisonRow,
  HourlyActivityData,
  HourlyActivityCell,
} from './types';

export { defaultTheme } from './theme';
export type { Theme } from './theme';

export { ScorecardHeader } from './ScorecardHeader';
export type { ScorecardHeaderProps } from './ScorecardHeader';

export { ScorecardTile } from './ScorecardTile';
export type { ScorecardTileProps } from './ScorecardTile';

export { MonthlyTrendChart } from './MonthlyTrendChart';
export type { MonthlyTrendChartProps } from './MonthlyTrendChart';

export { PeriodComparisonTable } from './PeriodComparisonTable';
export type { PeriodComparisonTableProps } from './PeriodComparisonTable';

export { HourlyActivityHeatmap } from './HourlyActivityHeatmap';
export type { HourlyActivityHeatmapProps } from './HourlyActivityHeatmap';

// ── Conversation Quality (0.3.0) ────────────────────────────────────────────────────────────────────────
// Framework-agnostic: the consumer passes its scoring framework, link builders and hint text. This public
// package ships none of them (only a synthetic `exampleFramework` for tests and docs).
export type {
  CQCall, CQFramework, CQGate, CQGroup, CQDetailCheckpoint, CQCheckpoint, CQScoreBand, CQLinks, CQCopy,
  CQSummary, CQGateSummary, CQBooked, CQCoordinatorRow, CQWeekPoint, CQDot, DateRange,
} from './cq/types';
export {
  createConversationQuality, MIN_CALLS, DASH, pct, perCall, weightOf, mondayOf, axisRange, sortRows,
} from './cq/conversationQuality';
export type { ConversationQuality } from './cq/conversationQuality';
export {
  ConversationQualityView, OutcomeAverages, Outcome2Section, WeeklyTrend, CoordinatorTable, CallList, ScoreVsBooked,
  BookedByScore, CriteriaSection,
} from './cq/CQViews';
export type {
  CQCommonProps, CQLoadCalls, ConversationQualityViewProps, OutcomeAveragesProps, Outcome2SectionProps, WeeklyTrendProps,
  CoordinatorTableProps, CallListProps, ScoreVsBookedProps, BookedByScoreProps, CriteriaSectionProps,
} from './cq/CQViews';
export { parseBlocks, parseInline, criteriaVersion } from './cq/markdown';
export type { MdBlock, MdInline } from './cq/markdown';
export { filterByRange, matureWindow, addDays, todayIn } from './cq/dates';
export { DateRangeSelector, DATE_PRESETS } from './cq/DateRangeSelector';
export type { DateRangeSelectorProps } from './cq/DateRangeSelector';
export { exampleFramework } from './cq/exampleFramework';
