import type { PeriodComparisonData, ViewerRole } from './types';
import { defaultTheme, type Theme } from './theme';

export interface PeriodComparisonTableProps {
  /** Kept for API consistency; the table shows one person's own period rows +
   *  an all-time reference. `viewerRole` is a no-op here today. */
  viewerRole: ViewerRole;
  data: PeriodComparisonData;
  theme?: Theme;
}

const DEFAULT_ORDER: Record<string, number> = { '180-365d': 1, '90-180d': 2, 'last 90': 3 };

/**
 * Rolling period comparison table. Mirrors the table half of cct-dash's
 * `CoordinatorTrendPanel`. Caller may pass a `rateColor` to apply thresholds
 * to the rate cells; default is `theme.charcoal`.
 */
export function PeriodComparisonTable({ data, theme = defaultTheme }: PeriodComparisonTableProps) {
  const { periods, allTimeRate, periodOrder, rateColor } = data;
  const order = periodOrder ?? DEFAULT_ORDER;
  const periodsSorted = [...periods].sort(
    (a, b) => (order[a.period] ?? 99) - (order[b.period] ?? 99),
  );
  const colorFor = (r: number) => (rateColor ? rateColor(r) : theme.charcoal);

  return (
    <div>
      <div style={{
        fontSize: 12, color: theme.charcoalSoft, fontWeight: 600,
        textTransform: 'uppercase', letterSpacing: 0.4, marginBottom: 6,
      }}>
        Period comparison
      </div>
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
        <thead>
          <tr style={{ borderBottom: `1px solid ${theme.blush}` }}>
            <th style={{ padding: '6px 8px', textAlign: 'left', color: theme.charcoalSoft, fontWeight: 600 }}>Period</th>
            <th style={{ padding: '6px 8px', textAlign: 'right', color: theme.charcoalSoft, fontWeight: 600 }}>Cases</th>
            <th style={{ padding: '6px 8px', textAlign: 'right', color: theme.charcoalSoft, fontWeight: 600 }}>Booked</th>
            <th style={{ padding: '6px 8px', textAlign: 'right', color: theme.charcoalSoft, fontWeight: 600 }}>Rate</th>
          </tr>
        </thead>
        <tbody>
          {periodsSorted.map((p) => (
            <tr key={p.period}>
              <td style={{ padding: '7px 8px', color: theme.charcoal }}>{p.period}</td>
              <td style={{ padding: '7px 8px', textAlign: 'right', color: theme.charcoalSoft }}>
                {p.cases.toLocaleString()}
              </td>
              <td style={{ padding: '7px 8px', textAlign: 'right', color: theme.charcoalSoft }}>
                {p.converted.toLocaleString()}
              </td>
              <td style={{ padding: '7px 8px', textAlign: 'right', color: colorFor(p.rate), fontWeight: 700 }}>
                {p.rate.toFixed(1)}%
              </td>
            </tr>
          ))}
          {allTimeRate != null && (
            <tr style={{ borderTop: `1px solid ${theme.blush}` }}>
              <td style={{ padding: '7px 8px', color: theme.charcoalSoft, fontStyle: 'italic' }}>all time</td>
              <td colSpan={2} />
              <td style={{ padding: '7px 8px', textAlign: 'right', color: theme.charcoal, fontWeight: 700 }}>
                {allTimeRate.toFixed(1)}%
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
