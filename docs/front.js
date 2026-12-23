// The front page's own movement: the first picture draws itself once, a chosen question morphs one picture into the next,
// and the pill slides to it. Times and easing are the article's tokens. The browser runs the animations, so nothing here ticks.
(() => {
  const board = document.querySelector('.board'), ask = document.querySelector('.ask'), css = getComputedStyle(document.documentElement), ms = (n) => parseFloat(css.getPropertyValue(n));
  const FAST = ms('--fast'), BASE = ms('--base'), SLOW = ms('--slow'), easing = css.getPropertyValue('--ease').trim(), still = matchMedia('(prefers-reduced-motion:reduce)');
  const all = (root, s) => [...root.querySelectorAll(s)], shown = () => all(board, '.pic').find((p) => getComputedStyle(p).display !== 'none');
  let running = [], leaving = null, now = shown(), chosen = ask.querySelector(':checked')?.closest('.pill');
  const play = (el, frames, duration, delay = 0, more) => { const a = el.animate(frames, { duration, delay, easing, fill: 'backwards', ...more }); running.push(a); return a; };
  const settle = () => { running.forEach((a) => a.cancel()); running = []; leaving?.classList.remove('leaving'); leaving = null; };

  // Boxes first, then the numbered lines one after another. `from` gives a box the place it starts at.
  const draw = (pic, from, boxes, gap) => {
    all(pic, '.group,.gt,.s:not(.node .s)').forEach((g) => play(g, [{ opacity: 0 }, {}], BASE));
    all(pic, '.node').forEach((n, i) => { const f = from.get(n); if (f) play(n, [{ transform: f }, { transform: 'none' }], boxes); else play(n, [{ opacity: 0, transform: 'scale(.94)' }, { transform: 'none' }], BASE, Math.min(i * 24, FAST)); });
    const step = (e) => +(pic.querySelector(`.label[data-e="${e.dataset.e}"] .n`)?.textContent ?? 0), edges = all(pic, '.edge'), last = Math.max(0, ...edges.map(step)), pace = Math.min(gap, 1600 / (last || 1));
    edges.forEach((e) => {
      const at = boxes * .6 + ((step(e) || last + 1) - 1) * pace, line = e.querySelector('.line'), label = pic.querySelector(`.label[data-e="${e.dataset.e}"]`);
      if (e.classList.contains('dash')) play(e, [{ opacity: 0 }, {}], BASE, at);
      else { line.setAttribute('pathLength', 1); play(line, [{ strokeDasharray: '1 1', strokeDashoffset: 1 }, { strokeDasharray: '1 1', strokeDashoffset: 0 }], BASE, at); play(e.querySelector('.tip'), [{ opacity: 0 }, {}], FAST, at + BASE - FAST / 2); }
      if (label) play(label, [{ opacity: 0 }, {}], FAST, at);
    });
  };

  // Which old box becomes which new one: the same name if there is one, else the next of the same shape and colour
  const look = (n) => { const s = n.querySelector('path,rect,circle'); return s.tagName + s.getAttribute('fill') + n.querySelectorAll('circle').length; };
  const box = (n) => ({ n, r: n.getBoundingClientRect(), name: n.querySelector('.t').textContent, look: look(n) });
  const morph = (old, pic) => {
    const olds = all(old, '.node').map(box), news = all(pic, '.node').map(box), k = pic.querySelector('.flat').getScreenCTM().a, from = new Map();
    for (const key of ['name', 'look']) for (const b of news) {
      const i = from.has(b.n) ? -1 : olds.findIndex((o) => o[key] === b[key]); if (i < 0) continue; const [a] = olds.splice(i, 1);
      from.set(b.n, `translate(${(a.r.x + a.r.width / 2 - b.r.x - b.r.width / 2) / k}px,${(a.r.y + a.r.height / 2 - b.r.y - b.r.height / 2) / k}px) scale(${a.r.height / b.r.height})`);
    }
    return from;
  };

  if (!still.matches) {
    draw(now, new Map(), BASE, 180);
    const EVENTS = ['keydown', 'wheel', 'touchmove', 'pointerdown'], skip = () => { settle(); EVENTS.forEach((e) => removeEventListener(e, skip)); };
    EVENTS.forEach((e) => addEventListener(e, skip, { passive: true }));
  }

  // Key 3 turns the picture between Flat and 3D
  addEventListener('keydown', (e) => { if (e.key === '3' && !e.metaKey && !e.ctrlKey && !e.altKey) board.querySelector('.view input:not(:checked)').click(); });

  ask.addEventListener('change', () => {
    const old = now, before = chosen; now = shown(); chosen = ask.querySelector(':checked').closest('.pill');
    if (still.matches) settle();
    else {
      old.classList.add('leaving'); const from = morph(old, now), a = before.getBoundingClientRect(), b = chosen.getBoundingClientRect();
      settle(); old.classList.add('leaving'); leaving = old;
      play(old, [{ opacity: 1 }, { opacity: 0 }], FAST, 0, { fill: 'both' }).onfinish = () => old.classList.remove('leaving');
      play(chosen, [{ transform: `translateY(${a.y - b.y}px) scale(${a.width / b.width},${a.height / b.height})` }, { transform: 'none' }], BASE, 0, { pseudoElement: '::before' });
      draw(now, from, SLOW, 60);
    }
    // On a phone the picture is below the questions: bring it into view
    if (matchMedia('(max-width:820px)').matches) board.scrollIntoView({ block: 'nearest', behavior: still.matches ? 'auto' : 'smooth' });
  });
})();
