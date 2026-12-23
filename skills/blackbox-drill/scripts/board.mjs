// The map in 3D: a parallel projection of the same plan, from the flat view (t = 0) to tipped back (t = 1).
// Runs in the page and in Node. Everything that lies down shares a matrix with its height, so a pose is a few matrices and the walls.
// A stack is seen from the front at t = 0, the way Parts draws it flat, and comes apart as it tips.
export const board = (scene) => {
  const stack = !!scene.stack, TURN = (stack ? 40 : scene.turn ?? 8) * Math.PI / 180, TIP = (stack ? 30 : 36) * Math.PI / 180, dyn = [], lift = {}, memo = new Map();
  const at = (t) => { const a = TURN * t, e = stack ? TIP * t : Math.PI / 2 - TIP * t; return { t, X: stack ? 1 + (scene.stack.wide - 1) * (1 - t) : 1, C: Math.cos(a), S: Math.sin(a), s: Math.sin(e), c: t || stack ? Math.cos(e) : 0 }; };
  const n = (v) => +v.toFixed(2), spot = (p, x, y, z) => { x = (x + (stack ? scene.stack.at * (1 - p.t) / p.X : 0)) * p.X; return [x * p.C + y * p.S, (y * p.C - x * p.S) * p.s - z * p.c]; };
  // Outlines as points, against the clock from the top right
  const rounded = (x, y, w, h, r) => [[x + w - r, y + r, 0], [x + r, y + r, 1], [x + r, y + h - r, 2], [x + w - r, y + h - r, 3]].flatMap(([cx, cy, q]) => Array.from({ length: 7 }, (_, i) => { const a = (q + i / 6) * Math.PI / 2; return [n(cx + r * Math.cos(a)), n(cy - r * Math.sin(a))]; })).filter((p, i, o) => !i || p[0] !== o[i - 1][0] || p[1] !== o[i - 1][1]);
  const shape = (o) => { if (memo.has(o)) return memo.get(o); const [kind, x, y, w, h, r] = o.out; let q = rounded(x, y, w, h, r);
    if (kind === 'oval') q = Array.from({ length: 48 }, (_, i) => [n(x + w / 2 + w / 2 * Math.cos(i * Math.PI / 24)), n(y + h / 2 - h / 2 * Math.sin(i * Math.PI / 24))]);
    if (kind === 'page') q = [...q.slice(7), [x + w, y + 26], [x + w - 3, y + 19], [x + w - 19, y + 3], [x + w - 26, y]];
    if (kind === 'choice') { const c = [[x + w, y + h / 2], [x + w / 2, y], [x, y + h / 2], [x + w / 2, y + h]], mix = (p, q, k) => [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]; q = c.flatMap((p, i) => { const a = mix(p, c[(i + 3) % 4], .13), z = mix(p, c[(i + 1) % 4], .13); return [0, .33, .67, 1].map((t) => mix(mix(a, p, t), mix(p, z, t), t)); }); }
    memo.set(o, q); return q; };
  // Where a thing starts, how tall it is and how far it slid out, in this pose. What is being read stands taller, or slides out of its stack
  const low = (o, p) => o.z + (o.apart ?? 0) * p.t, tall = (o, p) => (stack ? o.flat + (o.rise - o.flat) * p.t : o.rise + 5 * (lift[o.id] ?? 0)), out = (o, p) => (stack ? -46 * (lift[o.id] ?? 0) * p.t : 0);
  const flat = (p, z, x = 0) => `matrix(${[p.C * p.X, -p.S * p.s * p.X, p.S, p.C * p.s, ...spot(p, x, 0, z)].map((v) => +v.toFixed(5)).join(' ')})`;
  let pose = at(1);
  const el = (tag, look, f, inner = '') => { const i = dyn.push(f) - 1; return `<${tag} data-p="${i}" ${look} ${Object.entries(f(pose)).map(([k, v]) => `${k}="${v}"`).join(' ')}>${inner}</${tag}>`; };
  // A wall is the part of an outline that faces the reader, swept down. Left faces take the light, front faces the shade
  const wall = (o, side, bands) => (p) => { const edge = shape(o), k = edge.length, run = [], x0 = out(o, p);
    for (let i = 0; i < k; i++) { const a = edge[i], b = edge[(i + 1) % k], nx = a[1] - b[1], ny = b[0] - a[0]; if (ny * p.C - nx * p.S > 1e-6 && (o.bands || (nx < 0 && -nx > ny) === side)) run.push([a, b]); }
    if (!run.length || !p.c || (o.bands && side)) return { d: '' }; const chain = [run.find(([a]) => !run.some(([, b]) => b === a))?.[0] ?? run[0][0]];
    for (let q; (q = run.find(([a]) => a === chain.at(-1))) && chain.length <= k;) chain.push(q[1]);
    const z = low(o, p), line = (h) => chain.map(([x, y]) => spot(p, x + x0, y, h).map(n).join(' ')); if (bands) return { d: 'M' + line(z + Math.max(0, tall(o, p) - bands)).join('L') }; return { d: `M${line(z + tall(o, p)).join('L')}L${line(z).reverse().join('L')}z` }; };
  // Words never lie down: they stand facing the reader, on the spot they belong to
  // At t = 0 they have the size they have on the flat map (k), so that one drawing can take the place of the other unseen
  const up = (q, z) => el('g', '', (p) => ({ transform: `translate(${spot(p, q.x + (q.dx ?? 0) * (1 - p.t), q.y + (q.dy ?? 0) * (1 - p.t), z(p)).map(n).join(' ')})${q.k && p.t < 1 ? ` scale(${n(q.k + (1 - q.k) * p.t)})` : ''}` }), q.svg);
  const names = (o) => (o.names ?? []).map((q) => up(q, (p) => low(o, p) + tall(o, p) * (q.high ?? 1))).join('');
  const body = (o, cls) => `<g class="${cls}${o.cls ?? ''}" data-id="${o.id}">${el('path', `class="left ${o.tone}"`, wall(o, true))}${el('path', `class="front ${o.tone}"`, wall(o, false))}${o.bands ? el('path', `class="band ${o.tone}"`, wall(o, false, o.bands)) : ''}${el('g', '', (p) => ({ transform: flat(p, low(o, p) + tall(o, p), out(o, p)) }), o.face)}${scene.over ? '' : names(o)}${o.tag ? tag(o) : ''}</g>`;
  // The name of a layer stands upright beside it, on a thin leader. It comes once the stack has drawn in to make room
  const late = (p) => n(Math.max(0, p.t * 2 - 1));
  const tag = (o) => { const [x, y] = o.corner, end = (p) => { const q = spot(p, x + out(o, p), y, low(o, p) + tall(o, p) / 2); return [q, [scene.stack.x, q[1]]]; };
    return el('path', 'class="lead"', (p) => { const [a, b] = end(p); return { d: `M${n(a[0] + 8)} ${n(a[1])}H${n(b[0] - 10)}`, opacity: late(p) }; }) + el('g', '', (p) => ({ transform: `translate(${end(p)[1].map(n).join(' ')})`, opacity: late(p) }), o.tag); };
  const lying = (o) => el('g', '', (p) => ({ transform: flat(p, o.z) }), o.svg);
  const climb = (o) => el('path', `class="${o.cls}"${o.i === undefined ? '' : ` data-e="${o.i}"`}`, (p) => ({ d: `M${spot(p, ...o.a).map(n).join(' ')}L${spot(p, ...o.b).map(n).join(' ')}` }));
  const standing = (o) => `<g class="node" data-id="${o.id}">${up(o, () => o.z)}</g>`;
  const floor = scene.floors.map((f) => (f.plate ? body(f.plate, 'plate') : '') + lying(f) + f.climbs.map(climb).join('') + f.signs.map((q) => up(q, () => f.z)).join('')).join('');
  const things = scene.solids.slice().sort((a, b) => a.far - b.far).map((o) => (o.out ? body(o, 'node') : standing(o))).join('') + (scene.over ? scene.solids.map((o) => `<g class="node" data-id="${o.id}">${names(o)}</g>`).join('') : ''); // over: nothing covers a name
  // What a thing covers on the screen, for the camera
  const span = (o, p) => { if (!o.out) { const [x, y] = spot(p, o.x, o.y, o.z); return [x - 40, y - 56, x + 40, y + 26]; } const q = shape(o).flatMap(([x, y]) => [spot(p, x, y, low(o, p)), spot(p, x, y, low(o, p) + tall(o, p))]); if (o.tag) q.push([scene.stack.x, q[0][1]], [scene.stack.x + scene.stack.w, q[0][1]]); const x = q.map((v) => v[0]), y = q.map((v) => v[1]); return [Math.min(...x), Math.min(...y), Math.max(...x), Math.max(...y)]; };
  const things3 = [...scene.floors.flatMap((f) => (f.plate ? [f.plate] : [])), ...scene.solids], hull = (l) => l.reduce((a, b) => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])]);
  const foot = stack && scene.stack.foot ? el('g', '', (p) => { const b = hull(scene.solids.map((o) => span({ ...o, tag: '' }, p))); return { transform: `translate(${n(b[0])} ${n(b[3] + 42)})`, opacity: n(p.t) }; }, scene.stack.foot.map((t, i) => `<text class="s foot" y="${i * 19}">${t}</text>`).join('')) : '';
  const heads = scene.floors.flatMap((f) => (f.heads ?? []).map((q) => `<g class="${q.id ? `node open" data-id="${q.id}` : 'group'}">${up(q, () => f.z)}</g>`)).join(''), words = scene.labels?.map((l) => `<g class="label" data-e="${l.i}">${up(l, () => l.z)}</g>`).join('') ?? '';
  return { svg: floor + things + heads + words + foot, dyn, lift, at, spot, box: (p, ids) => { const l = things3.filter((o) => !ids || ids.includes(o.id)).map((o) => span(o, p)); if (!ids) for (const [x, y, z, w = 0, h = 0] of [...scene.reach, ...Object.values(scene.ways).flat(), ...scene.labels.map((q) => [q.x, q.y, q.z, q.w, q.h])]) { const q = spot(p, x, y, z ?? 0); l.push([q[0] - w / 2, q[1] - h / 2, q[0] + w / 2, q[1] + h / 2]); } const b = hull(l); return [b[0], b[1], b[2] - b[0], b[3] - b[1] + (foot && !ids ? 27 + scene.stack.foot.length * 19 : 0)]; } };
};
