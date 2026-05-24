import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { MonthlyTrendData, ViewerRole } from './types';
import { defaultTheme, type Theme } from './theme';

export interface MonthlyTrendChartProps {
  /** Kept for API consistency; this chart shows one person's own data + an
   *  all-time reference, so it never exposes named peers. `viewerRole` is a
   *  no-op here today. */
  viewerRole: ViewerRole;
  data: MonthlyTrendData;
  theme?: Theme;
}

/**
 * 12-month trend — bars (case volume, right axis) + line (service rate %,
 * left axis), with an optional dashed reference line for the all-time rate.
 * Mirrors the trend half of cct-dash's `CoordinatorTrendPanel`.
 */
export function MonthlyTrendChart({ data, theme = defaultTheme }: MonthlyTrendChartProps) {
  const { monthly, allTimeRate } = data;
  if (monthly.length === 0) {
    return (
      <div style={{ padding: '16px 24px', background: theme.warmWhite, fontSize: 12, color: theme.charcoalSoft }}>
        No monthly history for this team member.
      </div>
    );
  }
  return (
    <div>
      <div style={{
        fontSize: 12, color: theme.charcoalSoft, fontWeight: 600,
        textTransform: 'uppercase', letterSpacing: 0.4, marginBottom: 6,
      }}>
        Monthly trend, last 12 months
      </div>
      <div style={{ width: '100%', height: 180 }}>
        <ResponsiveContainer>
          <ComposedChart data={monthly} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke={theme.blush} />
            <XAxis
              dataKey="month"
              tick={{ fontSize: 10, fill: theme.charcoalSoft }}
              tickFormatter={(m: string) => m.slice(5)}
            />
            <YAxis
              yAxisId="left"
              tick={{ fontSize: 10, fill: theme.charcoalSoft }}
              domain={[0, 100]}
              tickFormatter={(v: number) => `${v}%`}
            />
            <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 10, fill: theme.charcoalSoft }} />
            {allTimeRate != null && (
              <ReferenceLine
                yAxisId="left"
                y={allTimeRate}
                stroke={theme.charcoal}
                strokeDasharray="4 4"
                label={{
                  value: `all-time ${allTimeRate.toFixed(1)}%`,
                  position: 'right',
                  fill: theme.charcoal,
                  fontSize: 10,
                }}
              />
            )}
            <Tooltip
              contentStyle={{ borderRadius: 8, border: `1px solid ${theme.blush}`, fontSize: 11 }}
              formatter={(v: number, name: string) =>
                name === 'rate' ? [`${v}%`, 'Service rate'] : [v, 'Cases']
              }
            />
            <Bar yAxisId="right" dataKey="cases" fill={theme.blush} name="cases" radius={[3, 3, 0, 0]} />
            <Line yAxisId="left" type="monotone" dataKey="rate" stroke={theme.salmon} strokeWidth={2.5} dot={{ r: 3 }} name="rate" />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
      <div style={{ fontSize: 10, color: theme.charcoalSoft, marginTop: 4, fontStyle: 'italic' }}>
        Salmon line: monthly service rate. Blush bars: monthly case volume. Dashed line: all-time rate.
      </div>
    </div>
  );
}
