// A map on a phone is a window: its words stay 12 px or more, and it slides to the part being read. One press shows the whole.
((pan, svg, still) => {
  let whole = false, held = false, read = 12 / 14; const box = () => svg.viewBox.baseVal; // 14 is the smallest type on a flat map
  const clip = (v, room, size) => Math.min(Math.max(0, v), Math.max(0, size - room)), slide = (left, top, behavior) => pan.scrollTo({ left, top, behavior });
  // In Turns the names of the parties stay in sight
  const heads = svg.querySelector('.heads'), edge = () => { const more = svg.clientWidth - pan.clientWidth - pan.scrollLeft; pan.style.setProperty('--left', Math.min(18, pan.scrollLeft) + 'px'); pan.style.setProperty('--right', Math.max(0, Math.min(18, more)) + 'px'); pan.style.setProperty('--down', Math.max(0, Math.min(24, svg.clientHeight - pan.clientHeight - pan.scrollTop)) + 'px'); };
  pan.addEventListener('scroll', () => { edge(); if (!heads || !pan.classList.contains('window')) return; const d = Math.max(0, pan.scrollTop * box().width / svg.clientWidth + box().y + 10 - heads.dataset.y); heads.setAttribute('transform', `translate(0 ${d.toFixed(2)})`); heads.style.setProperty('--behind', Math.min(1, d / 40)); }, { passive: true });
  for (const e of ['pointerdown', 'wheel']) pan.addEventListener(e, () => { held = true; }, { passive: true });
  let wide = box().width; const roomy = () => wide * read <= pan.clientWidth + 1;
  // How wide the map is now, and the size of its smallest type
  const fit = (w = wide, type = 14) => { wide = w; read = 12.2 / type; svg.style.minWidth = whole ? '' : Math.floor(w * read) + 'px'; pan.classList.toggle('window', !whole && !roomy()); edge(); };
  return { fit, roomy, whole: (on) => { whole = on; fit(wide, 12.2 / read); },
    // Bring a part of the map to the middle. What is larger than the window starts at its top left
    to: ([x, y, w, h], soft) => { held = false; const b = box(), k = svg.clientWidth / b.width, W = pan.clientWidth, H = pan.clientHeight, at = (v, size, room) => (size * k > room ? v * k : (v + size / 2) * k - room / 2); slide(clip(at(x - b.x, w, W), W, svg.clientWidth), clip(at(y - b.y, h, H), H, svg.clientHeight), soft && !still.matches ? 'smooth' : 'instant'); },
    // A travelling value stays in sight, unless a finger holds the map
    keep: (x, y) => { if (held) return; const b = box(), k = svg.clientWidth / b.width, W = pan.clientWidth, H = pan.clientHeight, near = (now, v, room, edge) => Math.min(Math.max(now, v - room + edge), v - edge), X = near(pan.scrollLeft, (x - b.x) * k, W, 100), Y = near(pan.scrollTop, (y - b.y) * k, H, 60); if (X !== pan.scrollLeft || Y !== pan.scrollTop) slide(X, Y, 'instant'); } };
})
