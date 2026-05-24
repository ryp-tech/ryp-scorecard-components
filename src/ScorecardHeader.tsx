import type { ViewerRole, TbdData } from './types';

export interface ScorecardHeaderProps {
  viewerRole: ViewerRole;
  /** Primary metric (Service Rate %) and its peer context. Shape in Step 2. */
  data: TbdData;
}

/**
 * Primary metric tile — Service Rate %.
 *
 * Step 1 stub. The real implementation is extracted from cct-dash's Member
 * Scorecard page in Step 2. `viewerRole` will switch the comparative copy:
 *   - manager: "Team median: 175. Rank 18 of 22"
 *   - self:    "Team median: 175. Top tertile" (no named rank, no peer count)
 */
export function ScorecardHeader(_props: ScorecardHeaderProps) {
  return (
    <div data-component="ScorecardHeader" data-stub="step-1">
      {/* TODO(step-2): extract from cct-dash */}
    </div>
  );
}
