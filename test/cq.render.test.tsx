// Server-rendered with made-up calls and the synthetic framework.
import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { ConversationQualityView, CallList, CriteriaSection, OutcomeAverages, createConversationQuality, exampleFramework as fw } from '../src';
import type { CQCall, CQLinks } from '../src';

const text = (h: string) => h.replace(/<[^>]+>/g, ' ').replace(/&quot;/g, '"').replace(/&#x27;/g, "'").replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
const rows: CQCall[] = Array.from({ length: 12 }, (_, i) => ({
  date: '2030-01-07', tm: `10:${String(i).padStart(2, '0')}`, cu: i < 6 ? 'a' : 'b', co: i < 6 ? 'Person A' : 'Person B', ci: `id${i}`, cn: `N${i}`,
  sp: 60 + i, p: [80, 60, null], p2: [50, 100], c2: '10-', oq: 2, el: 1, bk: i % 2, lk: `rec/${i}`, q1: 'made-up quote', qf: 'made-up line',
}));

describe('render', () => {
  it('every section renders with the framework\'s labels; no links without link builders', () => {
    const html = renderToStaticMarkup(<ConversationQualityView framework={fw} all={rows} rows={rows} />);
    const t = text(html);
    for (const s of ['Average outcome scores', 'Bravo in detail', 'Weekly trend', 'Coordinator performance', 'Booking rate by checkpoint and call score', 'Outcome 1 Alpha', 'Checkpoint B1', 'Group one'])
      expect(t).toContain(s);
    expect(html).not.toContain('href=');
  });
  it('the call list links cases, recordings and the call page only through the consumer\'s builders, given the row', () => {
    const links: CQLinks = {
      caseUrl: (c) => (c.ci ? `https://crm.example/${c.ci}` : null),
      listenUrl: (c) => (c.rec ? `/api/calls/${c.call_id}/recording` : null),
      scoreUrl: (c) => `/calls/${c.call_id}`,
    };
    const calls = rows.slice(0, 2).map((c, i) => ({ ...c, call_id: `k${i}`, rec: i === 0 ? 1 : 0 }));
    const html = renderToStaticMarkup(<CallList framework={fw} links={links} calls={calls} />);
    expect(html).toContain('href="https://crm.example/id0"');
    expect(html).toContain('href="/api/calls/k0/recording"');
    expect(html).not.toContain('href="/api/calls/k1/recording"');
    expect(html).toContain('href="/calls/k1"');
    expect(html.match(/target="_blank"/g)).toHaveLength(3);   // 2 cases + 1 recording; the call page stays in the app
    expect(text(html)).toContain('"made-up quote"');
    expect(text(renderToStaticMarkup(<CallList framework={fw} calls={rows.slice(0, 1)} />))).toContain('None');
  });
  it('hints come only from copy', () => {
    const sum = createConversationQuality(fw).summarise(rows);
    // the hint is the round ⓘ marker (cursor:help); bars carry their own titles, which are not hints
    expect(renderToStaticMarkup(<OutcomeAverages framework={fw} sum={sum} />)).not.toContain('cursor:help');
    const withHint = renderToStaticMarkup(<OutcomeAverages framework={fw} sum={sum} copy={{ outcomes: 'Made-up hint' }} />);
    expect(withHint).toContain('title="Made-up hint"');
    expect(withHint).toContain('cursor:help');
  });
  it('the criteria section renders the document it is given (nothing bundled)', () => {
    const t = text(renderToStaticMarkup(<CriteriaSection md={'# Made-up\nScorecard version: `0.1`\n\nA line.'} />));
    expect(t).toContain('Scorecard version 0.1.');
    expect(t).toContain('Made-up');
  });
});

describe('no explanatory text without copy', () => {
  it('hover titles are values only without copy, sentences with it', () => {
    const titles = (h: string) => [...h.matchAll(/title="([^"]*)"/g)].map((m) => m[1].replace(/&#x27;/g, "'"));
    const plain = titles(renderToStaticMarkup(<ConversationQualityView framework={fw} all={rows} rows={rows} />));
    expect(plain.length).toBeGreaterThan(0);
    const sentences = plain.filter((t) => /\b(where|average|over|met on)\b/i.test(t));
    expect(sentences).toEqual([]);
    expect(plain.some((t) => /^\d+% · 12 calls$/.test(t))).toBe(true);
    const withCopy = titles(renderToStaticMarkup(<ConversationQualityView framework={fw} all={rows} rows={rows} copy={{ outcomes: 'Made-up hint' }} />));
    expect(withCopy).toContain('Average over 12 calls where it applies');
  });
});

describe('averageMinCalls', () => {
  const few = rows.slice(0, 3);
  it('default: averages on fewer than MIN_CALLS calls are blank (as cct-dash)', () => {
    const t = text(renderToStaticMarkup(<ConversationQualityView framework={fw} all={few} rows={few} />));
    expect(t).toMatch(/Average call score\s*–/);
  });
  it('0: averages show at any number of calls; the booking rate figures keep MIN_CALLS', () => {
    const t = text(renderToStaticMarkup(<ConversationQualityView framework={fw} all={few} rows={few} averageMinCalls={0} />));
    expect(t).toMatch(/Average call score\s*\d+%/);
    expect(t).toMatch(/Outcome 1 Alpha\s*80%/);
    expect(t).toMatch(/Group one\s*50%/);
    expect(t).toContain('No coordinator with 10 scored calls in this period.');
    expect(t).not.toMatch(/Checkpoint A1\s*\d+%/);   // booking rate by checkpoint: under the floor, blank
  });
});

describe('copy with only the booking rate label', () => {
  it('renames the booking rate everywhere, with no hints and no sentence titles', () => {
    const html = renderToStaticMarkup(<ConversationQualityView framework={fw} all={rows} rows={rows} averageMinCalls={0} copy={{ bookingRateLabel: 'RATE' }} />);
    const titles = [...html.matchAll(/title="([^"]*)"/g)].map((m) => m[1]);
    expect(titles.filter((t) => /\b(where|average|over|met on)\b/i.test(t))).toEqual([]);
    expect(html).not.toContain('cursor:help');
    const t = text(html);
    expect(t).toContain('Call score vs RATE');
    expect(t).toContain('RATE by checkpoint and call score');
    expect(t).not.toMatch(/booking rate/i);
  });
  it('a section\'s own copy key turns on its hint and sentence titles', () => {
    const titles = (c: Record<string, string>) => [...renderToStaticMarkup(<ConversationQualityView framework={fw} all={rows} rows={rows} copy={c} />).matchAll(/title="([^"]*)"/g)].map((m) => m[1]);
    expect(titles({ outcomes: 'x' })).toContain('Average over 12 calls where it applies');
    expect(titles({ detail: 'x' }).some((t) => t.startsWith('Met on '))).toBe(true);
    expect(titles({ coordinators: 'x' })).toContain('Outcome 1 Alpha: average percentage');
  });
});
