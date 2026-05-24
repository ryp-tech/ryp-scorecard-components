import type { CSSProperties } from 'react';
import type { ScorecardTileData, ViewerRole } from './types';
import { defaultTheme, type Theme } from './theme';
import { formatTileContext } from './tileContext';

export interface ScorecardTileProps {
  viewerRole: ViewerRole;
  data: ScorecardTileData;
  theme?: Theme;
}

/**
 * Supporting metric tile (one per metric). Mirrors cct-dash's inline `kpi()`
 * helper inside MemberScorecard. Stacks: title (+ hint) / value (+ suffix) /
 * optional target / optional sub / optional context line.
 */
export function ScorecardTile({ viewerRole, data, theme = defaultTheme }: ScorecardTileProps) {
  const { title, value, suffix, color, target, sub, hint, context } = data;
  const contextLine = formatTileContext(viewerRole, context);

  const container: CSSProperties = {
    background: 'white',
    border: `1px solid ${theme.blush}`,
    borderRadius: 10,
    padding: '14px 16px',
    minWidth: 120,
  };

  return (
    <div style={container}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6 }}>
        <div style={{ fontSize: 11, color: theme.charcoalSoft, fontWeight: 500 }}>{title}</div>
        {hint && (
          <span title={hint} style={{
            display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
            width: 15, height: 15, borderRadius: '50%', fontSize: 9, fontWeight: 700,
            color: theme.charcoalSoft, border: `1px solid ${theme.blush}`,
            cursor: 'help', flexShrink: 0,
          }}>i</span>
        )}
      </div>
      <div style={{ fontSize: 22, fontWeight: 700, color: color || theme.charcoal }}>
        {value}
        {suffix && <span style={{ fontSize: 14, fontWeight: 500 }}>{suffix}</span>}
      </div>
      {target != null && (
        <div style={{ fontSize: 10, color: theme.charcoalSoft, marginTop: 4 }}>
          Target: {target}
        </div>
      )}
      {sub && (
        <div style={{ fontSize: 10, color: theme.charcoalSoft, marginTop: target != null ? 2 : 4 }}>
          {sub}
        </div>
      )}
      {contextLine && (
        <div style={{ fontSize: 10, color: theme.charcoalSoft, marginTop: 2 }}>
          {contextLine}
        </div>
      )}
    </div>
  );
}
