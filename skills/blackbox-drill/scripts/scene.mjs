// What a page needs to draw and move one map: the 3D scene, the way each value goes, who stands at its ends, what lights up with each part. And the code that runs it.
import fs from 'node:fs'; import path from 'node:path'; import { solid } from './solid.mjs';
export function sceneOf(m, M, slim, look) {
  const E = m.edges ?? [], form = m.form ?? 'flow', tie = (id) => { const on = M.lit([id]), t = E.flatMap((e, i) => (e.from === id || e.to === id || e.keeps?.id === id ? [i] : [])); return { nodes: [...new Set([...on.nodes, ...t.flatMap((i) => [E[i].from, E[i].to, ...(E[i].keeps ? [E[i].keeps.id] : [])])])], edges: t }; };
  return { ...solid(M.raw, look), form, w: M.w, h: M.h, ends: E.map((e) => [e.from, e.to, ...(e.keeps ? [e.keeps.id] : [])]), refused: E.flatMap((e, i) => (e.refused ? [i] : [])), order: E.map((e, i) => (form === 'turns' ? i : e.step ? +e.step || 50 + i : 99 + i)), near: Object.fromEntries([...M.raw.nodes, ...(form === 'parts' ? M.raw.groups ?? [] : [])].map((n) => [n.id, tie(n.id)])), ...(slim ? { slim: solid(slim.raw, { room: [337, 560], px: 12.2, slim: true }) } : {}) };
}
const tight = (f) => fs.readFileSync(path.join(import.meta.dirname, f), 'utf8').replace(/^\s*\/\/.*\n/gm, '').replace(/^\s+/gm, '').trimEnd();
export const code = () => `const pocket=${tight('pocket.js')},board=${tight('board.mjs').replace('export const board = ', '').replace(/;$/, '')},stage=${tight('stage.js')};`;
export const drillCode = () => tight('drill-page.js');
export const data = (v) => JSON.stringify(v).replace(/</g, '\\u003c');
