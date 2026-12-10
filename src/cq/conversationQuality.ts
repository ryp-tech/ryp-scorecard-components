// Conversation Quality: every figure, worked out from scored call rows (CQCall). Pure functions only.
// Scoring is a sample: every share, average and rate is weighted by the row's weight (missing = 1), so it
// stands for all in-scope calls; the counts are scored calls. A row without p or sp (an older row) falls
// back to its reference g and s: 2 = 100%, 1 = 50%, 0 = 0%. Every figure is a fraction 0 to 1.
import type {
  CQBooked, CQCall, CQCoordinatorRow, CQDot, CQFramework, CQGateSummary, CQSummary, CQWeekPoint,
} from './types';

/** The sample floor: a figure built on fewer scored calls than this (unweighted) is not shown (null). */
export const MIN_CALLS = 10;
const floor = (value: number | null, n: number, min = MIN_CALLS) => (n >= min ? value : null);

export const weightOf = (r: CQCall, key: 'w' | 'wb' = 'w') => (r[key] == null ? 1 : Number(r[key]));

function wmean(rows: CQCall[], f: (r: CQCall) => number | null, key: 'w' | 'wb' = 'w'): number | null {
  let num = 0; let den = 0;
  for (const r of rows) {
    const w = weightOf(r, key);
    const v = f(r);
    if (!(w > 0) || v == null) continue;
    num += w * v; den += w;
  }
  return den ? num / den : null;
}

/** The Monday of the week a 'YYYY-MM-DD' date falls in. */
export function mondayOf(date: string): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  return d.toISOString().slice(0, 10);
}

/** An axis range around the values, out to the nearest 10% either side, within 0 to 100%. */
export function axisRange(values: number[]): [number, number] {
  const lo = Math.max(0, Math.floor(Math.min(...values) * 10 + 1e-9) / 10);
  const hi = Math.min(1, Math.ceil(Math.max(...values) * 10 - 1e-9) / 10);
  return [lo, hi > lo ? hi : Math.min(1, lo + 0.1)];
}

/** Sort on one key; blanks always last whichever way. */
export function sortRows<T extends Record<string, unknown>>(rows: T[], key: string, dir: 'asc' | 'desc'): T[] {
  const sign = dir === 'asc' ? 1 : -1;
  return [...rows].sort((a, b) => {
    const av = a[key] as unknown; const bv = b[key] as unknown;
    if (av == null && bv == null) return 0;
    if (av == null) return 1;
    if (bv == null) return -1;
    return sign * (typeof av === 'string' ? av.localeCompare(String(bv)) : (av as number) - (bv as number));
  });
}

/** A figure that does not apply or is under the floor shows as a dash. */
export const DASH = '–';
export const pct = (x: number | null | undefined) => (x == null ? DASH : `${Math.round(x * 100)}%`);
/** Open questions per call, to one decimal. */
export const perCall = (x: number | null | undefined) => (x == null ? DASH : Number(x).toFixed(1));

/** The framework-bound functions. Build once per framework (e.g. at module level or with useMemo). */
export function createConversationQuality(fw: CQFramework) {
  const N = fw.gates.length;
  const detailIdx = fw.gates.findIndex((g) => g.n === fw.detail.outcome);

  /** A row's detail-outcome checkpoints by name: '1', '0' or '-'; {} for a c2 of another length. */
  function checkpointsOf(c2: string | null | undefined): Record<string, string> {
    if (typeof c2 !== 'string' || c2.length !== fw.detail.checkpoints.length) return {};
    return Object.fromEntries(fw.detail.checkpoints.map((c, i) => [c.name, c2[i]]));
  }

  /** '21-0-22' -> [2, 1, null, 0, null, 2, 2] (one per outcome). */
  function gateScores(g: string | null | undefined): Array<number | null> {
    const out: Array<number | null> = [];
    for (let i = 0; i < N; i += 1) {
      const ch = (g || '')[i];
      out.push(ch === '0' || ch === '1' || ch === '2' ? Number(ch) : null);
    }
    return out;
  }

  /** A row's outcome percentages as fractions (null where an outcome does not apply): p, or g on older rows. */
  function outcomeFractions(r: CQCall): Array<number | null> {
    if (Array.isArray(r.p)) return fw.gates.map((_, i) => (r.p![i] == null ? null : Number(r.p![i]) / 100));
    return gateScores(r.g).map((v) => (v == null ? null : v / 2));
  }

  /** A row's call score as a fraction: sp / 100, or the reference s on an older row. */
  function callScore(r: CQCall): number | null {
    if (r.sp != null) return Number(r.sp) / 100;
    return r.s == null ? null : Number(r.s);
  }

  /** Each outcome's weighted average over the calls where it applies; calls = scored calls where it applies. */
  function outcomeAverages(rows: CQCall[], key: 'w' | 'wb' = 'w', min = MIN_CALLS): CQGateSummary[] {
    const n = new Array(N).fill(0); const num = new Array(N).fill(0); const den = new Array(N).fill(0);
    for (const r of rows) {
      const w = weightOf(r, key);
      outcomeFractions(r).forEach((v, i) => {
        if (v == null) return;
        n[i] += 1;
        if (w > 0) { num[i] += w * v; den[i] += w; }
      });
    }
    return fw.gates.map((gate, i) => ({ ...gate, calls: n[i], avg: floor(den[i] ? num[i] / den[i] : null, n[i], min) }));
  }

  /** The detail outcome: each group's weighted average, and each checkpoint's weighted met rate (min: the floor). */
  function outcome2Detail(rows: CQCall[], key: 'w' | 'wb' = 'w', min = MIN_CALLS) {
    const groups = fw.detail.groups.map((g) => ({ ...g, calls: 0, num: 0, den: 0 }));
    const cps = fw.detail.checkpoints.map((c) => ({ ...c, n: 0, met: 0, num: 0, den: 0 }));
    for (const r of rows) {
      const w = weightOf(r, key);
      if (Array.isArray(r.p2)) {
        groups.forEach((g, i) => {
          const v = r.p2![i];
          if (v == null) return;
          g.calls += 1;
          if (w > 0) { g.num += w * (Number(v) / 100); g.den += w; }
        });
      }
      if (typeof r.c2 === 'string') {
        const byName = checkpointsOf(r.c2);
        cps.forEach((c) => {
          const ch = byName[c.name];
          if (ch !== '0' && ch !== '1') return;
          c.n += 1;
          if (ch === '1') c.met += 1;
          if (w > 0) { c.den += w; if (ch === '1') c.num += w; }
        });
      }
    }
    return {
      groups: groups.map(({ num, den, ...g }) => ({ ...g, avg: floor(den ? num / den : null, g.calls, min) })),
      checkpoints: cps.map(({ num, den, ...c }) => ({ ...c, rate: floor(den ? num / den : null, c.n, min) })),
    };
  }

  function summarise(rows: CQCall[], key: 'w' | 'wb' = 'w', min = MIN_CALLS): CQSummary {
    return {
      calls: rows.length,
      avgScore: floor(wmean(rows, callScore, key), rows.filter((r) => callScore(r) != null).length, min),
      gates: outcomeAverages(rows, key, min),
      openQuestions: floor(wmean(rows, (r) => (r.oq == null ? null : Number(r.oq)), key), rows.filter((r) => r.oq != null).length, min),
    };
  }

  /** One point per Monday week: calls, average call score and each outcome's average (g1..gN); min: the floor. */
  function weekly(rows: CQCall[], min = MIN_CALLS): CQWeekPoint[] {
    const byWeek = new Map<string, CQCall[]>();
    for (const r of rows) {
      const w = mondayOf(r.date);
      if (!byWeek.has(w)) byWeek.set(w, []);
      byWeek.get(w)!.push(r);
    }
    return [...byWeek.keys()].sort().map((week) => {
      const sum = summarise(byWeek.get(week)!, 'w', min);
      const point: CQWeekPoint = { week, calls: sum.calls, avgScore: sum.avgScore };
      sum.gates.forEach((g) => { point[`g${g.n}`] = g.avg; });
      return point;
    });
  }

  /** The baseline figures (baseline window, baseline weights), from all rows whatever range is picked. */
  function baseline(allRows: CQCall[], min = MIN_CALLS) {
    const sum = summarise(allRows.filter((r) => r.date >= fw.baseline.from && r.date <= fw.baseline.to && weightOf(r, 'wb') > 0), 'wb', min);
    const out: { calls: number; avgScore: number | null; [g: string]: number | null } = { calls: sum.calls, avgScore: sum.avgScore };
    sum.gates.forEach((g) => { out[`g${g.n}`] = g.avg; });
    return out;
  }

  /** The booking rate: booked credit / scored calls on eligible cases (el = 1); n and booked are counts. */
  function bookedAfterCall(rows: CQCall[]): CQBooked {
    const el = rows.filter((r) => r.el === 1);
    const booked = el.filter((r) => r.bk === 1).length;
    return { n: el.length, booked, rate: floor(wmean(el, (r) => (r.bk === 1 ? 1 : 0)), el.length) };
  }

  /** The lowest outcome (ties: the earliest); null when no outcome applies. */
  function focusGate(gates: CQGateSummary[]): number | null {
    let best: CQGateSummary | null = null;
    for (const g of gates) {
      if (g.avg == null) continue;
      if (!best || g.avg < (best.avg as number)) best = g;
    }
    return best ? best.n : null;
  }

  /** One row per coordinator (cu); the name on their latest call. Everything but the booking rate has no floor. */
  function byCoordinator(rows: CQCall[]): CQCoordinatorRow[] {
    const groups = new Map<string, CQCall[]>();
    for (const r of rows) {
      if (!r.cu) continue;
      if (!groups.has(r.cu)) groups.set(r.cu, []);
      groups.get(r.cu)!.push(r);
    }
    return [...groups.entries()].map(([cu, calls]) => {
      const sum = summarise(calls, 'w', 0);
      const credit = bookedAfterCall(calls);
      const latest = [...calls].sort((a, b) => `${b.date} ${b.tm || ''}`.localeCompare(`${a.date} ${a.tm || ''}`)).find((c) => c.co);
      const { gates } = sum;
      const focus = focusGate(gates);
      const row: CQCoordinatorRow = {
        cu,
        name: latest ? (latest.co as string) : cu,
        calls: sum.calls,
        avgScore: sum.avgScore,
        gates,
        openQuestions: sum.openQuestions,
        focus,
        focusAvg: focus == null ? null : gates[fw.gates.findIndex((g) => g.n === focus)].avg,
        creditN: credit.n,
        creditBooked: credit.booked,
        bookedAfterCall: credit.rate,
      };
      gates.forEach((g) => { row[`g${g.n}`] = g.avg; });
      return row;
    });
  }

  /** One dot per coordinator with MIN_CALLS calls and both figures: x call score, y booking rate, z calls. */
  function coordinatorDots(coordinators: CQCoordinatorRow[]): CQDot[] {
    return coordinators.filter((c) => c.calls >= MIN_CALLS && c.avgScore != null && c.bookedAfterCall != null)
      .map((c) => ({ name: c.name, x: c.avgScore as number, y: c.bookedAfterCall as number, z: c.calls }))
      .sort((a, b) => b.z - a.z);
  }

  /** A row's checkpoint i of framework.checkpoints: '1', '0' or '-' (detail outcome from c2 when there is no ck). */
  function checkpointAt(r: CQCall, i: number): string {
    if (typeof r.ck === 'string' && r.ck.length === fw.checkpoints.length) return r.ck[i];
    const c = fw.checkpoints[i];
    return c.outcome === fw.detail.outcome ? (checkpointsOf(r.c2)[c.name] || '-') : '-';
  }

  /** For each checkpoint, the booking rate on eligible calls where it was met and where it was not met. */
  function bookedByCheckpoint(rows: CQCall[]) {
    const el = rows.filter((r) => r.el === 1);
    return fw.checkpoints.map((c, i) => {
      const met: CQCall[] = []; const notMet: CQCall[] = [];
      for (const r of el) {
        const ch = checkpointAt(r, i);
        if (ch === '1') met.push(r); else if (ch === '0') notMet.push(r);
      }
      return { ...c, met: bookedAfterCall(met), notMet: bookedAfterCall(notMet) };
    });
  }

  /** The booking rate by call score band. */
  function bookedByBand(rows: CQCall[]) {
    const el = rows.filter((r) => r.el === 1 && callScore(r) != null);
    const inBand = (s: number, b: CQFramework['scoreBands'][number]) => (b.min == null || s >= b.min) && (b.max == null || s < b.max);
    return fw.scoreBands.map((b) => ({ key: b.key, label: b.label, ...bookedAfterCall(el.filter((r) => inBand(callScore(r) as number, b))) }));
  }

  /** A coordinator's calls, newest first. */
  function callsFor(rows: CQCall[], cu: string): CQCall[] {
    return rows.filter((r) => r.cu === cu).sort((a, b) => `${b.date} ${b.tm || ''}`.localeCompare(`${a.date} ${a.tm || ''}`));
  }

  /** The quotes on a call, in outcome order, then the client line. */
  function quotesOf(r: CQCall): Array<{ label: string; text: string }> {
    const out = fw.gates.filter((g) => r[`q${g.n}`]).map((g) => ({ label: `Outcome ${g.n} ${g.name}`, text: r[`q${g.n}`] as string }));
    if (r.qf) out.push({ label: fw.clientQuoteLabel ?? 'Client', text: r.qf });
    return out;
  }

  return {
    framework: fw, detailIndex: detailIdx,
    checkpointsOf, gateScores, outcomeFractions, callScore, outcomeAverages, outcome2Detail, summarise, weekly,
    baseline, bookedAfterCall, focusGate, byCoordinator, coordinatorDots, bookedByCheckpoint, bookedByBand,
    callsFor, quotesOf,
  };
}

export type ConversationQuality = ReturnType<typeof createConversationQuality>;
