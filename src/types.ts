/**
 * Who is looking at this scorecard?
 *
 * - `manager`: leadership / dashboard view. Shows named ranks, peer counts,
 *   and other comparative copy as it appears in cct-dash today.
 * - `self`:    member viewing their own scorecard. Shows median + percentile
 *   band only — no named peers, no rank counts.
 *
 * Every scorecard component branches on this prop. Cultural principle:
 * celebrate in public, coach in private — members never see named peers'
 * numbers or ranks. Manager dashboard stays manager-only.
 */
export type ViewerRole = 'manager' | 'self';

/**
 * Data prop placeholder. The concrete per-component shapes are deliberately
 * not defined in Step 1 — Step 2 extracts them from cct-dash's existing
 * Member Scorecard page (single source of truth for the data contract).
 * Treat each component's `data` as "whatever the existing dashboard already
 * passes for this tile/chart" until Step 2 firms it up.
 */
export type TbdData = unknown;
