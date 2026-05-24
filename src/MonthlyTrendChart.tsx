import type { ViewerRole, TbdData } from './types';

export interface MonthlyTrendChartProps {
  viewerRole: ViewerRole;
  /** 12 months of member metric values (bars + trend line). Shape in Step 2. */
  data: TbdData;
}

/**
 * 12-month trend chart — bars + line.
 *
 * Step 1 stub. The real implementation is extracted from cct-dash's Member
 * Scorecard page in Step 2; the charting library dependency comes with it
 * (lift whatever cct-dash already uses rather than introducing a new one).
 */
export function MonthlyTrendChart(_props: MonthlyTrendChartProps) {
  return (
    <div data-component="MonthlyTrendChart" data-stub="step-1">
      {/* TODO(step-2): extract from cct-dash (also imports the chart lib) */}
    </div>
  );
}
