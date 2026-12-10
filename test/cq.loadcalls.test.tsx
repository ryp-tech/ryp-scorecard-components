// @vitest-environment jsdom
// Opening a coordinator's row with and without `loadCalls`, in a DOM. Made-up calls only.
import { afterEach, describe, expect, it } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { CoordinatorTable, createConversationQuality, exampleFramework as fw } from '../src';
import type { CQCall } from '../src';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const Q = createConversationQuality(fw);
const rows: CQCall[] = Array.from({ length: 3 }, (_, i) => ({ date: `2030-01-0${i + 1}`, tm: '10:00', cu: 'a', co: 'Person A', call_id: `k${i}`, sp: 70, p: [80, 60, 50], el: 1, bk: 0 }));
let root: Root | null = null;
let host: HTMLElement | null = null;
afterEach(() => { act(() => root?.unmount()); host?.remove(); root = null; host = null; });

async function openRow(loadCalls?: (cu: string) => Promise<CQCall[]>) {
  host = document.createElement('div'); document.body.appendChild(host);
  root = createRoot(host);
  await act(async () => { root!.render(<CoordinatorTable framework={fw} rows={rows} coordinators={Q.byCoordinator(rows)} loadCalls={loadCalls} />); });
  const row = [...host.querySelectorAll('tbody tr')].find((tr) => tr.textContent?.includes('Person A')) as HTMLElement;
  await act(async () => { row.click(); });
  return host;
}

describe('loadCalls', () => {
  it('without it, an opened row lists the coordinator\'s calls from rows, newest first', async () => {
    const h = await openRow();
    expect(h.textContent).toContain('3 Jan 2030');
    expect(h.textContent).not.toContain('Loading calls');
  });
  it('with it, the row shows loading, then the loaded calls with their quotes', async () => {
    let resolve: (c: CQCall[]) => void = () => {};
    const asked: string[] = [];
    const h = await openRow((cu) => { asked.push(cu); return new Promise((r) => { resolve = r; }); });
    expect(asked).toEqual(['a']);
    expect(h.textContent).toContain('Loading calls');
    await act(async () => { resolve(rows.map((c) => ({ ...c, q1: 'made-up quote' }))); });
    expect(h.textContent).not.toContain('Loading calls');
    expect(h.textContent).toContain('1 quote');
    expect(h.textContent).toContain('made-up quote');
  });
  it('on a failed load, the calls from rows still show, with a note', async () => {
    const h = await openRow(() => Promise.reject(new Error('nope')));
    await act(async () => {});
    expect(h.textContent).toContain('Quotes could not be loaded');
    expect(h.textContent).toContain('3 Jan 2030');
  });
});

describe('CriteriaSection, loaded on open', () => {
  it('collapsed with no md: calls onOpen when opened and shows loading; renders md once given', async () => {
    const { CriteriaSection } = await import('../src');
    let opened = 0;
    host = document.createElement('div'); document.body.appendChild(host);
    root = createRoot(host);
    const render = (md?: string) => act(async () => { root!.render(<CriteriaSection md={md} version="0.1" onOpen={() => { opened++; }} />); });
    await render();
    expect(host.textContent).toContain('Scorecard version 0.1.');
    expect(opened).toBe(0);
    const details = host.querySelector('details') as HTMLDetailsElement;
    // jsdom fires 'toggle' itself (asynchronously) when open is set: wait for it rather than dispatching one.
    await act(async () => {
      const toggled = new Promise((r) => details.addEventListener('toggle', r, { once: true }));
      details.open = true;
      await toggled;
    });
    expect(opened).toBe(1);
    expect(host.textContent).toContain('Loading the criteria');
    await render('# Made-up heading\nScorecard version: `0.2`\n\nA made-up line.');
    expect(host.textContent).toContain('Scorecard version 0.2.');
    expect(host.textContent).toContain('Made-up heading');
    expect(host.textContent).not.toContain('Loading the criteria');
  });
});
