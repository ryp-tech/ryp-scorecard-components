import { useMemo } from 'react';
import type { HourlyActivityData, ViewerRole } from './types';
import { defaultTheme, type Theme } from './theme';

export interface HourlyActivityHeatmapProps {
  /** Kept for API consistency; the heatmap shows one person's own activity.
   *  `viewerRole` is a no-op here today. */
  viewerRole: ViewerRole;
  data: HourlyActivityData;
  theme?: Theme;
}

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

// Mix-colour gradient between salmon (all phone) and charcoal (all tasks).
// Salmon hard-coded to match the heatmap's existing palette in cct-dash; the
// theme's salmon/charcoal are used for legend swatches.
const SALMON_RGB = [251, 150, 147];
const CHARCOAL_RGB = [66, 78, 85];

function activityMixColor(phoneMin: number, taskMin: number): string | null {
  const total = phoneMin + taskMin;
  if (total === 0) return null;
  const p = phoneMin / total;
  const r = Math.round(SALMON_RGB[0] * p + CHARCOAL_RGB[0] * (1 - p));
  const g = Math.round(SALMON_RGB[1] * p + CHARCOAL_RGB[1] * (1 - p));
  const b = Math.round(SALMON_RGB[2] * p + CHARCOAL_RGB[2] * (1 - p));
  return `rgb(${r},${g},${b})`;
}

function activityOpacity(productivePct: number): number {
  if (productivePct >= 80) return 1.0;
  if (productivePct >= 50) return 0.8;
  if (productivePct >= 20) return 0.55;
  if (productivePct > 0) return 0.3;
  return 0;
}

/**
 * Last-7-days hourly activity heatmap (productivity % per hour, AEST).
 * Mirrors cct-dash's `CoordinatorActivityHeatmap`. Cell colour encodes the
 * phone/task mix; opacity fades low-activity hours; cell number is the
 * productive % of the hour.
 */
export function HourlyActivityHeatmap({ data, theme = defaultTheme }: HourlyActivityHeatmapProps) {
  const { cells } = data;
  const lookup = useMemo(() => {
    const m = new Map<string, typeof cells[number]>();
    cells.forEach((r) => m.set(`${r.day_num}-${r.hour_aest}`, r));
    return m;
  }, [cells]);
  const totals = useMemo(() => {
    let phone = 0, task = 0, calls = 0, tasks = 0;
    cells.forEach((r) => { phone += r.phone_min; task += r.task_min; calls += r.call_count; tasks += r.task_count; });
    return { phone, task, calls, tasks, total: phone + task };
  }, [cells]);

  // Mon..Sun. 6am..11pm AEST (matches the cct-dash range exactly).
  const days = [2, 3, 4, 5, 6, 7, 1];
  const hours = Array.from({ length: 18 }, (_, i) => i + 6);

  if (cells.length === 0) {
    return (
      <div style={{ padding: '12px 0', fontSize: 11, color: theme.charcoalSoft, fontStyle: 'italic' }}>
        No hourly activity logged in the last 7 days for this team member.
      </div>
    );
  }
  const phonePct = totals.total ? (totals.phone / totals.total) * 100 : 0;

  return (
    <div>
      <div style={{
        fontSize: 12, color: theme.charcoalSoft, fontWeight: 600,
        textTransform: 'uppercase', letterSpacing: 0.4, marginBottom: 4,
      }}>
        Hourly activity, last 7 days (AEST)
      </div>
      <div style={{ fontSize: 10, color: theme.charcoalSoft, marginBottom: 8, fontStyle: 'italic' }}>
        Number = productive % of the hour. Colour = work mix:{' '}
        <span style={{ color: theme.salmon, fontWeight: 700 }}>salmon</span> mostly phone,{' '}
        <span style={{ color: theme.charcoal, fontWeight: 700 }}>charcoal</span> mostly tasks. Faint cells = low activity.
      </div>
      <div style={{ overflowX: 'auto' }}>
        <table style={{ borderCollapse: 'collapse', fontSize: 10, minWidth: '100%' }}>
          <thead>
            <tr>
              <th style={{ padding: '4px 8px' }}></th>
              {hours.map((h) => (
                <th key={h} style={{
                  padding: '4px 2px', textAlign: 'center',
                  color: theme.charcoalSoft, fontWeight: 600, minWidth: 28,
                }}>
                  {h > 12 ? h - 12 : h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {days.map((d) => (
              <tr key={d}>
                <td style={{ padding: '4px 10px', color: theme.charcoal, fontWeight: 600 }}>
                  {DAY_NAMES[d - 1]}
                </td>
                {hours.map((h) => {
                  const cell = lookup.get(`${d}-${h}`);
                  if (!cell) {
                    return (
                      <td key={h} style={{ border: `1px solid ${theme.blush}`, background: '#FAFAFA', minWidth: 28 }} />
                    );
                  }
                  const base = activityMixColor(cell.phone_min, cell.task_min);
                  const opacity = activityOpacity(cell.productive_pct);
                  const tint = base ? base.replace('rgb(', 'rgba(').replace(')', `,${opacity})`) : '#FAFAFA';
                  const isStrong = cell.productive_pct >= 50;
                  const textColor = isStrong ? 'white' : theme.charcoal;
                  const tt = `${DAY_NAMES[d - 1]} ${h}:00 — ${cell.productive_pct}% productive (${cell.phone_min}m phone, ${cell.task_min}m tasks, ${cell.call_count} calls, ${cell.task_count} tasks)`;
                  return (
                    <td key={h} title={tt} style={{
                      background: tint,
                      border: `1px solid ${theme.blush}`,
                      color: textColor,
                      textAlign: 'center', padding: '6px 2px', fontWeight: 700, minWidth: 28,
                    }}>
                      {cell.productive_pct > 0 ? Math.round(cell.productive_pct) : ''}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div style={{
        display: 'flex', gap: 16, marginTop: 8, fontSize: 10,
        color: theme.charcoalSoft, alignItems: 'center', flexWrap: 'wrap',
      }}>
        <span>
          Total: {Math.round(totals.total)} min ({Math.round(totals.phone)}m phone /{' '}
          {Math.round(totals.task)}m tasks — {phonePct.toFixed(0)}% phone mix)
        </span>
        <span>{totals.calls} calls, {totals.tasks} tasks completed</span>
        <span style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 4 }}>
          <span style={{ display: 'inline-block', width: 14, height: 12, background: theme.salmon }} /> phone
        </span>
        <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          <span style={{
            display: 'inline-block', width: 14, height: 12,
            background: `linear-gradient(90deg, ${theme.salmon}, ${theme.charcoal})`,
          }} /> mixed
        </span>
        <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          <span style={{ display: 'inline-block', width: 14, height: 12, background: theme.charcoal }} /> tasks
        </span>
      </div>
    </div>
  );
}
