/* =====================================================================
   WINDOWS YOU CAN MOVE
   Two columns of windows. Drag a window by its title bar to put it
   anywhere in either column, drag the bar between the columns to share
   out the width, or fold a window down to its title. The arrangement is
   saved in this browser.

   Windows are placed with CSS grid and never moved in the document,
   because moving the cabinet's iframe would reload it and lose its state.
   Below opts.minWidth the page's own one-column layout takes over.

   sbWindows({ root, key, split, minWidth, wins: [{ id, el, title, col, head, resize }] })
     head: an existing title bar to use; without one, a bar is added
     resize: the window's height can be dragged (for one with no height of its own)
   ===================================================================== */
function sbWindows(opts) {
  const root = opts.root, GAP = 10, ROW = 2;
  const mq = matchMedia(`(min-width: ${opts.minWidth}px)`);
  const byId = Object.fromEntries(opts.wins.map(w => [w.id, w]));
  const fresh = () => ({ cols: [0, 1].map(c => opts.wins.filter(w => w.col === c).map(w => w.id)), split: opts.split, shut: {}, h: {} });
  const clampSplit = v => Math.min(70, Math.max(30, v));
  let L = load();

  // A saved arrangement, checked: every window exactly once, even if windows were added or renamed since
  function load() {
    const d = fresh();
    try {
      const s = JSON.parse(localStorage.getItem(opts.key));
      if (!s || !Array.isArray(s.cols) || s.cols.length !== 2) return d;
      const seen = new Set();
      const cols = s.cols.map(c => (Array.isArray(c) ? c : []).filter(id => byId[id] && !seen.has(id) && seen.add(id)));
      opts.wins.forEach(w => { if (!seen.has(w.id)) cols[w.col].push(w.id); });
      return { cols, split: clampSplit(+s.split || opts.split), shut: s.shut || {}, h: s.h || {} };
    } catch (e) { return d; }
  }
  function save() { try { localStorage.setItem(opts.key, JSON.stringify(L)); } catch (e) { /* private browsing: it just isn't kept */ } }

  const split = document.createElement('div');
  split.className = 'win-split'; split.tabIndex = 0;
  split.setAttribute('role', 'separator'); split.setAttribute('aria-orientation', 'vertical');
  split.setAttribute('aria-label', 'Column width. Drag, or use the left and right arrow keys.');
  split.setAttribute('aria-valuemin', 30); split.setAttribute('aria-valuemax', 70);
  const mark = document.createElement('div'); mark.className = 'win-mark';
  const chip = document.createElement('div'); chip.className = 'win-chip';
  root.append(split, mark); document.body.append(chip);

  opts.wins.forEach(w => {
    w.el.classList.add('win'); w.el.dataset.win = w.id;
    if (!w.head) { w.head = document.createElement('div'); w.head.innerHTML = `<b>${w.title}</b>`; w.el.prepend(w.head); w.head.classList.add('win-own'); }
    w.head.classList.add('win-head');
    w.grip = document.createElement('button');
    w.grip.className = 'win-grip'; w.grip.textContent = '⠿'; w.grip.title = 'Drag to move this window';
    w.grip.setAttribute('aria-label', `Move ${w.title}. Drag, or use the arrow keys.`);
    w.head.prepend(w.grip);
    w.fold = document.createElement('button'); w.fold.className = 'win-fold';
    w.fold.addEventListener('click', () => { L.shut[w.id] = !L.shut[w.id]; save(); place(); });
    const last = w.head.querySelector(':scope > button:last-child');
    if (last && last !== w.grip) last.before(w.fold); else w.head.append(w.fold);
    w.head.addEventListener('pointerdown', e => startDrag(e, w));
    w.grip.addEventListener('keydown', e => keyMove(e, w));
    if (w.resize) {
      w.sizer = document.createElement('div'); w.sizer.className = 'win-size'; w.sizer.title = 'Drag to change the height';
      w.el.append(w.sizer);
      w.sizer.addEventListener('pointerdown', e => {
        const h0 = w.el.offsetHeight, y0 = e.clientY;
        track(e, w.sizer, ev => { L.h[w.id] = Math.round(Math.max(260, h0 + ev.clientY - y0)); place(); }, save);
      });
    }
  });

  const shown = w => getComputedStyle(w.el).display !== 'none';
  const visible = c => L.cols[c].filter(id => shown(byId[id]));
  const barsH = () => ['topnav', 'toolbar'].reduce((n, id) => { const el = document.getElementById(id); return n + (el ? el.offsetHeight : 0); }, 0);

  function place() {
    const on = mq.matches;
    document.body.classList.toggle('win-on', on);
    opts.wins.forEach(w => {
      const shut = on && !!L.shut[w.id];
      w.el.classList.toggle('shut', shut);
      w.fold.textContent = shut ? '▸' : '▾';
      w.fold.setAttribute('aria-label', (shut ? 'Open ' : 'Fold ') + w.title); w.fold.title = shut ? 'Open' : 'Fold to its title';
      w.fold.setAttribute('aria-expanded', !shut);
      if (w.resize) w.el.style.height = on && !shut && L.h[w.id] ? L.h[w.id] + 'px' : '';
    });
    if (!on) { root.style.gridTemplateColumns = ''; opts.wins.forEach(w => { w.el.style.gridColumn = w.el.style.gridRow = w.el.style.position = w.el.style.top = ''; }); return; }
    const cols = [visible(0), visible(1)], both = cols[0].length && cols[1].length;
    // With one column empty, the other gets the whole width
    root.style.gridTemplateColumns = both ? `minmax(0, ${L.split}fr) minmax(0, ${100 - L.split}fr)` : 'minmax(0, 1fr)';
    split.style.display = both ? '' : 'none';
    split.setAttribute('aria-valuenow', Math.round(L.split));
    const ends = [1, 1], spots = [];
    cols.forEach((ids, c) => ids.forEach(id => {
      const el = byId[id].el; el.style.gridColumn = both ? c + 1 : 1;
      const n = Math.ceil((el.offsetHeight + GAP) / ROW);
      spots.push({ el, c, from: ends[c], to: ends[c] + n, last: id === ids[ids.length - 1] });
      ends[c] += n;
    }));
    const end = Math.max(...ends), room = innerHeight - barsH() - 2 * GAP;
    // The last window in the shorter column stays in view while the other column scrolls
    spots.forEach(s => {
      const stay = both && s.last && s.to < end && s.el.offsetHeight <= room + 1;
      s.el.style.position = stay ? 'sticky' : 'relative';
      s.el.style.top = stay ? barsH() + GAP + 'px' : 'auto';
      s.el.style.gridRow = `${s.from} / ${stay ? end : s.to}`;
    });
    if (both) { const a = byId[cols[0][0]].el, r = root.getBoundingClientRect(); split.style.left = (a.getBoundingClientRect().right - r.left) + 'px'; }
  }

  function track(e, el, move, done) {
    if (e.button) return;
    e.preventDefault();
    el.setPointerCapture(e.pointerId);
    document.body.classList.add('win-busy');
    const end = ev => {
      el.removeEventListener('pointermove', move); el.removeEventListener('pointerup', end); el.removeEventListener('pointercancel', end);
      document.body.classList.remove('win-busy'); done(ev);
    };
    el.addEventListener('pointermove', move); el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
  }

  split.addEventListener('pointerdown', e => {
    const r = root.getBoundingClientRect(), cs = getComputedStyle(root), x0 = r.left + parseFloat(cs.paddingLeft), w = r.width - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    track(e, split, ev => { L.split = clampSplit((ev.clientX - x0) / w * 100); place(); }, save);
  });
  split.addEventListener('keydown', e => {
    const d = { ArrowLeft: -2, ArrowRight: 2 }[e.key];
    if (d) { e.preventDefault(); L.split = clampSplit(L.split + d); save(); place(); }
  });

  function moveTo(id, c, i) {
    L.cols = L.cols.map(ids => ids.filter(x => x !== id));
    L.cols[c].splice(i, 0, id);
    save(); place();
  }

  // Where a drop at x, y would land: a column, and a place in that column's saved order
  function dropAt(x, y, id) {
    const r = root.getBoundingClientRect(), full = [visible(0), visible(1)];
    const both = full[0].length && full[1].length;
    const midX = both ? split.getBoundingClientRect().left + 7 : r.left + r.width / 2;
    let c = x < midX ? 0 : 1;
    const ids = full[c].filter(k => k !== id);
    const next = ids.find(k => { const b = byId[k].el.getBoundingClientRect(); return y < b.top + b.height / 2; });
    const rest = L.cols[c].filter(k => k !== id);
    return { c, next, ids, both, i: next ? rest.indexOf(next) : rest.length, midX, r };
  }
  function showMark(d) {
    const pad = 14, left = d.c === 0 ? pad : d.midX - d.r.left + 5, right = d.c === 0 ? d.midX - d.r.left - 5 : d.r.width - pad;
    let top = GAP, h = 5;
    if (!d.ids.length) h = Math.min(320, Math.max(120, d.r.height - 2 * GAP));   // an empty column lights up as a whole
    else if (d.next) top = byId[d.next].el.getBoundingClientRect().top - d.r.top - 8;
    else top = byId[d.ids[d.ids.length - 1]].el.getBoundingClientRect().bottom - d.r.top + 3;
    Object.assign(mark.style, { display: 'block', left: left + 'px', width: Math.max(40, right - left) + 'px', top: top + 'px', height: h + 'px' });
  }

  function startDrag(e, w) {
    if (!mq.matches || e.button) return;
    if (e.target.closest('button, a, input, select') && !e.target.closest('.win-grip')) return;
    const x0 = e.clientX, y0 = e.clientY;
    let on = false, drop = null, x = x0, y = y0, raf = 0, off = false;
    // Near the top or bottom of the screen, the page scrolls so any spot can be reached
    const creep = () => {
      const top = barsH() + 40, v = y < top ? -12 : y > innerHeight - 50 ? 12 : 0;
      if (v) { scrollBy(0, v); drop = dropAt(x, y, w.id); showMark(drop); }
      raf = requestAnimationFrame(creep);
    };
    const stop = () => { cancelAnimationFrame(raf); mark.style.display = chip.style.display = 'none'; w.el.classList.remove('moving'); removeEventListener('keydown', esc, true); };
    const esc = ev => { if (ev.key === 'Escape' && on) { ev.stopPropagation(); off = true; stop(); } };
    addEventListener('keydown', esc, true);
    track(e, w.head, ev => {
      if (off) return;
      x = ev.clientX; y = ev.clientY;
      if (!on) {
        if (Math.hypot(x - x0, y - y0) < 6) return;
        on = true; w.el.classList.add('moving'); chip.textContent = w.title; chip.style.display = 'block'; raf = requestAnimationFrame(creep);
      }
      chip.style.left = x + 12 + 'px'; chip.style.top = y + 10 + 'px';
      drop = dropAt(x, y, w.id); showMark(drop);
    }, ev => {
      stop();
      if (on && !off && drop && ev.type === 'pointerup') moveTo(w.id, drop.c, drop.i);
    });
    if (e.target.closest('.win-grip')) w.grip.focus({ preventScroll: true });
  }

  function keyMove(e, w) {
    if (!/^Arrow/.test(e.key) || !mq.matches) return;
    e.preventDefault();
    const c = L.cols[0].includes(w.id) ? 0 : 1, ids = visible(c), i = ids.indexOf(w.id);
    if (e.key === 'ArrowLeft' && c === 1) moveTo(w.id, 0, Math.min(i, L.cols[0].length));
    else if (e.key === 'ArrowRight' && c === 0) moveTo(w.id, 1, Math.min(i, L.cols[1].length));
    else {
      const swap = ids[i + (e.key === 'ArrowUp' ? -1 : e.key === 'ArrowDown' ? 1 : NaN)];
      if (swap) moveTo(w.id, c, L.cols[c].indexOf(swap));
    }
    w.grip.focus({ preventScroll: true }); w.el.scrollIntoView({ block: 'nearest' });
  }

  // Place again whenever a window changes size, opens or closes
  let queued = 0;
  const later = () => { if (!queued) queued = requestAnimationFrame(() => { queued = 0; place(); }); };
  const ro = new ResizeObserver(place);   // runs before the screen is painted, so windows never overlap for a frame
  opts.wins.forEach(w => ro.observe(w.el));
  addEventListener('resize', later);
  mq.addEventListener('change', place);
  place();
  return {
    reset() { try { localStorage.removeItem(opts.key); } catch (e) { /* nothing saved */ } L = fresh(); place(); },
    open(id) { if (L.shut[id]) { L.shut[id] = false; save(); place(); } },
    layout: () => JSON.parse(JSON.stringify(L))
  };
}
