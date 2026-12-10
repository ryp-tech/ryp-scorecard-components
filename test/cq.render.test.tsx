// Server-rendered with made-up calls and the synthetic framework.
import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { ConversationQualityView, CallList, CriteriaSection, OutcomeAverages, createConversationQuality, exampleFramework as fw } from '../src';
import type { CQCall } from '../src';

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
  it('the call list links cases and recordings only through the consumer\'s builders', () => {
    const links = { caseUrl: (id: string) => `https://crm.example/${id}`, listenUrl: (lk: string) => `https://media.example/${lk}` };
    const html = renderToStaticMarkup(<CallList framework={fw} links={links} calls={rows.slice(0, 2)} />);
    expect(html).toContain('href="https://crm.example/id0"');
    expect(html).toContain('href="https://media.example/rec/0"');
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
