import type { ViewerRole, TbdData } from './types';

export interface ScorecardTileProps {
  viewerRole: ViewerRole;
  /**
   * One supporting metric (Cases, Booked, CSAT, Productivity %, Actual hours,
   * Time-between-calls, AHT, ASA) with its peer context. Shape in Step 2.
   */
  data: TbdData;
}

/**
 * Supporting metric tile. One instance per metric — caller arranges them.
 *
 * Step 1 stub. The real implementation is extracted from cct-dash's Member
 * Scorecard page in Step 2. `viewerRole` softens peer copy for `self`:
 * median + percentile band only, no named ranks.
 */
export function ScorecardTile(_props: ScorecardTileProps) {
  return (
    <div data-component="ScorecardTile" data-stub="step-1">
      {/* TODO(step-2): extract from cct-dash */}
    </div>
  );
}
