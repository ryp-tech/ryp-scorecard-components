import type { CSSProperties } from 'react';
import type { ScorecardHeaderData, ViewerRole } from './types';
import { defaultTheme, type Theme } from './theme';
import { formatTileContext } from './tileContext';

export interface ScorecardHeaderProps {
  viewerRole: ViewerRole;
  data: ScorecardHeaderData;
  theme?: Theme;
}

/**
 * Primary metric tile — hero card (salmon, white text). Mirrors cct-dash's
 * `HeroKpi`. Sub-line is the structured `data.context` formatted per
 * `viewerRole`, or `data.sub` as a fallback when no context is provided.
 */
export function ScorecardHeader({ viewerRole, data, theme = defaultTheme }: ScorecardHeaderProps) {
  const { title, value, suffix = '', hint, sub, context } = data;
  const contextLine = formatTileContext(viewerRole, context);
  const subLine = contextLine ?? sub ?? null;

  const containerStyle: CSSProperties = {
    background: theme.salmon,
    border: `1px solid ${theme.salmon}`,
    borderRadius: 12,
    padding: 24,
    boxShadow: '0 2px 8px rgba(251, 150, 147, 0.2)',
  };

  return (
    <div style={containerStyle}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
        <div style={{
          fontSize: 11,
          color: 'rgba(255,255,255,0.8)',
          textTransform: 'uppercase',
          letterSpacing: 0.5,
          fontWeight: 600,
        }}>
          {title}
        </div>
        {hint && (
          <span title={hint} style={{
            display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
            width: 15, height: 15, borderRadius: '50%', fontSize: 9, fontWeight: 700,
            color: 'rgba(255,255,255,0.7)', border: '1px solid rgba(255,255,255,0.4)',
            cursor: 'help', flexShrink: 0,
          }}>i</span>
        )}
      </div>
      <div style={{ fontSize: 38, fontWeight: 800, color: 'white', lineHeight: 1, marginTop: 8 }}>
        {value}{suffix}
      </div>
      {subLine && (
        <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.75)', marginTop: 8 }}>
          {subLine}
        </div>
      )}
    </div>
  );
}
