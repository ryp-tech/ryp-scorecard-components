// A small Markdown reader for a criteria document: headings, paragraphs, lists (nested by indent, bulleted
// or numbered), tables, **bold**, *italic*, `code`, and BEGIN / END SCORER PROMPT comment markers. It returns
// plain data; CriteriaSection turns it into React elements, so no HTML from the document is ever injected.
// The document itself is supplied by the consumer at run time; none ships with this package.

export type MdInline = { t: 'text' | 'b' | 'i' | 'code'; s: string };
export type MdBlock =
  | { type: 'marker'; which: 'begin' | 'end' }
  | { type: 'h'; level: number; text: string }
  | { type: 'table'; head: string[]; rows: string[][] }
  | { type: 'list'; items: Array<{ depth: number; ordered: boolean; text: string }> }
  | { type: 'p'; text: string };

const MARKER = /^<!--\s*(BEGIN|END) SCORER PROMPT\s*-->$/;
const COMMENT = /^<!--.*-->$/;
const HEADING = /^(#{1,6})\s+(.*)$/;
const ITEM = /^(\s*)(?:[-*]|(\d+)\.)\s+(.*)$/;
const TABLE_SEP = /^\|\s*:?-{3,}/;

const cells = (line: string) => line.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map((c) => c.trim());

export function parseBlocks(md: string): MdBlock[] {
  const lines = md.replace(/\r\n/g, '\n').split('\n');
  const blocks: MdBlock[] = [];
  let para: string[] = [];
  const flush = () => { if (para.length) { blocks.push({ type: 'p', text: para.join(' ') }); para = []; } };
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const t = line.trim();
    if (!t) { flush(); continue; }
    const mk = t.match(MARKER);
    if (mk) { flush(); blocks.push({ type: 'marker', which: mk[1].toLowerCase() as 'begin' | 'end' }); continue; }
    if (COMMENT.test(t)) { flush(); continue; }
    const h = t.match(HEADING);
    if (h && !line.startsWith(' ')) { flush(); blocks.push({ type: 'h', level: h[1].length, text: h[2] }); continue; }
    if (t.startsWith('|') && i + 1 < lines.length && TABLE_SEP.test(lines[i + 1].trim())) {
      flush();
      const head = cells(t);
      const rows: string[][] = [];
      i += 2;
      while (i < lines.length && lines[i].trim().startsWith('|')) { rows.push(cells(lines[i])); i++; }
      i--;
      blocks.push({ type: 'table', head, rows });
      continue;
    }
    const it = line.match(ITEM);
    if (it) {
      flush();
      const items: Array<{ depth: number; ordered: boolean; text: string }> = [];
      let j = i;
      while (j < lines.length) {
        const l = lines[j];
        const m = l.match(ITEM);
        if (m) { items.push({ depth: Math.floor(m[1].length / 2), ordered: Boolean(m[2]), text: m[3] }); j++; continue; }
        if (l.trim() && /^\s{2,}/.test(l) && items.length) { items[items.length - 1].text += ' ' + l.trim(); j++; continue; }
        break;
      }
      blocks.push({ type: 'list', items });
      i = j - 1;
      continue;
    }
    para.push(t);
  }
  flush();
  return blocks;
}

/** Inline runs: [{ t: 'text'|'b'|'i'|'code', s }]. */
export function parseInline(s: string): MdInline[] {
  const out: MdInline[] = [];
  const re = /(\*\*[^*]+\*\*|`[^`]+`|\*[^*\s][^*]*\*)/g;
  let last = 0;
  for (const m of s.matchAll(re)) {
    const idx = m.index ?? 0;
    if (idx > last) out.push({ t: 'text', s: s.slice(last, idx) });
    const tok = m[0];
    if (tok.startsWith('**')) out.push({ t: 'b', s: tok.slice(2, -2) });
    else if (tok.startsWith('`')) out.push({ t: 'code', s: tok.slice(1, -1) });
    else out.push({ t: 'i', s: tok.slice(1, -1) });
    last = idx + tok.length;
  }
  if (last < s.length) out.push({ t: 'text', s: s.slice(last) });
  return out;
}

/** The document's version line, "Scorecard version: `x`", or null. */
export function criteriaVersion(md: string): string | null {
  const m = md.match(/^Scorecard version: `([^`]+)`$/m);
  return m ? m[1] : null;
}
