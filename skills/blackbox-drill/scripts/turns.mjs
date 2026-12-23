// Turns: who says what to whom. One column per party, messages from top to bottom in time, and what a party keeps on its own column.
import { esc, width, size, node, nodeCell, cell, label, labelWidth, frames, groupCells, drawing, around, css as shared, TURN } from './map.mjs';
const r = Math.round, tip = (x, y, d) => `<path class="tip" d="M${x} ${y}L${x - d * 10} ${y - 4.5}L${x - d * 10} ${y + 4.5}z"/>`;
export function turns(m) {
  const P = m.nodes.map((n) => ({ ...n, ...size(n) })), M = m.edges, col = (id) => P.findIndex((p) => p.id === id), last = P.length - 1;
  const chip = M.map((e, i) => labelWidth(i + 1, e.label)), keep = M.map((e) => e.keeps && { kind: 'page', tone: 'data', ...e.keeps, ...size({ kind: 'page', ...e.keeps }) });
  // Columns: as close together as the words between them allow
  const half = P.map((p, c) => Math.max(p.width / 2, ...M.map((e, i) => (keep[i] && col(e.to) === c ? keep[i].width / 2 : 0)))), group = (c) => (m.groups ?? []).find((g) => g.id === P[c]?.in);
  const reach = P.map((p, c) => (group(c) && group(c) !== group(c + 1) ? Math.max(half[c], ...M.map((e, i) => (e.from === p.id && e.to === p.id ? 46 + chip[i] : 0))) : half[c]));
  // A border between two columns takes room from the words, so they stand beside it and not across it
  const brink = (a, b) => { const p = group(a), q = group(b); return b - a !== 1 || p === q || (p && q) ? [0, 0] : p ? [reach[a] + 18, 0] : [0, half[b] + 18]; };
  const x = [half[0]]; for (let c = 1; c <= last; c++) { x[c] = x[c - 1] + reach[c - 1] + half[c] + (group(c) === group(c - 1) ? 32 : 68); M.forEach((e, i) => { const [a, b] = [col(e.from), col(e.to)].sort((p, q) => p - q); if (a === b ? a === c - 1 : b === c) x[c] = Math.max(x[c], x[a] + chip[i] + (a === b ? 56 + brink(c - 1, c)[1] : brink(a, b).some(Boolean) ? 32 + brink(a, b)[0] + brink(a, b)[1] : 44)); }); }
  // Rows: every message under the one before it, and under whatever already stands on the columns it crosses
  const top = m.groups?.length ? 56 : 0, headH = Math.max(...P.map((p) => p.height)), at = {}, free = P.map(() => top + headH + 14), rows = [], rules = []; let y = 0;
  P.forEach((p, c) => { at[p.id] = { x: x[c] - p.width / 2, y: top + headH - p.height, w: p.width, h: p.height }; });
  M.forEach((e, i) => { const a = col(e.from), b = col(e.to), self = a === b, lo = Math.min(a, b), hi = self ? Math.min(a + 1, last) : Math.max(a, b);
    if (e.when) { const u = Math.max(y, ...free) + (i ? 20 : 8); rules.push({ y: u, words: e.when }); free.fill(u + 16); y = 0; }
    const u = Math.max(y + 12, ...free.slice(lo, hi + 1)); y = u + (self ? 10 : 25); rows.push({ a, b, self, y });
    for (let c = lo; c <= hi; c++) free[c] = y + (self ? 36 : 12);
    if (keep[i]) { const k = keep[i], ky = y + (self ? 38 : 13); at[k.id] = { x: x[b] - k.width / 2, y: ky, w: k.width, h: k.height }; free[b] = ky + k.height + 8; } });
  const bottom = Math.max(...free) + 14, right = Math.max(x[last] + half[last], ...rows.map((q, i) => (q.self ? x[q.a] + 46 + chip[i] : 0)));
  // Borders around parties that stand side by side
  (m.groups ?? []).forEach((g) => { const c = P.flatMap((p, i) => (p.in === g.id ? [i] : [])), a = c[0], b = c.at(-1); at[g.id] = { x: x[a] - half[a] - 18, y: 0, w: (b === last ? right : x[b] + reach[b]) - x[a] + half[a] + 36, h: bottom + 6 }; });
  const left = Math.min(0, ...(m.groups ?? []).map((g) => at[g.id].x)), end = Math.max(right, ...(m.groups ?? []).map((g) => at[g.id].x + at[g.id].w)); for (const b of Object.values(at)) b.x -= left; x.forEach((_, c) => { x[c] = r(x[c] - left); });
  const w = end - left, span = rows.map((q, i) => (q.self ? { x: x[q.a], y: q.y - 6, w: 46 + chip[i], h: 36 } : { x: Math.min(x[q.a], x[q.b]), y: q.y - 25, w: Math.abs(x[q.a] - x[q.b]), h: 30 }));
  const { under, titles } = frames(m.groups, at), ends = (e) => (e.dash ? ' dash' : '');
  // A lifeline makes way for the words of a new moment and for what a party keeps
  const life = P.map((p, c) => { const cuts = rules.filter((u) => x[c] > 6 && x[c] < 26 + width(u.words, 15, 1.05)).map((u) => [u.y - 13, u.y + 11]).concat(keep.flatMap((k, i) => (k && col(M[i].to) === c ? [[at[k.id].y, at[k.id].y + k.height]] : []))).sort((a, b) => a[0] - b[0]).flat(), v = [top + headH + 4, ...cuts, bottom]; return Array.from({ length: v.length / 2 }, (_, i) => [v[2 * i], v[2 * i + 1]]).filter(([a, b]) => b > a); });
  const lives = P.map((p, c) => `<g class="group"><path class="life" d="${life[c].map(([a, b]) => `M${x[c]} ${a}V${b}`).join('')}"/></g>`).join('');
  const lines = rows.map((q, i) => { const s = x[q.a], t = x[q.b], d = t > s ? 1 : -1; return `<g class="edge${ends(M[i])}" data-e="${i}">${q.self ? `<path class="line" d="M${s} ${q.y}h18q${TURN} 0 ${TURN} ${TURN}q0 ${TURN} ${-TURN} ${TURN}h-11"/>${tip(s, q.y + 24, -1)}` : `<path class="line" d="M${s} ${q.y}H${t - d * 7}"/>${tip(t, q.y, d)}`}</g>`; }).join('');
  const middle = (q) => { const a = Math.min(q.a, q.b), b = Math.max(q.a, q.b), [l, g] = brink(a, b); return (x[a] + l + x[b] - g) / 2; };
  const labels = rows.map((q, i) => (q.self ? label(i, x[q.a] + 40, q.y + 1, chip[i], i + 1, M[i].label) : label(i, middle(q) - chip[i] / 2, q.y - 25, chip[i], i + 1, M[i].label))).join('');
  const whens = rules.map((u) => `<g class="group"><path class="rule" d="M${28 + width(u.words, 15, 1.05)} ${u.y}H${w - 16}"/><text class="gt" x="16" y="${u.y + 5}">${esc(u.words)}</text></g>`).join('');
  const kept = keep.flatMap((k) => (k ? [node(k, at[k.id])] : [])).join('');
  // The party names stay in sight: the camera slides this row down to the top of what it shows
  const heads = `<g class="heads" data-y="${top}"><defs><linearGradient id="fade" x2="0" y2="1"><stop offset=".94" stop-color="#F3F5F7"/><stop offset="1" stop-color="#F3F5F7" stop-opacity="0"/></linearGradient></defs><rect class="strip" x="-2000" y="${top - 400}" width="${r(w) + 4000}" height="${headH + 436}"/>${P.map((p) => node(p, at[p.id])).join('')}</g>`;
  const css = shared + `.life{fill:none;stroke:#C3C9D0;stroke-width:1.25;stroke-dasharray:4 5}.rule{fill:none;stroke:#C9CED4;stroke-width:1.25}.strip{fill:url(#fade);opacity:var(--behind,0)}.label rect{pointer-events:all}`;
  // What a focus lights up: numbers are messages, names are parties or things kept. A message brings along what it leaves behind. Without a number, everything the named ones say to each other
  const holder = (id) => { const i = keep.findIndex((k) => k?.id === id); return i < 0 ? null : M[i].to; };
  const lit = (f) => { const said = f.filter((v) => typeof v === 'number').map((v) => v - 1), named = f.filter((v) => typeof v === 'string'), exact = said.length || named.some(holder);
    const edges = exact ? said : M.flatMap((e, i) => (named.includes(e.from) && named.includes(e.to) ? [i] : []));
    return { nodes: [...new Set([...named, ...named.map(holder).filter(Boolean), ...edges.flatMap((i) => [M[i].from, M[i].to, ...(keep[i] ? [keep[i].id] : [])])])], edges }; };
  // Close to the top of the map, show the top itself and not a sliver of it
  const view = (f) => { const { nodes, edges } = lit(f), heads = nodes.filter((id) => col(id) >= 0).map((id) => at[id]), body = [...edges.map((i) => span[i]), ...nodes.filter(holder).map((id) => at[id])]; if (!body.length) return around(heads);
    const up = Math.min(...body.map((b) => b.y)) - headH - 34, y0 = up < top + 90 ? 0 : up, y1 = Math.max(...body.map((b) => b.y + b.h)); return around([...heads.map((b) => ({ ...b, y: y0, h: y1 - y0 })), ...body]); };
  const line = (id, value, style, a, b, shift = 0) => `<mxCell id="${id}" value="${esc(value)}" style="html=1;rounded=1;arcSize=${TURN * 2};${style}" edge="1" parent="1"><mxGeometry x="${shift}" relative="1" as="geometry"><mxPoint x="${a[0]}" y="${a[1]}" as="sourcePoint"/><mxPoint x="${b[0]}" y="${b[1]}" as="targetPoint"/>${a[2] ?? ''}</mxGeometry></mxCell>`;
  const drawio = drawing(groupCells(m.groups, at) + P.map((p, c) => line('l' + c, '', 'endArrow=none;dashed=1;strokeColor=#C3C9D0;', [x[c], top + headH + 4], [x[c], bottom])).join('') + rules.map((u, i) => line('w' + i, '', 'endArrow=none;strokeColor=#C9CED4;', [28 + width(u.words, 15, 1.05), u.y], [w - 16, u.y]) + cell('t' + i, u.words, 'text;align=left;verticalAlign=middle;fontStyle=1;fontSize=14;fontColor=#4A5058;', { x: 12, y: u.y - 12, w: 20 + width(u.words, 15, 1.05), h: 24 })).join('')
    + rows.map((q, i) => { const words = `${i + 1}. ${M[i].label ?? ''}`.trim(), look = `strokeColor=#33383F;endArrow=block;endFill=1;${M[i].dash ? 'dashed=1;' : ''}`; return q.self ? line('e' + i, words, look + 'align=left;verticalAlign=middle;spacingLeft=36;', [x[q.a], q.y, `<Array as="points"><mxPoint x="${x[q.a] + 30}" y="${q.y}"/><mxPoint x="${x[q.a] + 30}" y="${q.y + 24}"/></Array>`], [x[q.a], q.y + 24]) : line('e' + i, words, look + 'verticalAlign=bottom;', [x[q.a], q.y], [x[q.b], q.y], (2 * middle(q) - x[q.a] - x[q.b]) / (x[q.b] - x[q.a])); }).join('')
    + P.map((p, c) => nodeCell('n' + c, p, at[p.id])).join('') + keep.flatMap((k, i) => (k ? [nodeCell('k' + i, k, at[k.id])] : [])).join(''));
  return { w: Math.ceil(w), h: Math.ceil(m.groups?.length ? bottom + 6 : bottom), css, drawio, view, lit, raw: { at, w, h: bottom, alt: m.alt, groups: m.groups, nodes: [...P, ...keep.filter(Boolean)], notes: rules.map((u) => ({ x: 16, y: u.y, words: u.words })),
    lines: [...P.flatMap((p, c) => life[c].map(([a, b]) => ({ rule: 'life', points: [{ x: x[c], y: a }, { x: x[c], y: b }] }))), ...rules.map((u) => ({ rule: 'rule', points: [{ x: 28 + width(u.words, 19, 1.05), y: u.y }, { x: w - 16, y: u.y }] })), ...rows.map((q, i) => ({ i, dash: M[i].dash, points: q.self ? [[0, 0], [30, 0], [30, 24], [0, 24]].map(([a, b]) => ({ x: x[q.a] + a, y: q.y + b })) : [{ x: x[q.a], y: q.y }, { x: x[q.b], y: q.y }] }))],
    labels: rows.map((q, i) => ({ i, x: q.self ? x[q.a] + 40 : middle(q) - chip[i] / 2, y: q.self ? q.y + 1 : q.y - 25, w: chip[i], step: i + 1, words: M[i].label, ...(q.self ? {} : { on: q.y, shift: keep[i] ? (brink(Math.min(q.a, q.b), Math.max(q.a, q.b)).some(Boolean) ? 6 : 26) * Math.sign(q.a - q.b) : 0 }) })) }, body: `${under}${lives}${whens}${lines}${labels}${kept}${titles}${heads}` };
}
