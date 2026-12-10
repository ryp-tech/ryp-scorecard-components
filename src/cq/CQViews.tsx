// Conversation Quality views: the scorecard by outcome, week and coordinator. Presentational only: the
// consumer passes the call rows, its scoring framework, link builders and hint text (none ship here).
import { Fragment, useEffect, useMemo, useState, type CSSProperties, type ReactNode } from 'react';
import {
  CartesianGrid, Cell, Line, LineChart, ReferenceLine, ResponsiveContainer, Scatter, ScatterChart, Tooltip, XAxis, YAxis, ZAxis,
} from 'recharts';
import { defaultTheme, type Theme } from '../theme';
import { DASH, MIN_CALLS, axisRange, createConversationQuality, pct, perCall, sortRows, type ConversationQuality } from './conversationQuality';
import { criteriaVersion, parseBlocks, parseInline, type MdBlock } from './markdown';
import type { CQCall, CQCopy, CQCoordinatorRow, CQFramework, CQLinks, CQSummary, CQWeekPoint } from './types';

/**
 * Props every section takes. Explanatory text is per section: a section shows its ⓘ hint and sentence hover
 * titles only when its own copy key is set (outcomes, detail, coordinators, ...); otherwise hover titles show
 * values only (e.g. "62% · 14 calls", "40% · 4 of 10"). `copy.bookingRateLabel` alone only renames the
 * booking rate.
 */
export interface CQCommonProps {
  /**
   * The fewest scored calls an average is shown on (outcome averages, call score, open questions, the
   * detail outcome, the weekly trend and its baseline). Default MIN_CALLS. The booking rate figures (the
   * score-vs-booking chart and the booking rate by checkpoint and band) always keep MIN_CALLS.
   */
  averageMinCalls?: number;
  framework: CQFramework;
  links?: CQLinks;
  copy?: CQCopy;
  theme?: Theme;
}

const useCQ = (framework: CQFramework): ConversationQuality => useMemo(() => createConversationQuality(framework), [framework]);

function styles(t: Theme) {
  return {
    card: { background: 'white', border: `1px solid ${t.blush}`, borderRadius: 12, padding: 24, boxShadow: '0 1px 3px rgba(66, 78, 85, 0.06)', marginBottom: 20 } as CSSProperties,
    th: { padding: '8px 10px', fontSize: 11, fontWeight: 600, color: t.charcoalSoft, textTransform: 'uppercase', letterSpacing: 0.3, borderBottom: `1px solid ${t.blush}`, textAlign: 'right', whiteSpace: 'nowrap' } as CSSProperties,
    td: { padding: '8px 10px', fontSize: 13, color: t.charcoal, borderBottom: `1px solid ${t.warmWhite}`, textAlign: 'right', fontVariantNumeric: 'tabular-nums' } as CSSProperties,
    small: { fontSize: 11, color: t.charcoalSoft } as CSSProperties,
    link: { color: t.charcoal, textDecoration: 'underline' } as CSSProperties,
  };
}

const Card = ({ theme, children }: { theme: Theme; children: ReactNode }) => <div style={styles(theme).card}>{children}</div>;

const Hint = ({ text, theme }: { text: string; theme: Theme }) => (
  <span title={text} style={{
    display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: 16, height: 16, borderRadius: '50%', fontSize: 9,
    fontWeight: 700, color: theme.charcoalSoft, textTransform: 'none', border: `1px solid ${theme.blush}`, cursor: 'help', flexShrink: 0, verticalAlign: 'middle',
  }}>i</span>
);

const SectionTitle = ({ children, hint, theme }: { children: ReactNode; hint?: string; theme: Theme }) => (
  <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 14 }}>
    <h2 style={{ margin: 0, fontSize: 18, fontWeight: 600, color: theme.charcoal }}>{children}</h2>
    {hint && <Hint text={hint} theme={theme} />}
  </div>
);

const fmtWeek = (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-AU', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const fmtDate = (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-AU', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
const callsText = (n: number) => `${n} call${n === 1 ? '' : 's'}`;
const pctColour = (t: Theme, v: number | null) => (v == null ? t.charcoalSoft : v >= 0.75 ? t.green : v >= 0.5 ? t.amber : t.red);

const Bar = ({ value, title, theme }: { value: number | null; title: string; theme: Theme }) => (
  <div style={{ background: theme.warmWhite, border: `1px solid ${theme.blush}`, borderRadius: 4, height: 16 }} title={title}>
    <div style={{ width: `${(value || 0) * 100}%`, height: '100%', background: theme.salmon, borderRadius: 4 }} />
  </div>
);

const CreditCell = ({ c, theme }: { c: { n: number; rate: number | null }; theme: Theme }) => (
  <span style={{ whiteSpace: 'nowrap' }}>{pct(c.rate)} <span style={styles(theme).small}>(n {c.n})</span></span>
);

const outcomeLabel = (g: { n: number; name: string }) => `Outcome ${g.n} ${g.name}`;

// ── Average outcome scores ─────────────────────────────────────────────────────────────────────────────
export interface OutcomeAveragesProps extends CQCommonProps { sum: CQSummary }
export function OutcomeAverages({ sum, framework, copy, theme = defaultTheme }: OutcomeAveragesProps) {
  const s = styles(theme);
  return (
    <Card theme={theme}>
      <SectionTitle theme={theme} hint={copy?.outcomes}>Average outcome scores</SectionTitle>
      <div style={{ display: 'flex', gap: 32, marginBottom: 18 }}>
        <div><div style={s.small}>Average call score</div><div style={{ fontSize: 28, fontWeight: 700, color: theme.charcoal }}>{pct(sum.avgScore)}</div></div>
        <div><div style={s.small}>Calls scored</div><div style={{ fontSize: 28, fontWeight: 700, color: theme.charcoal }}>{sum.calls.toLocaleString()}</div></div>
      </div>
      {sum.gates.map((g) => (
        <div key={g.n} style={{ marginBottom: 10 }}>
          <div style={{ display: 'grid', gridTemplateColumns: '200px 1fr 130px', alignItems: 'center', gap: 12 }}>
            <div style={{ fontSize: 13, color: theme.charcoal }}>{outcomeLabel(g)}</div>
            <Bar theme={theme} value={g.avg} title={copy?.outcomes ? `Average over ${g.calls} calls where it applies` : `${pct(g.avg)} · ${callsText(g.calls)}`} />
            <div style={{ fontSize: 13, color: theme.charcoal, textAlign: 'right' }}><strong>{pct(g.avg)}</strong> <span style={s.small}>{callsText(g.calls)}</span></div>
          </div>
          {g.n === framework.detail.outcome && (
            <div style={{ ...s.small, marginLeft: 212, marginTop: 2 }}>
              Open questions per call <strong style={{ color: theme.charcoal }}>{perCall(sum.openQuestions)}</strong>
            </div>
          )}
        </div>
      ))}
    </Card>
  );
}

// ── The detail outcome: its groups and checkpoints ─────────────────────────────────────────────────────
export interface Outcome2SectionProps extends CQCommonProps { rows: CQCall[] }
export function Outcome2Section({ rows, framework, copy, averageMinCalls = MIN_CALLS, theme = defaultTheme }: Outcome2SectionProps) {
  const cq = useCQ(framework);
  const d = useMemo(() => cq.outcome2Detail(rows, 'w', averageMinCalls), [cq, rows, averageMinCalls]);
  const s = styles(theme);
  return (
    <Card theme={theme}>
      <SectionTitle theme={theme} hint={copy?.detail}>{framework.detail.title}</SectionTitle>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: 16, marginBottom: 18 }}>
        {d.groups.map((g) => (
          <div key={g.key}>
            <div style={s.small}>{g.label}</div>
            <div style={{ fontSize: 24, fontWeight: 700, color: theme.charcoal }}>{pct(g.avg)}</div>
            <div style={s.small}>{callsText(g.calls)}</div>
          </div>
        ))}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '4px 32px' }}>
        {framework.detail.groups.map((grp) => (
          <div key={grp.key} style={{ marginBottom: 10 }}>
            <div style={{ fontSize: 12, fontWeight: 600, color: theme.charcoalSoft, textTransform: 'uppercase', letterSpacing: 0.3, marginBottom: 4 }}>{grp.label}</div>
            {d.checkpoints.filter((c) => c.group === grp.key).map((c) => (
              <div key={c.name} style={{ display: 'grid', gridTemplateColumns: '1fr 90px 90px', alignItems: 'center', gap: 10, marginBottom: 4 }}>
                <div style={{ fontSize: 13, color: theme.charcoal }}>{c.label}</div>
                <Bar theme={theme} value={c.rate} title={copy?.detail ? `Met on ${c.met} of ${c.n} calls where it applies` : `${pct(c.rate)} · ${c.met} of ${c.n}`} />
                <div style={{ fontSize: 13, color: theme.charcoal, textAlign: 'right' }}><strong>{pct(c.rate)}</strong> <span style={s.small}>n {c.n}</span></div>
              </div>
            ))}
          </div>
        ))}
      </div>
    </Card>
  );
}

// ── Weekly trend against the baseline ─────────────────────────────────────────────────────────────────
export interface WeeklyTrendProps extends CQCommonProps { weeks: CQWeekPoint[]; base: { calls: number; [k: string]: number | null } }
export function WeeklyTrend({ weeks, base, framework, copy, theme = defaultTheme }: WeeklyTrendProps) {
  const metrics = useMemo(() => [{ key: 'avgScore', label: 'Call score' }, ...framework.gates.map((g) => ({ key: `g${g.n}`, label: outcomeLabel(g) }))], [framework]);
  const [metric, setMetric] = useState('avgScore');
  const label = metrics.find((m) => m.key === metric)?.label ?? '';
  const baseValue = base[metric];
  const s = styles(theme);
  return (
    <Card theme={theme}>
      <SectionTitle theme={theme} hint={copy?.weekly}>Weekly trend</SectionTitle>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 12 }}>
        {metrics.map((m) => (
          <button key={m.key} type="button" onClick={() => setMetric(m.key)} style={{
            border: `1px solid ${metric === m.key ? theme.salmon : theme.blush}`, background: metric === m.key ? theme.salmon : 'white',
            color: metric === m.key ? 'white' : theme.charcoal, padding: '5px 10px', borderRadius: 6, fontSize: 12, cursor: 'pointer', fontWeight: 500,
          }}>{m.label}</button>
        ))}
      </div>
      {weeks.length === 0 ? <div style={s.small}>No scored calls in this period.</div> : (
        <ResponsiveContainer width="100%" height={260}>
          <LineChart data={weeks} margin={{ top: 10, right: 24, bottom: 0, left: 0 }}>
            <CartesianGrid stroke={theme.blush} strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="week" tickFormatter={fmtWeek} tick={{ fontSize: 11, fill: theme.charcoalSoft }} />
            <YAxis domain={[0, 1]} tickFormatter={(v: number) => `${Math.round(v * 100)}%`} tick={{ fontSize: 11, fill: theme.charcoalSoft }} width={44} />
            <Tooltip labelFormatter={(w: string) => `Week of ${fmtWeek(w)}`}
              formatter={(v: number, _n: string, item: { payload?: CQWeekPoint }) => [`${pct(v)} (${item.payload?.calls ?? 0} calls)`, label]} />
            {baseValue != null && (
              <ReferenceLine y={baseValue} stroke={theme.charcoalSoft} strokeDasharray="6 4"
                label={{ value: `${framework.baseline.label} ${pct(baseValue)}`, position: 'insideTopRight', fontSize: 11, fill: theme.charcoalSoft }} />
            )}
            <Line type="monotone" dataKey={metric} name={label} stroke={theme.salmon} strokeWidth={2} dot={{ r: 4 }} activeDot={{ r: 6 }} connectNulls />
          </LineChart>
        </ResponsiveContainer>
      )}
    </Card>
  );
}

// ── One coordinator's calls ────────────────────────────────────────────────────────────────────────────
export interface CallListProps extends CQCommonProps { calls: CQCall[] }
export function CallList({ calls, framework, links, theme = defaultTheme }: CallListProps) {
  const cq = useCQ(framework);
  const s = styles(theme);
  const detailN = framework.detail.outcome;
  return (
    <div style={{ padding: '8px 0 12px 16px', background: theme.warmWhite }}>
      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
        <thead>
          <tr>
            <th style={{ ...s.th, textAlign: 'left' }}>Date</th>
            <th style={{ ...s.th, textAlign: 'left' }}>Case</th>
            {framework.gates.map((g) => (
              <Fragment key={g.n}>
                <th style={{ ...s.th, textAlign: 'center' }} title={outcomeLabel(g)}>O{g.n}</th>
                {g.n === detailN && <th style={{ ...s.th, textAlign: 'center' }}>Open questions</th>}
              </Fragment>
            ))}
            <th style={s.th}>Call score</th>
            <th style={{ ...s.th, textAlign: 'left' }}>Quotes</th>
            <th style={{ ...s.th, textAlign: 'left' }}>Recording</th>
          </tr>
        </thead>
        <tbody>
          {calls.map((c, i) => {
            const fr = cq.outcomeFractions(c);
            const ref = cq.gateScores(c.g);
            const quotes = cq.quotesOf(c);
            const listen = links?.listenUrl?.(c) || null;
            const caseHref = links?.caseUrl?.(c) || null;
            const callHref = links?.scoreUrl?.(c) || null;
            const when = `${fmtDate(c.date)}${c.tm ? ` ${c.tm}` : ''}`;
            return (
              <tr key={c.call_id ?? `${c.date}-${c.tm}-${c.ci}-${i}`} style={{ verticalAlign: 'top' }}>
                <td style={{ ...s.td, textAlign: 'left', whiteSpace: 'nowrap' }}>{callHref ? <a href={callHref} style={s.link}>{when}</a> : when}</td>
                <td style={{ ...s.td, textAlign: 'left' }}>
                  {caseHref ? <a href={caseHref} target="_blank" rel="noopener noreferrer" style={s.link}>{c.cn || 'Case'}</a> : (c.cn || DASH)}
                </td>
                {fr.map((v, gi) => (
                  <Fragment key={gi}>
                    <td title={ref[gi] == null ? undefined : `0/1/2 reference: ${ref[gi]}`} style={{ ...s.td, textAlign: 'center', color: pctColour(theme, v), fontWeight: 600 }}>{pct(v)}</td>
                    {framework.gates[gi]?.n === detailN && <td style={{ ...s.td, textAlign: 'center' }}>{c.oq == null ? DASH : c.oq}</td>}
                  </Fragment>
                ))}
                <td style={s.td}>{pct(cq.callScore(c))}</td>
                <td style={{ ...s.td, textAlign: 'left', maxWidth: 480 }}>
                  {quotes.length === 0 ? <span style={s.small}>None</span> : (
                    <details>
                      <summary style={{ cursor: 'pointer', fontSize: 12 }}>{quotes.length} quote{quotes.length === 1 ? '' : 's'}</summary>
                      {quotes.map((q) => <div key={q.label} style={{ fontSize: 12, marginTop: 4 }}><span style={{ fontWeight: 600 }}>{q.label}:</span> "{q.text}"</div>)}
                    </details>
                  )}
                </td>
                <td style={{ ...s.td, textAlign: 'left' }}>
                  {listen ? <a href={listen} target="_blank" rel="noopener noreferrer" style={s.link}>Listen</a> : <span style={s.small}>None</span>}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

/**
 * Loads one coordinator's calls (e.g. with their quotes) when their row is opened. Pass a new function
 * when the range changes (e.g. useCallback on the range) and open rows reload.
 */
export type CQLoadCalls = (cu: string) => Promise<CQCall[]>;

const newestFirst = (calls: CQCall[]) => [...calls].sort((a, b) => `${b.date} ${b.tm || ''}`.localeCompare(`${a.date} ${a.tm || ''}`));

/** An opened coordinator's calls: from `loadCalls` when given (falling back to the rows on an error), else from the rows. */
function CoordinatorCalls({ cu, rows, loadCalls, framework, links, theme }: CQCommonProps & { cu: string; rows: CQCall[]; loadCalls?: CQLoadCalls }) {
  const cq = useCQ(framework);
  const fromRows = useMemo(() => cq.callsFor(rows, cu), [cq, rows, cu]);
  const [loaded, setLoaded] = useState<{ calls: CQCall[] | null; failed: boolean }>({ calls: null, failed: false });
  useEffect(() => {
    if (!loadCalls) return undefined;
    let live = true;
    setLoaded({ calls: null, failed: false });
    loadCalls(cu).then(
      (calls) => { if (live) setLoaded({ calls: newestFirst(calls || []), failed: false }); },
      () => { if (live) setLoaded({ calls: null, failed: true }); },
    );
    return () => { live = false; };
  }, [loadCalls, cu]);
  const s = styles(theme ?? defaultTheme);
  if (loadCalls && !loaded.calls && !loaded.failed) {
    return <div role="status" style={{ ...s.small, padding: '10px 16px', background: (theme ?? defaultTheme).warmWhite }}>Loading calls…</div>;
  }
  const calls = loadCalls && loaded.calls ? loaded.calls : fromRows;
  return (
    <>
      {loaded.failed && <div role="alert" style={{ ...s.small, padding: '6px 16px 0', background: (theme ?? defaultTheme).warmWhite }}>Quotes could not be loaded; showing the calls without them.</div>}
      <CallList framework={framework} links={links} theme={theme} calls={calls} />
    </>
  );
}

// ── Coordinator performance, sortable; a row opens the coordinator's calls ─────────────────────────────
export interface CoordinatorTableProps extends CQCommonProps {
  rows: CQCall[];
  coordinators: CQCoordinatorRow[];
  /** Load an opened coordinator's calls (e.g. with quotes); without it, their calls come from `rows`. */
  loadCalls?: CQLoadCalls;
}
export function CoordinatorTable({ rows, coordinators, loadCalls, framework, links, copy, theme = defaultTheme }: CoordinatorTableProps) {
  const [sort, setSort] = useState<{ key: string; dir: 'asc' | 'desc' }>({ key: 'avgScore', dir: 'desc' });
  const [open, setOpen] = useState<string | null>(null);
  const sorted = useMemo(() => sortRows(coordinators as unknown as Record<string, unknown>[], sort.key, sort.dir) as unknown as CQCoordinatorRow[], [coordinators, sort]);
  const s = styles(theme);
  const detailN = framework.detail.outcome;
  const rateLabel = copy?.bookingRateLabel ?? 'Booking rate';
  const head = (key: string, label: string, align: CSSProperties['textAlign'] = 'right', title?: string, hint?: string) => (
    <th key={key} title={title} onClick={() => setSort((x) => ({ key, dir: x.key === key && x.dir === 'desc' ? 'asc' : 'desc' }))}
      style={{ ...s.th, textAlign: align, cursor: 'pointer', userSelect: 'none' }}>
      {label}{hint && <> <Hint theme={theme} text={hint} /></>}{sort.key === key ? (sort.dir === 'desc' ? ' ▼' : ' ▲') : ''}
    </th>
  );
  const cols = 5 + framework.gates.length + 1;
  return (
    <Card theme={theme}>
      <SectionTitle theme={theme} hint={copy?.coordinators}>Coordinator performance</SectionTitle>
      {sorted.length === 0 ? <div style={s.small}>No scored calls in this period.</div> : (
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr>
                {head('name', 'Coordinator', 'left')}
                {head('calls', 'Calls scored')}
                {framework.gates.map((g) => [
                  head(`g${g.n}`, `O${g.n}`, 'right', copy?.coordinators ? `${outcomeLabel(g)}: average percentage` : outcomeLabel(g)),
                  g.n === detailN && head('openQuestions', 'Open questions per call'),
                ])}
                {head('focusAvg', 'Lowest outcome', 'left')}
                {head('avgScore', 'Avg call score')}
                {head('bookedAfterCall', rateLabel, 'right', undefined, copy?.bookingRate)}
              </tr>
            </thead>
            <tbody>
              {sorted.map((c) => {
                const focus = framework.gates.find((g) => g.n === c.focus);
                return (
                  <Fragment key={c.cu}>
                    <tr onClick={() => setOpen((o) => (o === c.cu ? null : c.cu))} style={{ cursor: 'pointer', background: open === c.cu ? theme.warmWhite : 'white' }}>
                      <td style={{ ...s.td, textAlign: 'left', fontWeight: 600 }}>{open === c.cu ? '▾' : '▸'} {c.name}</td>
                      <td style={s.td}>{c.calls}</td>
                      {c.gates.map((g) => (
                        <Fragment key={g.n}>
                          <td title={copy?.coordinators ? `Average over ${g.calls} calls where it applies` : `${pct(g.avg)} · ${callsText(g.calls)}`} style={{ ...s.td, ...(g.n === c.focus ? { background: theme.blush, fontWeight: 700 } : {}) }}>{pct(g.avg)}</td>
                          {g.n === detailN && <td style={s.td}>{perCall(c.openQuestions)}</td>}
                        </Fragment>
                      ))}
                      <td style={{ ...s.td, textAlign: 'left' }}>{focus ? `${outcomeLabel(focus)} (${pct(c.focusAvg)})` : DASH}</td>
                      <td style={s.td}>{pct(c.avgScore)}</td>
                      <td style={s.td}><CreditCell theme={theme} c={{ n: c.creditN, rate: c.bookedAfterCall }} /></td>
                    </tr>
                    {open === c.cu && (
                      <tr><td colSpan={cols} style={{ padding: 0 }}><CoordinatorCalls framework={framework} links={links} theme={theme} cu={c.cu} rows={rows} loadCalls={loadCalls} /></td></tr>
                    )}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}

// ── Call score against the booking rate, one dot per coordinator ──────────────────────────────────────
export interface ScoreVsBookedProps extends CQCommonProps { coordinators: CQCoordinatorRow[] }
export function ScoreVsBooked({ coordinators, framework, copy, theme = defaultTheme }: ScoreVsBookedProps) {
  const cq = useCQ(framework);
  const dots = cq.coordinatorDots(coordinators);
  const s = styles(theme);
  const rateLabel = copy?.bookingRateLabel ?? 'Booking rate';
  const axisTick = { fontSize: 11, fill: theme.charcoalSoft };
  const asPct = (v: number) => `${Math.round(v * 100)}%`;
  const ticks = ([lo, hi]: [number, number]) => Array.from({ length: Math.round((hi - lo) * 10) + 1 }, (_, i) => Math.round((lo + i / 10) * 10) / 10);
  const xRange = dots.length ? axisRange(dots.map((d) => d.x)) : ([0, 1] as [number, number]);
  const yRange = dots.length ? axisRange(dots.map((d) => d.y)) : ([0, 1] as [number, number]);
  return (
    <Card theme={theme}>
      <SectionTitle theme={theme} hint={copy?.scoreVsBooked}>Call score vs {rateLabel}</SectionTitle>
      {dots.length === 0 ? <div style={s.small}>No coordinator with {MIN_CALLS} scored calls in this period.</div> : (
        <ResponsiveContainer width="100%" height={320}>
          <ScatterChart margin={{ top: 10, right: 24, bottom: 24, left: 8 }}>
            <CartesianGrid stroke={theme.blush} strokeDasharray="3 3" />
            <XAxis type="number" dataKey="x" domain={xRange} ticks={ticks(xRange)} tickFormatter={asPct} tick={axisTick}
              label={{ value: 'Avg call score', position: 'insideBottom', offset: -12, fontSize: 11, fill: theme.charcoalSoft }} />
            <YAxis type="number" dataKey="y" domain={yRange} ticks={ticks(yRange)} tickFormatter={asPct} tick={axisTick} width={52}
              label={{ value: `${rateLabel} (%)`, angle: -90, position: 'insideLeft', fontSize: 11, fill: theme.charcoalSoft, style: { textAnchor: 'middle' } }} />
            <ZAxis type="number" dataKey="z" range={[40, 600]} />
            <Tooltip cursor={{ strokeDasharray: '3 3' }} content={({ active, payload }) => {
              if (!active || !payload || !payload.length) return null;
              const d = payload[0].payload as { name: string; x: number; y: number };
              return (
                <div style={{ background: 'white', border: `1px solid ${theme.blush}`, borderRadius: 6, padding: '8px 10px', fontSize: 12, color: theme.charcoal }}>
                  <div style={{ fontWeight: 600, marginBottom: 2 }}>{d.name}</div>
                  <div>Avg call score {pct(d.x)}</div>
                  <div>{rateLabel} {pct(d.y)}</div>
                </div>
              );
            }} />
            <Scatter data={dots} isAnimationActive={false}>
              {dots.map((d) => <Cell key={`${d.name}-${d.z}`} fill={theme.salmon} fillOpacity={0.8} />)}
            </Scatter>
          </ScatterChart>
        </ResponsiveContainer>
      )}
    </Card>
  );
}

// ── The booking rate for each checkpoint (met / not met) and by call score band ───────────────────────
export interface BookedByScoreProps extends CQCommonProps { rows: CQCall[] }
export function BookedByScore({ rows, framework, copy, theme = defaultTheme }: BookedByScoreProps) {
  const cq = useCQ(framework);
  const byCheckpoint = useMemo(() => cq.bookedByCheckpoint(rows), [cq, rows]);
  const byBand = useMemo(() => cq.bookedByBand(rows), [cq, rows]);
  const s = styles(theme);
  const rateLabel = copy?.bookingRateLabel ?? 'Booking rate';
  return (
    <Card theme={theme}>
      <SectionTitle theme={theme} hint={copy?.bookedByScore}>{rateLabel} by checkpoint and call score</SectionTitle>
      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 24 }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead><tr><th style={{ ...s.th, textAlign: 'left' }}>Checkpoint</th><th style={s.th}>Met</th><th style={s.th}>Not met</th></tr></thead>
          <tbody>
            {framework.gates.map((g) => (
              <Fragment key={g.n}>
                <tr><td colSpan={3} style={{ ...s.td, textAlign: 'left', fontWeight: 700, background: theme.warmWhite }}>{outcomeLabel(g)}</td></tr>
                {byCheckpoint.filter((c) => c.outcome === g.n).map((c) => (
                  <tr key={`${c.outcome}-${c.name}`}>
                    <td style={{ ...s.td, textAlign: 'left', paddingLeft: 20 }}>{c.label}</td>
                    <td style={s.td}><CreditCell theme={theme} c={c.met} /></td>
                    <td style={s.td}><CreditCell theme={theme} c={c.notMet} /></td>
                  </tr>
                ))}
              </Fragment>
            ))}
          </tbody>
        </table>
        <table style={{ width: '100%', borderCollapse: 'collapse', alignSelf: 'start' }}>
          <thead><tr><th style={{ ...s.th, textAlign: 'left' }}>Call score</th><th style={s.th}>{rateLabel}</th></tr></thead>
          <tbody>{byBand.map((b) => <tr key={b.key}><td style={{ ...s.td, textAlign: 'left' }}>{b.label}</td><td style={s.td}><CreditCell theme={theme} c={b} /></td></tr>)}</tbody>
        </table>
      </div>
    </Card>
  );
}

// ── The criteria document (supplied by the consumer at run time) ──────────────────────────────────────
const MARKER_TEXT = {
  begin: "Start of the scorer's prompt: sent to the scorer word for word as its instructions.",
  end: "End of the scorer's prompt. Below is for people and is not sent to the scorer.",
};

const Inline = ({ s, theme }: { s: string; theme: Theme }) => (
  <>{parseInline(s).map((r, i) => (
    r.t === 'b' ? <strong key={i}>{r.s}</strong>
      : r.t === 'i' ? <em key={i}>{r.s}</em>
        : r.t === 'code' ? <code key={i} style={{ fontSize: 12, background: theme.warmWhite, padding: '0 3px', borderRadius: 3 }}>{r.s}</code>
          : <Fragment key={i}>{r.s}</Fragment>
  ))}</>
);

function MdBlockView({ b, theme }: { b: MdBlock; theme: Theme }) {
  const mdCell: CSSProperties = { padding: '6px 8px', fontSize: 12, color: theme.charcoal, borderBottom: `1px solid ${theme.warmWhite}`, textAlign: 'left', verticalAlign: 'top' };
  if (b.type === 'marker') {
    return <div role="note" style={{ margin: '14px 0', padding: '6px 10px', fontSize: 12, fontWeight: 600, color: theme.charcoal, background: theme.warmWhite, borderLeft: `4px solid ${theme.amber}` }}>{MARKER_TEXT[b.which]}</div>;
  }
  if (b.type === 'h') {
    const size = ({ 1: 18, 2: 16, 3: 14 } as Record<number, number>)[b.level] || 13;
    return <div style={{ fontSize: size, fontWeight: 700, color: theme.charcoal, margin: '16px 0 6px' }}><Inline theme={theme} s={b.text} /></div>;
  }
  if (b.type === 'table') {
    return (
      <div style={{ overflowX: 'auto', margin: '8px 0' }}>
        <table style={{ borderCollapse: 'collapse', width: '100%' }}>
          <thead><tr>{b.head.map((c, i) => <th key={i} style={{ ...mdCell, fontWeight: 600, borderBottom: `1px solid ${theme.blush}` }}><Inline theme={theme} s={c} /></th>)}</tr></thead>
          <tbody>{b.rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j} style={mdCell}><Inline theme={theme} s={c} /></td>)}</tr>)}</tbody>
        </table>
      </div>
    );
  }
  if (b.type === 'list') {
    const counters: Record<number, number> = {};
    return (
      <div style={{ margin: '6px 0' }}>
        {b.items.map((it, i) => {
          counters[it.depth] = it.ordered ? (counters[it.depth] || 0) + 1 : 0;
          Object.keys(counters).forEach((d) => { if (Number(d) > it.depth) delete counters[Number(d)]; });
          return (
            <div key={i} style={{ display: 'flex', gap: 6, marginLeft: it.depth * 18, fontSize: 13, color: theme.charcoal, lineHeight: 1.5 }}>
              <span style={{ minWidth: 14 }}>{it.ordered ? `${counters[it.depth]}.` : '•'}</span>
              <span><Inline theme={theme} s={it.text} /></span>
            </div>
          );
        })}
      </div>
    );
  }
  return <p style={{ fontSize: 13, color: theme.charcoal, lineHeight: 1.5, margin: '6px 0' }}><Inline theme={theme} s={b.text} /></p>;
}

export interface CriteriaSectionProps {
  /** The criteria document, fetched by the consumer (nothing is bundled). Missing = not loaded yet. */
  md?: string | null;
  /** The version to show before `md` is loaded (once loaded, the document's own version line wins). */
  version?: string | null;
  /** Called each time the section is opened: fetch `md` here to load it only when wanted. */
  onOpen?: () => void;
  /** Shown instead of the document when `md` failed to load. */
  error?: string | null;
  copy?: CQCopy;
  theme?: Theme;
}
/** Renders a criteria document the consumer supplies, collapsed until opened. */
export function CriteriaSection({ md, version, onOpen, error, copy, theme = defaultTheme }: CriteriaSectionProps) {
  const blocks = useMemo(() => (md ? parseBlocks(md) : []), [md]);
  const shown = (md ? criteriaVersion(md) : null) || version || null;
  const s = styles(theme);
  return (
    <Card theme={theme}>
      <SectionTitle theme={theme} hint={copy?.criteria}>Conversation quality criteria</SectionTitle>
      <div style={s.small}>Scorecard version {shown || 'unknown'}.</div>
      <details style={{ marginTop: 8 }} onToggle={(e) => { if ((e.currentTarget as HTMLDetailsElement).open) onOpen?.(); }}>
        <summary style={{ cursor: 'pointer', fontSize: 13, fontWeight: 600, color: theme.charcoal }}>Show the criteria</summary>
        <div style={{ marginTop: 8 }}>
          {md ? blocks.map((b, i) => <MdBlockView key={i} b={b} theme={theme} />)
            : error ? <div role="alert" style={s.small}>{error}</div>
              : <div role="status" style={s.small}>Loading the criteria…</div>}
        </div>
      </details>
    </Card>
  );
}

// ── Every section but the criteria, for the picked range (rows) and all calls (for the baseline) ───────
export interface ConversationQualityViewProps extends CQCommonProps {
  all: CQCall[];
  rows: CQCall[];
  /** See CoordinatorTable. */
  loadCalls?: CQLoadCalls;
}
export function ConversationQualityView({ all, rows, loadCalls, framework, links, copy, averageMinCalls = MIN_CALLS, theme = defaultTheme }: ConversationQualityViewProps) {
  const cq = useCQ(framework);
  const sum = useMemo(() => cq.summarise(rows, 'w', averageMinCalls), [cq, rows, averageMinCalls]);
  const weeks = useMemo(() => cq.weekly(rows, averageMinCalls), [cq, rows, averageMinCalls]);
  const base = useMemo(() => cq.baseline(all, averageMinCalls), [cq, all, averageMinCalls]);
  const coordinators = useMemo(() => cq.byCoordinator(rows), [cq, rows]);
  const common = { framework, links, copy, theme, averageMinCalls };
  return (
    <>
      <OutcomeAverages {...common} sum={sum} />
      <Outcome2Section {...common} rows={rows} />
      <WeeklyTrend {...common} weeks={weeks} base={base} />
      <CoordinatorTable {...common} rows={rows} coordinators={coordinators} loadCalls={loadCalls} />
      <ScoreVsBooked {...common} coordinators={coordinators} />
      <BookedByScore {...common} rows={rows} />
    </>
  );
}
