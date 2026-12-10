// Conversation Quality maths on SYNTHETIC rows and the synthetic example framework only.
import { describe, expect, it } from 'vitest';
import { createConversationQuality, exampleFramework as fw, MIN_CALLS, pct, perCall, DASH, mondayOf, axisRange, sortRows, weightOf } from '../src';
import type { CQCall } from '../src';

const Q = createConversationQuality(fw);
const call = (date: string, cu: string, more: Partial<CQCall> = {}): CQCall => ({ date, tm: '10:00', cu, co: `Person ${cu}`, ci: `id-${cu}-${date}`, cn: 'C-1', el: 1, bk: 0, ...more });
const times = (n: number, f: (i: number) => CQCall) => Array.from({ length: n }, (_, i) => f(i));

describe('call figures', () => {
  it('percentages win over the reference scores; older rows fall back to g and s', () => {
    expect(Q.outcomeFractions(call('2030-01-02', 'a', { p: [100, null, 50], g: '000' }))).toEqual([1, null, 0.5]);
    expect(Q.outcomeFractions(call('2030-01-02', 'a', { g: '21-' }))).toEqual([1, 0.5, null]);
    expect(Q.callScore(call('2030-01-02', 'a', { sp: 64, s: 0.1 }))).toBeCloseTo(0.64);
    expect(Q.callScore(call('2030-01-02', 'a', { s: 0.3 }))).toBe(0.3);
    expect(Q.callScore(call('2030-01-02', 'a'))).toBeNull();
    expect(Q.gateScores('2x1')).toEqual([2, null, 1]);
  });
  it('detail checkpoints by name; a c2 of another length reads as nothing', () => {
    expect(Q.checkpointsOf('10-')).toEqual({ b1: '1', b2: '0', b3: '-' });
    expect(Q.checkpointsOf('10')).toEqual({});
  });
  it('quotes in outcome order, then the client line', () => {
    expect(Q.quotesOf(call('2030-01-02', 'a', { q3: 'c', q1: 'a', qf: 'f' }))).toEqual([
      { label: 'Outcome 1 Alpha', text: 'a' }, { label: 'Outcome 3 Charlie', text: 'c' }, { label: 'Client', text: 'f' }]);
  });
});

describe('summaries', () => {
  it('weighted averages; counts are scored calls; under the floor is null', () => {
    const rows = [...times(MIN_CALLS, () => call('2030-01-02', 'a', { sp: 80, p: [100, 50, null], oq: 2, w: 1 })),
      call('2030-01-03', 'a', { sp: 20, p: [0, 0, 0], oq: 4, w: 3 })];
    const s = Q.summarise(rows);
    expect(s.calls).toBe(11);
    expect(s.avgScore).toBeCloseTo((10 * 0.8 + 3 * 0.2) / 13);
    expect(s.gates[0]).toMatchObject({ n: 1, calls: 11 });
    expect(s.gates[0].avg).toBeCloseTo(10 / 13);
    expect(s.gates[2]).toMatchObject({ calls: 1, avg: null });   // under the floor
    expect(s.openQuestions).toBeCloseTo((10 * 2 + 3 * 4) / 13);
    expect(Q.summarise(rows.slice(0, 3)).avgScore).toBeNull();
    expect(Q.summarise(rows.slice(0, 3), 'w', 0).avgScore).toBeCloseTo(0.8);
  });
  it('a weight of 0 counts the call but not in the figure; a missing weight is 1', () => {
    expect(weightOf(call('2030-01-02', 'a'))).toBe(1);
    const rows = [...times(MIN_CALLS, () => call('2030-01-02', 'a', { sp: 50 })), call('2030-01-02', 'a', { sp: 100, w: 0 })];
    expect(Q.summarise(rows)).toMatchObject({ calls: 11, avgScore: 0.5 });
  });
  it('the detail outcome: group averages and checkpoint rates', () => {
    const rows = times(MIN_CALLS, (i) => call('2030-01-02', 'a', { p2: [i < 5 ? 100 : 0, null], c2: i < 4 ? '1-0' : '0-0' }));
    const d = Q.outcome2Detail(rows);
    expect(d.groups[0]).toMatchObject({ key: 'one', calls: 10, avg: 0.5 });
    expect(d.groups[1]).toMatchObject({ key: 'two', calls: 0, avg: null });
    expect(d.checkpoints.find((c) => c.name === 'b1')).toMatchObject({ n: 10, met: 4, rate: 0.4 });
    expect(d.checkpoints.find((c) => c.name === 'b2')).toMatchObject({ n: 0, rate: null });
  });
  it('weekly points by Monday, and the baseline from its window and baseline weights', () => {
    expect(mondayOf('2030-01-06')).toBe('2029-12-31');
    const rows = [...times(MIN_CALLS, () => call('2030-01-07', 'a', { sp: 60, wb: 1 })), ...times(MIN_CALLS, () => call('2030-02-04', 'a', { sp: 90, wb: 1 }))];
    const weeks = Q.weekly(rows);
    expect(weeks.map((w) => [w.week, w.calls])).toEqual([['2030-01-07', 10], ['2030-02-04', 10]]);
    expect(weeks[0].avgScore).toBeCloseTo(0.6);
    expect(weeks[1].avgScore).toBeCloseTo(0.9);
    const base = Q.baseline(rows);
    expect(base.calls).toBe(10);
    expect(base.avgScore).toBeCloseTo(0.6);
  });
});

describe('booking rate and coordinators', () => {
  const rows = [
    ...times(12, (i) => call('2030-01-02', 'a', { sp: 80, p: [100, 50, 70], bk: i < 6 ? 1 : 0, co: i === 11 ? 'Latest A' : 'Person a', tm: `10:${String(i).padStart(2, '0')}` })),
    ...times(3, () => call('2030-01-02', 'b', { sp: 40, p: [20, 40, 60], el: 0 })),
  ];
  it('booking rate on eligible calls only', () => {
    expect(Q.bookedAfterCall(rows)).toEqual({ n: 12, booked: 6, rate: 0.5 });
  });
  it('one row per coordinator: latest name, lowest outcome, no floor but the booking rate', () => {
    const [a, b] = sortRows(Q.byCoordinator(rows) as unknown as Record<string, unknown>[], 'name', 'asc') as unknown as ReturnType<typeof Q.byCoordinator>;
    expect(a).toMatchObject({ cu: 'a', name: 'Latest A', calls: 12, focus: 2, focusAvg: 0.5, creditN: 12, creditBooked: 6, bookedAfterCall: 0.5 });
    expect(b).toMatchObject({ cu: 'b', calls: 3, focus: 1, creditN: 0, bookedAfterCall: null });
    expect(b.avgScore).toBeCloseTo(0.4);
    const dots = Q.coordinatorDots([a, b]);
    expect(dots).toHaveLength(1);
    expect(dots[0]).toMatchObject({ name: 'Latest A', y: 0.5, z: 12 });
    expect(dots[0].x).toBeCloseTo(0.8);
  });
  it('booking rate by checkpoint (met / not met) and by score band', () => {
    const el = times(MIN_CALLS * 2, (i) => call('2030-01-02', 'c', { sp: i < 10 ? 30 : 90, ck: i < 10 ? '00---0' : '11---1', bk: i < 10 ? 0 : 1 }));
    const byCp = Q.bookedByCheckpoint(el);
    expect(byCp.find((c) => c.name === 'a1')).toMatchObject({ met: { n: 10, rate: 1 }, notMet: { n: 10, rate: 0 } });
    expect(Q.bookedByBand(el).map((b) => [b.key, b.n, b.rate])).toEqual([['low', 10, 0], ['mid', 0, null], ['high', 10, 1]]);
    // JSON-safe bands: no min = no lower bound (a framework served as JSON cannot carry -Infinity)
    const open = createConversationQuality(JSON.parse(JSON.stringify({ ...fw, scoreBands: [{ key: 'lo', label: 'lo', max: 0.5 }, { key: 'hi', label: 'hi', min: 0.5 }] })));
    expect(open.bookedByBand([...el, ...times(MIN_CALLS, () => call('2030-01-02', 'd', { sp: -5, bk: 1 }))]).map((b) => [b.key, b.n])).toEqual([['lo', 20], ['hi', 10]]);
  });
  it('a coordinator\'s calls newest first', () => {
    expect(Q.callsFor(rows, 'a')[0].co).toBe('Latest A');
  });
});

describe('formatting helpers', () => {
  it('pct, perCall and the dash', () => {
    expect([pct(0.456), pct(null), perCall(1.25), perCall(undefined)]).toEqual(['46%', DASH, '1.3', DASH]);
  });
  it('axis range to the nearest 10%, within 0 to 100%', () => {
    expect(axisRange([0.42, 0.67])).toEqual([0.4, 0.7]);
    expect(axisRange([1, 1])).toEqual([1, 1]);
    expect(axisRange([0.5, 0.5])).toEqual([0.5, 0.6]);
  });
  it('sort keeps blanks last both ways', () => {
    const r = [{ k: 2 }, { k: null }, { k: 1 }];
    expect(sortRows(r, 'k', 'asc').map((x) => x.k)).toEqual([1, 2, null]);
    expect(sortRows(r, 'k', 'desc').map((x) => x.k)).toEqual([2, 1, null]);
  });
});

describe('the average floor is a parameter', () => {
  const few = times(3, () => call('2030-01-07', 'a', { sp: 60, p: [100, 50, null], p2: [50, null], c2: '1--', wb: 1, el: 1, bk: 1 }));
  it('summarise, outcome2Detail, weekly and baseline take min; the booking rate keeps MIN_CALLS', () => {
    expect(Q.summarise(few).avgScore).toBeNull();
    expect(Q.summarise(few, 'w', 0).avgScore).toBeCloseTo(0.6);
    expect(Q.outcome2Detail(few).groups[0].avg).toBeNull();
    expect(Q.outcome2Detail(few, 'w', 0).groups[0].avg).toBeCloseTo(0.5);
    expect(Q.outcome2Detail(few, 'w', 0).checkpoints[0]).toMatchObject({ n: 3, rate: 1 });
    expect(Q.weekly(few)[0].avgScore).toBeNull();
    expect(Q.weekly(few, 0)[0].avgScore).toBeCloseTo(0.6);
    expect(Q.baseline(few, 0).avgScore).toBeCloseTo(0.6);
    expect(Q.bookedAfterCall(few)).toEqual({ n: 3, booked: 3, rate: null });
  });
});
