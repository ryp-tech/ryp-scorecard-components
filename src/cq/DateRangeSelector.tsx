// A date range selector: presets (Yesterday, Last 7/30/90 days, optional final-day windows, Month to date,
// Last month, Custom) plus a calendar (react-day-picker, a peer dependency). The range is kept in the URL
// (?from=YYYY-MM-DD&to=YYYY-MM-DD) so it survives reloads and can be shared. Consumers import
// 'react-day-picker/style.css' themselves.
import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import { DayPicker, type DateRange as DPRange } from 'react-day-picker';
// Local date helpers (no date-fns dependency). Dates are local-time calendar days.
const subDays = (d: Date, n: number) => { const x = new Date(d); x.setDate(x.getDate() - n); return x; };
const subMonths = (d: Date, n: number) => { const x = new Date(d); x.setDate(1); x.setMonth(x.getMonth() - n); return x; };
const startOfMonth = (d: Date) => new Date(d.getFullYear(), d.getMonth(), 1);
const endOfMonth = (d: Date) => new Date(d.getFullYear(), d.getMonth() + 1, 0);
const isValid = (d: Date) => !Number.isNaN(d.getTime());
const parseISO = (s: string) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : new Date(NaN);
};
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const pad = (n: number) => String(n).padStart(2, '0');
const format = (d: Date, f: 'yyyy-MM-dd' | 'd MMM yyyy') =>
  f === 'yyyy-MM-dd' ? `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}` : `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
import { defaultTheme, type Theme } from '../theme';
import { matureWindow } from './dates';
import type { DateRange } from './types';

type Range = { from: Date; to: Date };
interface Preset { key: string; label: string; range?: () => Range; optIn?: boolean }

const finalRange = (n: number) => () => {
  const w = matureWindow(n);
  return { from: parseISO(w.from), to: parseISO(w.to) };
};

export const DATE_PRESETS: Preset[] = [
  { key: 'yesterday', label: 'Yesterday', range: () => { const d = subDays(new Date(), 1); return { from: d, to: d }; } },
  { key: 'last7', label: 'Last 7 days', range: () => ({ from: subDays(new Date(), 7), to: subDays(new Date(), 1) }) },
  { key: 'last30', label: 'Last 30 days', range: () => ({ from: subDays(new Date(), 30), to: subDays(new Date(), 1) }) },
  { key: 'last90', label: 'Last 90 days', range: () => ({ from: subDays(new Date(), 90), to: subDays(new Date(), 1) }) },
  { key: 'final90', label: 'Last 90 final days', range: finalRange(90), optIn: true },
  { key: 'final30', label: 'Last 30 final days', range: finalRange(30), optIn: true },
  { key: 'final7', label: 'Last 7 final days', range: finalRange(7), optIn: true },
  { key: 'mtd', label: 'Month to date', range: () => ({ from: startOfMonth(new Date()), to: subDays(new Date(), 1) }) },
  { key: 'lastMonth', label: 'Last month', range: () => { const prev = subMonths(new Date(), 1); return { from: startOfMonth(prev), to: endOfMonth(prev) }; } },
  { key: 'custom', label: 'Custom' },
];

const fmt = (d: Date) => format(d, 'yyyy-MM-dd');

function readUrlRange(): Range | null {
  if (typeof window === 'undefined') return null;
  const params = new URLSearchParams(window.location.search);
  const fromStr = params.get('from'); const toStr = params.get('to');
  if (fromStr && toStr) {
    const from = parseISO(fromStr); const to = parseISO(toStr);
    if (isValid(from) && isValid(to)) return { from, to };
  }
  return null;
}

function writeUrlRange(from: Date, to: Date) {
  if (typeof window === 'undefined') return;
  const params = new URLSearchParams(window.location.search);
  params.set('from', fmt(from)); params.set('to', fmt(to));
  window.history.replaceState(null, '', `${window.location.pathname}?${params.toString()}`);
}

export interface DateRangeSelectorProps {
  defaultPreset?: string;
  onChange?: (range: DateRange) => void;
  /** Show only these presets (order preserved). */
  presetKeys?: string[] | null;
  /** Also offer the final-day windows (7-day maturity). */
  finalPresets?: boolean;
  theme?: Theme;
}

export function DateRangeSelector({ defaultPreset = 'last30', onChange, presetKeys = null, finalPresets = false, theme = defaultTheme }: DateRangeSelectorProps) {
  const presets = presetKeys ? DATE_PRESETS.filter((p) => presetKeys.includes(p.key)) : DATE_PRESETS.filter((p) => !p.optIn || finalPresets);
  const [activePreset, setActivePreset] = useState<string | null>(null);
  const [range, setRange] = useState<Range | null>(null);
  const [calendarOpen, setCalendarOpen] = useState(false);
  const calRef = useRef<HTMLDivElement | null>(null);
  const initialised = useRef(false);

  // Initial range: URL params, else the default preset.
  useEffect(() => {
    if (initialised.current) return;
    initialised.current = true;
    const urlRange = readUrlRange();
    if (urlRange) {
      setRange(urlRange); setActivePreset('custom');
      onChange?.({ from: fmt(urlRange.from), to: fmt(urlRange.to), preset: 'custom' });
      return;
    }
    const preset = DATE_PRESETS.find((p) => p.key === defaultPreset);
    if (preset && preset.range) {
      const r = preset.range();
      setRange(r); setActivePreset(preset.key); writeUrlRange(r.from, r.to);
      onChange?.({ from: fmt(r.from), to: fmt(r.to), preset: preset.key });
    }
  }, [defaultPreset, onChange]);

  // Close the calendar on an outside click.
  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (calRef.current && !calRef.current.contains(e.target as Node)) setCalendarOpen(false);
    }
    if (calendarOpen) document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, [calendarOpen]);

  const applyRange = useCallback((from: Date, to: Date, preset: string) => {
    setRange({ from, to }); setActivePreset(preset); writeUrlRange(from, to);
    onChange?.({ from: fmt(from), to: fmt(to), preset });
  }, [onChange]);

  const handlePresetClick = useCallback((preset: Preset) => {
    if (preset.key === 'custom' || !preset.range) { setCalendarOpen(true); setActivePreset('custom'); return; }
    const r = preset.range();
    applyRange(r.from, r.to, preset.key);
    setCalendarOpen(false);
  }, [applyRange]);

  const handleCalendarSelect = useCallback((selected: DPRange | undefined) => {
    if (!selected) return;
    if (selected.from && selected.to) applyRange(selected.from, selected.to, 'custom');
    else if (selected.from) applyRange(selected.from, selected.from, 'custom');
  }, [applyRange]);

  const rangeLabel = range
    ? fmt(range.from) === fmt(range.to) ? format(range.from, 'd MMM yyyy') : `${format(range.from, 'd MMM yyyy')} to ${format(range.to, 'd MMM yyyy')}`
    : 'Select range';

  const button = (on: boolean): CSSProperties => ({
    border: `1px solid ${on ? theme.salmon : theme.blush}`, background: on ? theme.salmon : 'white', color: on ? 'white' : theme.charcoal,
    padding: '5px 12px', borderRadius: 6, fontSize: 12, cursor: 'pointer', fontWeight: on ? 600 : 400, whiteSpace: 'nowrap',
  });

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', position: 'relative' }}>
      {presets.map((p) => (
        <button key={p.key} type="button" onClick={() => handlePresetClick(p)} style={button(activePreset === p.key)}>{p.label}</button>
      ))}
      <span style={{ marginLeft: 8, fontSize: 12, color: theme.charcoalSoft, fontWeight: 500 }}>{rangeLabel}</span>
      {calendarOpen && (
        <div ref={calRef} style={{
          position: 'absolute', top: '100%', left: 0, zIndex: 1000, marginTop: 6, background: 'white',
          border: `1px solid ${theme.blush}`, borderRadius: 12, boxShadow: '0 8px 24px rgba(66, 78, 85, 0.15)', padding: 12,
        }}>
          <DayPicker
            mode="range"
            selected={range ? { from: range.from, to: range.to } : undefined}
            onSelect={handleCalendarSelect}
            numberOfMonths={2}
            disabled={{ after: subDays(new Date(), 1) }}
          />
          <div style={{ textAlign: 'right', marginTop: 8 }}>
            <button type="button" onClick={() => setCalendarOpen(false)} style={{
              background: theme.salmon, color: 'white', border: 'none', padding: '6px 16px', borderRadius: 6, fontSize: 12, cursor: 'pointer', fontWeight: 600,
            }}>Done</button>
          </div>
        </div>
      )}
    </div>
  );
}
