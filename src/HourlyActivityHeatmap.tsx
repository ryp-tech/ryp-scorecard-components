import type { ViewerRole, TbdData } from './types';

export interface HourlyActivityHeatmapProps {
  viewerRole: ViewerRole;
  /** Last 7 days × 24 hours, productivity % per hour. Shape in Step 2. */
  data: TbdData;
}

/**
 * Last-7-days hourly activity heatmap (productivity % per hour).
 *
 * Step 1 stub. The real implementation is extracted from cct-dash's Member
 * Scorecard page in Step 2; the heatmap rendering uses the same chart lib
 * the dashboard already uses (lifted in Step 2).
 */
export function HourlyActivityHeatmap(_props: HourlyActivityHeatmapProps) {
  return (
    <div data-component="HourlyActivityHeatmap" data-stub="step-1">
      {/* TODO(step-2): extract from cct-dash */}
    </div>
  );
}
