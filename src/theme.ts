/**
 * Default theme — lifted verbatim from cct-dash's BRAND palette
 * (`cct-dash/src/dashboardData.js`) so the visuals stay byte-identical when
 * cct-dash adopts these components. Consumers may pass a `theme` override
 * prop to harmonise with a different portal palette.
 */
export interface Theme {
  charcoal: string;
  charcoalSoft: string;
  salmon: string;
  rose: string;
  blush: string;
  warmWhite: string;
  green: string;
  amber: string;
  red: string;
}

export const defaultTheme: Theme = {
  charcoal: '#424E55',
  charcoalSoft: '#5A686F',
  salmon: '#FB9693',
  rose: '#F6B6B4',
  blush: '#F5DDD8',
  warmWhite: '#FFFAFA',
  green: '#4C9A6B',
  amber: '#D99045',
  red: '#C9564F',
};
