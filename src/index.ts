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
