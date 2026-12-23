// The map in 3D: a parallel projection of the same plan, from the flat view (t = 0) to tipped back (t = 1).
// Runs in the page and in Node. Everything that lies down shares a matrix with its height, so a pose is a few matrices and the walls.
// A stack is seen from the front at t = 0, the way Parts draws it flat, and comes apart as it tips.
export const board = (scene) => {
  const stack = !!scene.stack, TURN = (stack ? 40 : 17) * Math.PI / 180, TIP = (stack ? 30 : 38) * Math.PI / 180, dyn = [], lift = {};
  const at = (t) => { const a = TURN * t, e = stack ? TIP * t : Math.PI / 2 - TIP * t; return { t, C: Math.cos(a), S: Math.sin(a), s: Math.sin(e), c: t || stack ? Math.cos(e) : 0 }; };
  const n = (v) => +v.toFixed(2), spot = (p, x, y, z) => [x * p.C + y * p.S, (y * p.C - x * p.S) * p.s - z * p.c];
  // Where a thing starts, how tall it is and how far it slid out, in this pose. What is being read stands taller, or slides out of its stack
  const low = (o, p) => o.z + (o.apart ?? 0) * p.t, tall = (o, p) => (stack ? o.flat + (o.rise - o.flat) * p.t : o.rise * (1 + .8 * (lift[o.id] ?? 0))), out = (o, p) => (stack ? -46 * (lift[o.id] ?? 0) * p.t : 0);
  const flat = (p, z, x = 0) => `matrix(${[p.C, -p.S * p.s, p.S, p.C * p.s, x * p.C, -x * p.S * p.s - z * p.c].map((v) => +v.toFixed(5)).join(' ')})`;
  let pose = at(1);
  const el = (tag, look, f, inner = '') => { const i = dyn.push(f) - 1; return `<${tag} data-p="${i}" ${look} ${Object.entries(f(pose)).map(([k, v]) => `${k}="${v}"`).join(' ')}>${inner}</${tag}>`; };
  // A wall is the part of an outline that faces the reader, swept down. Left faces take the light, front faces the shade
  const wall = (o, side) => (p) => { const k = o.out.length, run = [], x0 = out(o, p);
    for (let i = 0; i < k; i++) { const a = o.out[i], b = o.out[(i + 1) % k], nx = a[1] - b[1], ny = b[0] - a[0]; if (ny * p.C - nx * p.S > 1e-6 && (nx < 0 && -nx > ny) === side) run.push([a, b]); }
    if (!run.length || !p.c) return { d: '' }; const chain = [run.find(([a]) => !run.some(([, b]) => b === a))?.[0] ?? run[0][0]];
    for (let q; (q = run.find(([a]) => a === chain.at(-1))) && chain.length <= k;) chain.push(q[1]);
    const z = low(o, p), line = (h) => chain.map(([x, y]) => spot(p, x + x0, y, h).map(n).join(' ')); return { d: `M${line(z + tall(o, p)).join('L')}L${line(z).reverse().join('L')}z` }; };
  const body = (o, cls) => `<g class="${cls}${o.cls ?? ''}" data-id="${o.id}">${el('path', `class="left ${o.tone}"`, wall(o, true))}${el('path', `class="front ${o.tone}"`, wall(o, false))}${el('g', '', (p) => ({ transform: flat(p, low(o, p) + tall(o, p), out(o, p)) }), o.face)}${o.tag ? tag(o) : ''}</g>`;
  // The name of a layer stands upright beside it, on a thin leader
  const tag = (o) => { const [x, y] = o.corner, end = (p) => { const q = spot(p, x + out(o, p), y, low(o, p) + tall(o, p) / 2); return [q, [scene.stack.x, q[1]]]; };
    return el('path', 'class="lead"', (p) => { const [a, b] = end(p); return { d: `M${n(a[0] + 8)} ${n(a[1])}H${n(b[0] - 10)}`, opacity: n(p.t) }; }) + el('g', '', (p) => ({ transform: `translate(${end(p)[1].map(n).join(' ')})`, opacity: n(p.t) }), o.tag); };
  const lying = (o) => el('g', '', (p) => ({ transform: flat(p, o.z) }), o.svg);
  const climb = (o) => el('path', `class="line climb" data-e="${o.i}"`, (p) => ({ d: `M${spot(p, o.x, o.y, o.a).map(n).join(' ')}L${spot(p, o.x, o.y, o.b).map(n).join(' ')}` }));
  const standing = (o) => `<g class="node" data-id="${o.id}">${el('g', '', (p) => ({ transform: `translate(${spot(p, o.x, o.y, o.z).map(n).join(' ')})` }), o.svg)}${lying({ z: o.z, svg: o.name })}</g>`;
  const floor = scene.floors.map((f) => (f.plate ? body(f.plate, 'plate') : '') + lying(f) + f.climbs.map(climb).join('')).join('');
  const things = scene.solids.slice().sort((a, b) => a.far - b.far).map((o) => (o.out ? body(o, 'node') : standing(o))).join('');
  // What a thing covers on the screen, for the camera
  const span = (o, p) => { const q = (o.out ?? [[o.x - 40, o.y], [o.x + 40, o.y + 24]]).flatMap(([x, y]) => [spot(p, x, y, low(o, p)), spot(p, x, y, low(o, p) + (o.out ? tall(o, p) : 54))]); if (o.tag) q.push([scene.stack.x, q[0][1]], [scene.stack.x + scene.stack.w, q[0][1]]); const x = q.map((v) => v[0]), y = q.map((v) => v[1]); return [Math.min(...x), Math.min(...y), Math.max(...x), Math.max(...y)]; };
  const things3 = [...scene.floors.flatMap((f) => (f.plate ? [f.plate] : [])), ...scene.solids], hull = (l) => l.reduce((a, b) => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])]);
  const foot = stack && scene.stack.foot ? el('g', '', (p) => { const b = hull(scene.solids.map((o) => span({ ...o, tag: '' }, p))); return { transform: `translate(${n(b[0])} ${n(b[3] + 30)})`, opacity: n(p.t) }; }, `<text class="s">${scene.stack.foot}</text>`) : '';
  return { svg: floor + things + foot, dyn, lift, at, spot, box: (p, ids) => { const l = things3.filter((o) => !ids || ids.includes(o.id)).map((o) => span(o, p)); if (!ids) for (const [x, y] of scene.reach) { const q = spot(p, x, y, 0); l.push([...q, ...q]); } const b = hull(l); return [b[0], b[1], b[2] - b[0], b[3] - b[1] + (foot && !ids ? 34 : 0)]; } };
};
