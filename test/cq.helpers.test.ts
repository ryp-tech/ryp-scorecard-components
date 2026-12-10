import { describe, expect, it } from 'vitest';
import { parseBlocks, parseInline, criteriaVersion, filterByRange, matureWindow, addDays } from '../src';

describe('markdown reader (made-up document)', () => {
  const md = ['# Title', 'Scorecard version: `9.9`', '', 'Some **bold** and *it* and `code`.', '<!-- BEGIN SCORER PROMPT -->',
    '- one', '  - nested', '1. first', '<!-- a comment -->', '| A | B |', '|---|---|', '| 1 | 2 |', '<!-- END SCORER PROMPT -->'].join('\n');
  it('blocks: heading, paragraph, markers, list, table; comments dropped', () => {
    expect(parseBlocks(md).map((b) => b.type)).toEqual(['h', 'p', 'p', 'marker', 'list', 'table', 'marker']);
    const list = parseBlocks(md).find((b) => b.type === 'list');
    expect(list).toEqual({ type: 'list', items: [{ depth: 0, ordered: false, text: 'one' }, { depth: 1, ordered: false, text: 'nested' }, { depth: 0, ordered: true, text: 'first' }] });
  });
  it('inline runs and the version line', () => {
    expect(parseInline('a **b** *c* `d`').map((r) => r.t)).toEqual(['text', 'b', 'text', 'i', 'text', 'code']);
    expect(criteriaVersion(md)).toBe('9.9');
    expect(criteriaVersion('nothing')).toBeNull();
  });
});

describe('dates', () => {
  it('filterByRange is inclusive; a missing end returns all', () => {
    const rows = [{ date: '2030-01-01' }, { date: '2030-01-05' }, { date: '2030-01-09' }];
    expect(filterByRange(rows, '2030-01-01', '2030-01-05')).toHaveLength(2);
    expect(filterByRange(rows, null, '2030-01-05')).toHaveLength(3);
    expect(filterByRange(null, 'a', 'b')).toEqual([]);
  });
  it('final-day windows end today - 8', () => {
    expect(addDays('2030-03-01', -1)).toBe('2030-02-28');
    expect(matureWindow(7, '2030-01-20')).toEqual({ from: '2030-01-06', to: '2030-01-12' });
    expect(matureWindow(7, '2030-01-20', 1)).toEqual({ from: '2029-12-30', to: '2030-01-05' });
  });
});
