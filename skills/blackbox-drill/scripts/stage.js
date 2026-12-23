// The page's stage: camera, travelling values, Play, and the turn between Flat and 3D. One frame loop, asleep when nothing moves.
// `root` holds one map and its story. `front`, on the front page: { tools: where the buttons go }. It draws its own arrival and has its own keys
// `on`, handed back, is what the drill below the map needs: it is told of each turn and each new place, and may take a press on a box
((scene, board, root = document, front) => {
  const on = { turn() {}, show() {}, press: () => false, can: () => false }, all = (q, r = root) => [...r.querySelectorAll(q)], view = root.querySelector('.view'), canvas = view.parentNode, NS = 'http://www.w3.org/2000/svg';
  const still = matchMedia('(prefers-reduced-motion:reduce)'), phone = matchMedia('(max-width:820px)'), { w: MW, h: MH, ways, ends, near, tags } = scene;
  const S = all('.story section').map((el) => ({ el, crop: el.querySelector('.crop'), focus: JSON.parse(el.dataset.focus) || [], on: JSON.parse(el.dataset.on), box: el.dataset.view.split(' ').map(Number) }));
  for (const s of S) { s.snug = s.crop.getAttribute('viewBox').split(' ').map(Number); s.pocket = pocket(s.crop.parentNode, s.crop, still); }
  const ease = (u) => (u < .5 ? 4 * u * u * u : 1 - (2 - 2 * u) ** 3 / 2), spring = (x) => ({ x, v: 0, to: x });
  // A critically damped spring: it can be sent elsewhere at any moment and keeps its speed
  const move = (s, dt, w) => { const d = s.x - s.to; if (still.matches || (Math.abs(d) < s.e && Math.abs(s.v) < s.e * 20)) { const was = d; s.x = s.to; s.v = 0; return was !== 0; } const e = Math.exp(-w * dt), q = (s.v + w * d) * dt; s.x = s.to + (d + q) * e; s.v = (s.v - w * q) * e; return true; };
  const tilt = Object.assign(spring(0), { e: .0005 }), cam = { x: spring(MW / 2), y: spring(MH / 2), k: spring(1) }; cam.x.e = cam.y.e = .05; cam.k.e = .0004;

  // A stage is one drawing of the map: the large one, or a still on the phone. Its 3D twin is made the first time it is wanted
  const stages = new Map(), stage = (svg, sec) => { if (!stages.has(svg)) stages.set(svg, { svg, sec, own: (sec && scene.slim) || scene, flat: svg.firstElementChild, on: sec ? sec.on : null, lifts: {}, marks: all('.node,[data-e]', svg) }); return stages.get(svg); };
  let sizer; const plan = () => (sizer ??= board(scene.slim ?? scene)), part = (s, on, t) => { const b = plan(); for (const o of (scene.slim ?? scene).solids) b.lift[o.id] = on?.nodes.includes(o.id) ? 1 : 0; return aim3({ sec: s, own: scene.slim ?? scene, b }, on, b.at(t)); }; // measures without drawing
  const build = (st) => { const g = document.createElementNS(NS, 'g'); st.b = board(st.own); g.innerHTML = st.b.svg; g.classList.add('solid'); st.svg.append(g); st.solid = g; st.els = []; all('[data-p]', g).forEach((n) => { st.els[n.dataset.p] = n; }); st.marks = all('.node,[data-e]', st.svg); mark(st, st.on); };
  const mark = (st, on) => { st.on = on; st.svg.classList.toggle('dim', !!on); st.svg.classList.toggle('far', !on);
    for (const n of st.marks) n.classList.toggle('on', !!on && (n.dataset.e ? on.edges.includes(+n.dataset.e) : on.nodes.includes(n.dataset.id)));
    if (st.b) for (const o of st.own.solids) { const l = st.lifts[o.id] ??= Object.assign(spring(0), { e: .004 }); l.to = on && on.nodes.includes(o.id) ? 1 : 0; } };
  const pose = (st) => { const t = tilt.x; if (t > 0 && !st.b) build(st); if (!st.b) return; for (const id in st.lifts) st.b.lift[id] = st.lifts[id].x; const p = st.b.at(t);
    if (t > 0) st.b.dyn.forEach((f, i) => { const a = f(p), n = st.els[i], old = n.was ??= {}; for (const k in a) if (old[k] !== a[k]) n.setAttribute(k, old[k] = a[k]); });
    st.solid.style.display = t ? '' : 'none'; st.flat.style.display = t ? 'none' : ''; // never both: from above they are the same drawing
    if (st.sec) { const f = st.sec.snug, b = aim3(st, st.sec.on, p), q = shaped(st.sec, tilt.to), at = f.map((v, i) => v + (b[i] - v) * t), w = Math.max(at[2], at[3] / q); st.svg.setAttribute('viewBox', [at[0] + at[2] / 2 - w / 2, at[1] + at[3] / 2 - w * q / 2, w, w * q].map((v) => +v.toFixed(1)).join(' ')); } };
  // How high a still is for its width. It changes once, with the switch, never while it moves
  const shaped = (sec, to) => { const b = to ? part(sec, sec.on, 1) : sec.snug; sec.wide = b[2]; return sec.shape = b[3] / b[2]; };
  const reshape = () => { if (phone.matches) for (const s of S) { const q = shaped(s, tilt.to), f = s.snug, w = Math.max(f[2], f[3] / q); s.pocket.fit(s.wide, tilt.to ? (scene.slim ?? scene).type : 14); if (!stages.get(s.crop)?.b) s.crop.setAttribute('viewBox', `${f[0] + f[2] / 2 - w / 2} ${f[1] + f[3] / 2 - w * q / 2} ${w} ${w * q}`); } };
  // What the 3D camera should hold: the lit things and the lines between them
  const aim3 = (st, on, p) => { if (!on || (scene.stack && !st.sec)) { const b = st.b.box(p), air = st.sec && scene.stack ? 6 : scene.stack ? 26 : 14; return [b[0] - air, b[1] - air, b[2] + 2 * air, b[3] + 2 * air]; } let [x, y, w, h] = st.b.box(p, on.nodes), X = x + w, Y = y + h; for (const i of on.edges) for (const q of ways[i]) { const [a, b] = st.b.spot(p, ...q); x = Math.min(x, a); X = Math.max(X, a); y = Math.min(y, b); Y = Math.max(Y, b); } if (st.sec) for (const l of st.own.labels) if (on.edges.includes(l.i)) { const [a, b] = st.b.spot(p, l.x + l.dx * (1 - p.t), l.y + l.dy * (1 - p.t), l.z); x = Math.min(x, a - l.w / 2); X = Math.max(X, a + l.w / 2); y = Math.min(y, b - l.h / 2); }
    const air = !st.sec ? 34 : scene.stack ? 22 : 14; return [x - air, y - air, X - x + 2 * air, Y - y + 2 * air]; };

  // Camera. Sizes are read once, on arrival and on resize, never inside a frame
  let cw = 1, ch = 1, tops = [], now = null, heads = null, base = 1;
  let aside = 0; const size = () => { const r = canvas.getBoundingClientRect(); aside = front ? 0 : tools.offsetWidth; cw = r.width || 1; ch = r.height || 1; base = Math.min(cw / MW, ch / MH); tops = S.map((s) => s.el.getBoundingClientRect().top + scrollY); };
  const frame = () => { const st = stage(view), on = playing ? null : now.on, solid = tilt.x || tilt.to; if (solid && !st.b) build(st);
    const b = solid ? aim3(st, on, st.b.at(tilt.x)) : playing ? S[0].box : now.box, room = !front && ((cw - b[2] * Math.min(cw / b[2], ch / b[3], 1.35)) / 2 < 150 || on) ? 150 : 0, w = cw - room, wide = Math.min(w / b[2], ch / b[3], 1.35), h = (w - b[2] * Math.min(wide, ch / b[3])) / 2 + room > aside + 30 || front ? ch : ch - 64, k = Math.min(w / b[2], h / b[3], 1.35); // the depth gauge stands at the right
    let y = b[1] + b[3] / 2 - h / k / 2; if (heads && !solid && y > -22 && y < +heads.dataset.y + 50 && b[1] + b[3] < h / k - 22) y = -22; return [b[0] + b[2] / 2 + room / k / 2, y + ch / k / 2, k]; };
  const lens = [cam.x, cam.y, cam.k], target = (jump) => { if (phone.matches) return; frame().forEach((v, i) => { lens[i].to = v; if (jump) { lens[i].x = v; lens[i].v = 0; } }); if (jump) shoot(); wake(); };
  // While the board tips, the camera goes with it, and only what was left of its own way is still on the spring
  const follow = () => frame().forEach((v, i) => { lens[i].x += v - lens[i].to; lens[i].to = v; });
  const shoot = () => { const k = cam.k.x, z = k / base, x = cw / 2 - (cam.x.x * base + (cw - MW * base) / 2) * z, y = ch / 2 - (cam.y.x * base + (ch - MH * base) / 2) * z; view.style.transform = `translate(${x.toFixed(2)}px,${y.toFixed(2)}px) scale(${z.toFixed(5)})`;
    if (heads) { const d = Math.max(0, cam.y.x - ch / k / 2 + 22 - heads.dataset.y); if (d !== heads.d) { heads.d = d; heads.setAttribute('transform', `translate(0 ${d.toFixed(2)})`); heads.style.setProperty('--behind', Math.min(1, d / 40)); } } };

  // The value itself goes from sender to receiver, and the receiver gives a little under it
  let trip = null, timer = 0;
  const halt = () => { clearTimeout(timer); if (trip) { trip.g.remove(); trip.rest.forEach((n) => { n.style.opacity = n.style.transition = ''; }); trip = null; } };
  const send = (st, i, then) => { const way = ways[i], part = tilt.to ? st.solid : st.flat, rest = all(`.label[data-e="${i}"]`, part), len = [0]; if (!way || !rest.length) return then(); for (let j = 1; j < way.length; j++) len.push(len[j - 1] + Math.hypot(way[j][0] - way[j - 1][0], way[j][1] - way[j - 1][1]));
    const g = document.createElementNS(NS, 'g'), c = rest[0].cloneNode(true); if (tilt.to) c.firstElementChild.removeAttribute('transform'); else c.setAttribute('transform', `translate(${-tags[i][0]} ${-tags[i][1]})`); c.classList.add('on', 'trip'); g.append(c); part.append(g); rest.forEach((n) => { n.style.transition = 'opacity 100ms'; n.style.opacity = 0; }); // one label only: it leaves its place, then sets off
    const ms = Math.min(900, Math.max(480, len.at(-1) * 1.6)); trip = { st, i, g, rest, way, len, u: -120 / ms, ms, then }; ride(); wake(); };
  const ride = () => { const { st, way, len, g } = trip, u = Math.max(0, trip.u), far = ease(u) * len.at(-1); let j = 1; while (j < len.length - 1 && len[j] < far) j++; const q = (far - len[j - 1]) / (len[j] - len[j - 1] || 1), at = way[j].map((v, a) => way[j - 1][a] + (v - way[j - 1][a]) * q);
    if (st.b && tilt.x) { at.splice(0, 3, ...st.b.spot(st.b.at(tilt.x), ...at)); } g.setAttribute('transform', `translate(${at[0]} ${at[1]})`); if (phone.matches) st.sec.pocket.keep(at[0], at[1]); g.style.opacity = Math.min(1, u * 8, (1 - u) * 10); };
  const press = (st, id) => all('.node', st.svg).filter((n) => n.dataset.id === id).forEach((n) => { n.classList.remove('press'); n.getBoundingClientRect(); n.classList.add('press'); n.onanimationend = () => n.classList.remove('press'); });
  const run = (st, list, done) => { const [i, ...more] = list; if (i === undefined) return done?.(); send(st, i, () => { halt(); if (!still.matches && !scene.refused.includes(i)) press(st, ends[i][2] || ends[i][1]); timer = setTimeout(() => run(st, more, done), 260); }); };
  const steps = (on) => (on ? on.edges.filter((i) => tags[i]).sort((a, b) => scene.order[a] - scene.order[b]) : []);

  // Numbers grow to their true value once, while Parts opens
  let counts = null; const count = (on) => { if (on) counts = { u: 0, list: all('.v', here().svg).map((n) => ({ n, full: n.textContent, to: +n.textContent.replace(/[^\d.]/g, '') })) }; else if (counts) { counts.list.forEach((c) => { c.n.textContent = c.full; }); counts = null; } };

  // The loop
  let raf = 0, last = 0, awake = true; const wake = () => { if (!raf && awake && !document.hidden) { last = 0; raf = requestAnimationFrame(tick); } };
  const tick = (t) => { const dt = last ? Math.min(.05, (t - last) / 1000) : 1 / 60; last = t; let busy = false; const st = here();
    const tips = move(tilt, dt, 9); let turned = tips; for (const id in st.lifts) turned = move(st.lifts[id], dt, 14) || turned; if (turned) { pose(st); busy = true; if (tips && phone.matches) for (const s of S) if (s.seen && s !== now) pose(stage(s.crop, s)); } if (tips && !phone.matches) { if (tilt.x || tilt.to) follow(); else target(); }
    if (!phone.matches) { const a = lens.map((s) => move(s, dt, 11)); if (tips || a.some(Boolean)) { shoot(); busy = true; } }
    if (trip) { trip.u = still.matches ? 1 : Math.min(1, trip.u + dt * 1000 / trip.ms); ride(); busy = true; if (trip.u === 1) trip.then(); }
    if (counts) { counts.u = Math.min(1, counts.u + dt / .9); const e = 1 - (1 - counts.u) ** 3; for (const c of counts.list) c.n.textContent = c.full.replace(/[\d,.]*\d/, Math.round(c.to * e).toLocaleString('en-US')); busy = true; if (counts.u === 1) count(false); }
    raf = busy ? requestAnimationFrame(tick) : 0; };

  // Where the reader is
  const here = () => (phone.matches && now ? stage(now.crop, now) : stage(view));
  const show = (s, jump) => { if (s === now && !jump) return; if (now && !jump) finish(); now = s; if (playing) stop(); halt(); const st = here(); if (!phone.matches) mark(st, s.on); if (tilt.x || tilt.to) pose(st); target(jump); if (s.on && !still.matches) timer = setTimeout(() => run(st, steps(s.on), () => phone.matches && s.pocket.to(part(s, s.on, tilt.to), true)), 420); on.show(s.focus); wake(); };
  const pick = (jump) => { const y = scrollY + innerHeight * (phone.matches ? .62 : .5); let i = 0; tops.forEach((t, j) => { if (t <= y) i = j; }); if (playing && phone.matches && S[0].crop.getBoundingClientRect().bottom > 120) i = 0; /* Play goes on while its picture is in sight */ show(S[i], jump); };
  const go = (s) => s.el.scrollIntoView({ behavior: still.matches ? 'auto' : 'smooth' });

  // Point at a part: it lights up with its lines and its name in the text. Point at its name: the same
  const hint = (id, on) => { if (playing || trip || phone.matches) return; mark(stage(view), on || now.on); all('a.name').forEach((a) => a.classList.toggle('lit', !!id && S.find((s) => '#' + s.el.id === a.hash)?.focus[0] === id)); wake(); };
  view.addEventListener('pointerover', (e) => { const n = e.target.closest('.node'); hint(n?.dataset.id, n && near[n.dataset.id]); }); view.addEventListener('pointerleave', () => hint());
  const owner = (n) => { const me = n.dataset.e ? +n.dataset.e + 1 : n.dataset.id; return S.find((s) => s.focus[0] === me); };
  view.addEventListener('click', (e) => { const n = e.target.closest('.node,[data-e]'), s = n && owner(n); if (!n || (n.dataset.id && on.press(n.dataset.id, s && s !== now))) return; if (s) go(s); });
  const doors = () => { view.setAttribute('role', 'group'); all('.node,[data-e]', view).forEach((n) => { if (owner(n) || on.can(n.dataset.id)) n.classList.add('go'); }); all('.node.go', view.firstElementChild).forEach((n) => { n.setAttribute('tabindex', 0); n.setAttribute('role', 'link'); n.setAttribute('aria-label', n.querySelector('.t').textContent); n.onfocus = () => hint(n.dataset.id, near[n.dataset.id]); n.onblur = () => hint(); n.onkeydown = (e) => { if (e.key === 'Enter' && !on.press(n.dataset.id, owner(n) && owner(n) !== now)) go(owner(n)); }; }); };
  all('a.name').forEach((a) => { const s = S.find((s) => '#' + s.el.id === a.hash); if (!s) return; a.onpointerenter = a.onfocus = () => hint(s.focus[0], s.on); a.onpointerleave = a.onblur = () => hint(); });

  // Tools: Flat or 3D, and for Turns a way to play it through
  const make = (tag, look, html = '') => { const n = document.createElement(tag); Object.entries(look).forEach(([k, v]) => n.setAttribute(k, v)); n.innerHTML = html; return n; };
  const tools = make('div', { class: 'tools' }), seg = make('div', { class: 'seg', role: 'group', 'aria-label': 'How the map is drawn' }), A = make('button', { type: 'button' }, 'Flat'), B = make('button', { type: 'button', title: 'Key 3' }, '3D'); seg.append(A, B); tools.append(seg);
  const turn = (to, jump) => { finish(); tilt.to = to; if (jump) tilt.x = to; A.setAttribute('aria-pressed', !to); B.setAttribute('aria-pressed', !!to); if (to && !here().b) build(here()); reshape(); size(); mark(here(), here().on); halt(); if (playing) stop(); if (phone.matches) rest(); target(jump); if (jump) pose(here()); if (!to) doors(); wake(); if (to) setTimeout(doors, 0); on.turn(to); };
  A.onclick = () => turn(0); B.onclick = () => turn(1); if (!front) addEventListener('keydown', (e) => { if (e.key === '3' && !e.metaKey && !e.ctrlKey && !e.altKey && !/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) turn(tilt.to ? 0 : 1); });
  let playing = false, step = -1, going = false; const icon = (d) => `<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="${d}"/></svg>`, PLAY = icon('M5 3.2v9.6a.6.6 0 0 0 .9.5l7.6-4.8a.6.6 0 0 0 0-1L5.900 2.700a.6.6 0 0 0-.9.5z'), PAUSE = icon('M4 3h2.800v10H4zM9.200 3H12v10H9.200z');
  // The stops of Play: every message, every numbered line, or every part
  const walk = scene.form === 'parts' ? (scene.slim ?? scene).solids.map((o) => ({ on: { nodes: [o.id], edges: [] } })) : ends.map((e, i) => i).filter((i) => scene.order[i] < 99).sort((a, b) => scene.order[a] - scene.order[b]).map((i) => ({ i, on: { nodes: ends[i], edges: [i] } }));
  const lead = () => (phone.matches ? stage(S[0].crop, S[0]) : stage(view)), rest = (soft) => { if (walk[0]) S[0].pocket.to(part(S[0], walk[0].on, tilt.to), soft); };
  const N = walk.length, stop = () => { const was = playing; playing = going = false; step = -1; halt(); label(); mark(here(), now.on); if (phone.matches) mark(lead(), null); lead().svg.classList.remove('tour'); if (was && phone.matches) rest(true); };
  let play, count2; const label = () => { if (!play) return; play.innerHTML = going ? PAUSE + 'Pause' : PLAY + 'Play'; count2.textContent = `${step < 0 ? 1 : step + 1} / ${N}`; count2.hidden = step < 0; };
  const act = (i, auto) => { finish(); halt(); const first = !playing; playing = true; going = auto; step = i; const st = lead(), { on, i: line } = walk[i]; if (phone.matches) now = S[0]; mark(st, on); st.svg.classList.add('far', 'tour'); label(); if (phone.matches) S[0].pocket.to(part(S[0], on, tilt.to), true); else if (first) target(); wake();
    timer = setTimeout(() => run(st, line === undefined ? [] : [line], () => { if (!going) return; timer = setTimeout(() => (step + 1 < N ? act(step + 1, true) : stop()), still.matches || line === undefined ? 1500 : 420); }), phone.matches ? 360 : first ? 380 : 120); };
  if (N > 1) { const bar = make('div', { class: 'seg', role: 'group', 'aria-label': 'Play the messages in order' }), back = make('button', { type: 'button', 'aria-label': 'Step back' }, icon('M10.500 3 5.500 8l5 5')), next = make('button', { type: 'button', 'aria-label': 'Step forward' }, icon('M5.500 3l5 5-5 5')); play = make('button', { type: 'button', class: 'play' }); count2 = make('span', { 'aria-live': 'polite' }); back.className = next.className = 'arrow';
    play.onclick = () => { if (going) { going = false; label(); } else act(step < 0 || step === N - 1 ? 0 : playing && !trip ? step + 1 : Math.max(0, step), true); }; back.onclick = () => act(step < 1 ? 0 : step - 1, false); next.onclick = () => act(Math.min(N - 1, step + 1), false); bar.append(back, play, count2, next); bar.classList.add('walk'); bar.classList.toggle('pocket', scene.form !== 'turns' || !!front); tools.append(bar); label(); }
  // On a phone the picture shows a part you can read. This shows the whole, and back
  const whole = make('button', { type: 'button', 'aria-pressed': false }, 'Whole map'), full = make('div', { class: 'seg pocket' }); full.append(whole); tools.append(full);
  whole.onclick = () => { finish(); const on = whole.getAttribute('aria-pressed') !== 'true', { crop, pocket, el } = S[0], from = crop.clientWidth; whole.setAttribute('aria-pressed', on); if (el.querySelector('.route')) { if (playing) stop(); el.classList.toggle('routed', on); return; } pocket.whole(on); size(); pocket.to(part(S[0], walk[Math.max(0, step)].on, tilt.to)); if (!still.matches) crop.animate([{ transform: `scale(${from / crop.clientWidth})` }, { transform: 'none' }], { duration: 240, easing: 'cubic-bezier(.2,0,0,1)' }); };
  const place = () => { if (phone.matches) { S[0].crop.parentNode.after(tools); reshape(); full.hidden = S[0].pocket.roomy(); if (!playing) rest(); } else (front?.tools ?? canvas).append(tools); };

  // On arrival the map draws itself once. Any key, touch or scroll finishes it
  let drawing = null; const finish = () => { if (!drawing) return; clearTimeout(drawing.timer); drawing.svg.classList.remove('draw'); all('[pathLength]', drawing.svg).forEach((n) => n.removeAttribute('pathLength')); drawing = null; count(false); if (scene.stack && !tilt.to) turn(1); };
  const arrive = () => { if (front) return; if (still.matches || scrollY > 40) { if (scene.stack) { turn(1); } return; } const svg = here().svg, order = scene.order.slice().sort((a, b) => a - b), gap = Math.min(170, 1300 / (order.length || 1)); all('.node', svg).forEach((n, i) => n.style.setProperty('--d', Math.min(i * 40, 480) + 'ms')); all('[data-e]', svg).forEach((n) => n.style.setProperty('--d', 420 + order.indexOf(scene.order[n.dataset.e]) * gap + 'ms')); all('.edge:not(.dash) .line', svg).forEach((n) => n.setAttribute('pathLength', 1));
    drawing = { svg, timer: setTimeout(finish, scene.stack ? 1000 : 2300) }; svg.classList.add('draw'); if (scene.form === 'parts') { svg.classList.add('opens'); count(true); } wake(); };
  for (const e of ['keydown', 'wheel', 'touchmove', 'pointerdown']) addEventListener(e, () => finish(), { passive: true });

  heads = view.querySelector('.heads'); place(); size(); A.setAttribute('aria-pressed', true); B.setAttribute('aria-pressed', false); pick(true); doors(); arrive();
  addEventListener('scroll', () => pick(), { passive: true }); addEventListener('resize', () => { halt(); place(); size(); if (!phone.matches && tilt.to) pose(stage(view)); pick(true); }); addEventListener('load', size);
  document.addEventListener('visibilitychange', () => { if (document.hidden) { cancelAnimationFrame(raf); raf = 0; } else wake(); });
  // Stills on the phone get ready just before they come into sight
  const soon = new IntersectionObserver((l) => l.forEach((e) => { const s = S.find((s) => s.crop === e.target); s.seen = e.isIntersecting; if (s.seen && phone.matches && (tilt.x || stages.get(s.crop)?.b)) pose(stage(s.crop, s)); }), { rootMargin: '400px' }); S.forEach((s) => soon.observe(s.crop));
  new IntersectionObserver((l) => { awake = l.at(-1).isIntersecting; if (awake) wake(); }).observe(front ? root : root.querySelector('.story'));
  const pause = () => { finish(); if (playing) stop(); halt(); };
  return { turn, stop, tools, solid: () => tilt.x > 0, on, pause, doors, tipped: () => tilt.to, here: () => here().svg, now: () => now };
})
