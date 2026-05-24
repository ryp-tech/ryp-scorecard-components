import type { ViewerRole, TbdData } from './types';

export interface PeriodComparisonTableProps {
  viewerRole: ViewerRole;
  /** Rolling period comparison rows (this period vs last, etc.). Shape in Step 2. */
  data: TbdData;
}

/**
 * Rolling period comparison table.
 *
 * Step 1 stub. The real implementation is extracted from cct-dash's Member
 * Scorecard page in Step 2. `viewerRole=self` should drop any peer-named
 * columns and keep medians / bands only.
 */
export function PeriodComparisonTable(_props: PeriodComparisonTableProps) {
  return (
    <div data-component="PeriodComparisonTable" data-stub="step-1">
      {/* TODO(step-2): extract from cct-dash */}
    </div>
  );
}
