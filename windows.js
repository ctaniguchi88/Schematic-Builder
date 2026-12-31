/* © 2026 Carlo Taniguchi. All rights reserved. See LICENSE. */
/* =====================================================================
   WINDOWS YOU CAN MOVE
   Two columns of windows that always fit the screen, so the page never
   scrolls. Drag a small window by its title bar to put it anywhere in
   either column. Dragging a big one (the cabinet or the plant) to the
   other side swaps the two sides. Drag the bar between the columns to
   share out the width, or fold a window down to its title. The
   arrangement is saved in this browser.

   Windows are positioned, never moved in the document, because moving
   the cabinet's iframe would reload it and lose its state.
   Below opts.minWidth the page's own one-column layout takes over.

   sbWindows({ root, key, split, minWidth, wins: [{ id, el, title, col, head, fill, min, keep, shut }] })
     head: an existing title bar to use; without one, a bar is added
     fill: a big window that takes the room the others leave, and at least
           this share of the height (0.45 is 45%). One per column at most.
     min:  the least height in pixels a big window needs to be readable
     keep: stays open on a short screen, where the others fold to their titles.
           Can be a function of the window opened last, to give way to that one
     hold: a function that says what's open inside it. While something is, the window keeps its
           height and never folds by itself: the others give way, and an alarm row still shows
     shut: starts folded
   ===================================================================== */
function sbWindows(opts) {
  const root = opts.root, GAP = 10, SPLIT = 14, PAD = 14, SMALL = 96, STRIP = 120;   // SMALL: the least an open small window gets. STRIP: room for the alarm bar and one alarm
  const mq = matchMedia(`(min-width: ${opts.minWidth}px)`);
  const byId = Object.fromEntries(opts.wins.map(w => [w.id, w]));
  const fresh = () => ({ cols: [0, 1].map(c => opts.wins.filter(w => w.col === c).map(w => w.id)), split: opts.split, shut: Object.fromEntries(opts.wins.filter(w => w.shut).map(w => [w.id, true])), h: {} });
  const clampSplit = v => Math.min(70, Math.max(30, v));
  let L = load(), recent = null;   // recent: the window opened last, the last to be folded for lack of room

  // A saved arrangement, checked: every window exactly once, even if windows were added or renamed since
  function load() {
    const d = fresh();
    try {
      const s = JSON.parse(localStorage.getItem(opts.key));
      if (!s || !Array.isArray(s.cols) || s.cols.length !== 2) return d;
      const seen = new Set();
      const cols = s.cols.map(c => (Array.isArray(c) ? c : []).filter(id => byId[id] && !seen.has(id) && seen.add(id)));
      opts.wins.forEach(w => { if (!seen.has(w.id)) cols[w.col].push(w.id); });
      // An older arrangement may have both big windows in one column
      const big = opts.wins.filter(w => w.fill).map(w => w.id), c = cols.findIndex(ids => big.length > 1 && big.every(id => ids.includes(id)));
      if (c >= 0) { cols[c] = cols[c].filter(id => id !== big[0]); cols[1 - c].unshift(big[0]); }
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
    w.fold.addEventListener('click', () => { const shut = w.el.classList.contains('shut'); L.shut[w.id] = !shut; if (shut) recent = w.id; save(); place(); });
    const last = w.head.querySelector(':scope > button:last-child');
    if (last && last !== w.grip) last.before(w.fold); else w.head.append(w.fold);
    w.head.addEventListener('pointerdown', e => startDrag(e, w));
    w.grip.addEventListener('keydown', e => keyMove(e, w));
    if (w.fill) {
      w.el.classList.add('win-fill');
      w.sizer = document.createElement('div'); w.sizer.className = 'win-size'; w.sizer.title = 'Drag to change the height. Double-click to fit.';
      w.el.append(w.sizer);
      w.sizer.addEventListener('pointerdown', e => {
        const h0 = w.el.offsetHeight, y0 = e.clientY;
        track(e, w.sizer, ev => { const v = Math.min(0.95, Math.max(0.1, (h0 + ev.clientY - y0) / room())); if (w.holding) w.heldAs = v; else L.h[w.id] = v; place(); }, save);   // while a window is held, a drag counts only until it's let go
      });
      w.sizer.addEventListener('dblclick', () => { if (w.holding) w.heldAs = 0; else delete L.h[w.id]; save(); place(); });
    }
  });

  const shown = w => getComputedStyle(w.el).display !== 'none';
  const visible = c => L.cols[c].filter(id => shown(byId[id]));
  const barsH = () => ['topnav', 'toolbar'].reduce((n, id) => { const el = document.getElementById(id); return n + (el ? el.offsetHeight : 0); }, 0);

  const room = () => Math.max(400, innerHeight - barsH() - 2 * GAP);
  const barH = w => w.head.offsetHeight + 2;
  // The height a window needs to show everything in it
  function need(w) {
    let b = w.head.offsetHeight;
    for (const k of w.el.children) if (k !== w.head && k.offsetHeight) b = Math.max(b, k.offsetTop + k.offsetHeight + parseFloat(getComputedStyle(k).marginBottom));
    return Math.ceil(b) + 2;
  }
  function setShut(w, shut) {
    w.el.classList.toggle('shut', shut);
    w.fold.textContent = shut ? '▸' : '▾';
    w.fold.setAttribute('aria-label', (shut ? 'Open ' : 'Fold ') + w.title); w.fold.title = shut ? 'Open' : 'Fold to its title';
    w.fold.setAttribute('aria-expanded', !shut);
  }

  // One column's windows as rows with heights that together fit in H. Folded small windows share a row.
  function fit(ws, H, width) {
    const open = ws.filter(w => !L.shut[w.id]), want = new Map(open.map(w => [w, w.fill ? Math.max(w.fill * H, Math.min(w.min || 0, H * 0.65)) : need(w)]));
    let shared = null;   // small windows sharing one row, side by side
    const full = w => want.get(w), least = w => w.fill ? full(w) : Math.min(full(w), w.keep === true ? STRIP : SMALL), sum = (a, f) => a.reduce((n, w) => n + f(w), 0);
    const perRow = Math.max(1, Math.min(3, Math.floor(width / 210)));
    const rows = () => ws.reduce((out, w) => {
      const bar = !open.includes(w), last = out[out.length - 1];
      if (shared && shared.includes(w)) { if (w === shared[0]) out.push({ ws: shared, bars: false, open: true }); return out; }
      if (bar && !w.fill && last && last.bars && last.ws.length < perRow) last.ws.push(w); else out.push({ ws: [w], bars: bar && !w.fill, open: !bar });
      return out;
    }, []);
    const left = () => { const r = rows(); return H - GAP * (r.length - 1) - sum(r.filter(x => !x.open), x => barH(x.ws[0])); };
    const foldLast = ok => { const out = open.filter(w => !w.fill && ok(w)).pop(); if (out) { open.splice(open.indexOf(out), 1); setShut(out, true); } return !!out; };
    const heights = h => rows().map(r => ({ ws: r.ws, h: r.open ? Math.floor(h.get(r.ws[0])) : barH(r.ws[0]) }));
    const hold = open.find(w => w.hold && w.hold());
    if (hold) return heights(fitHeld(hold));
    // Too many open for this screen: fold small ones from the bottom up, never the one just opened
    while (sum(open, full) > left() && foldLast(w => !(typeof w.keep === 'function' ? w.keep(recent) : w.keep) && w.id !== recent));
    while (sum(open, least) > left() && foldLast(w => w.id !== recent));
    const big = open.find(w => w.fill), small = open.filter(w => w !== big), all = left(), h = new Map();
    let rest = all;
    if (big) {
      const min = full(big), most = Math.max(min, all - sum(small, least)), saved = L.h[big.id];
      h.set(big, Math.min(most, Math.max(saved > 0 && saved < 1 ? Math.min(min, 200) : min, saved > 0 && saved < 1 ? saved * H : all - sum(small, full))));
      if (!small.length) h.set(big, all);
      rest = all - h.get(big);
    }
    // Short of room, the tallest small windows give way first and scroll inside
    const more = w => want.get(w) - least(w);
    rest -= sum(small, least);
    small.sort((a, b) => more(a) - more(b)).forEach((w, i) => { const v = Math.min(more(w), rest / (small.length - i)); h.set(w, Math.max(0, least(w) + v)); rest -= v; });
    return heights(h);

    // One window is held. Its height comes from the screen, never from what else is open, so nothing that happens can shrink it
    function fitHeld(hold) {
      const big = open.find(w => w.fill), folded = ws.find(w => w.fill && w !== big), others = ws.filter(w => !w.fill && w !== hold), alarm = others.find(w => w.keep === true);
      const spare = alarm ? STRIP : others.length ? SMALL : 0, fold = w => { open.splice(open.indexOf(w), 1); setShut(w, true); };
      // The big one keeps enough for its drawing, or what the learner dragged it to
      const top = 104;   // its title and a two-line status. A fixed number, so a longer status can't resize the held window
      if (big) big.holding = true;
      const asked = big && big.heldAs ? Math.max(top + 100, Math.min(big.heldAs * H, H - spare - 150 - 2 * GAP)) : 0;
      const bigH = !big ? 0 : asked || top + Math.max(150, H * 0.25);
      const all = open.slice();
      open.splice(0, open.length, ...all.filter(w => w === big || w === hold || w === alarm));
      const roomy = left() - bigH - (!alarm ? (others.length ? SMALL + GAP : 0) : open.includes(alarm) ? STRIP : STRIP - barH(alarm));
      const tight = H - GAP * ((big || folded ? 1 : 0) + (others.length ? 1 : 0)) - (folded ? barH(folded) : bigH) - spare;
      open.splice(0, open.length, ...all);
      const key = [hold.hold(), H, width, asked].join('|'), same = hold.heldFor === key, full = Math.max(need(hold), same ? hold.heldH : 0);
      // Short of room, all the other small windows share one row
      let strip = others.length && width >= 480 && ((same && hold.strip) || roomy < full);
      const v = Math.min(Math.max(150, strip ? tight : roomy), full);
      Object.assign(hold, { heldFor: key, heldH: v, strip });
      const min = w => w === hold ? v : w === big ? bigH : Math.min(want.get(w), STRIP);
      if (!strip) {
        while (sum(open, w => w === hold || w === big ? min(w) : want.get(w)) > left() && foldLast(w => w !== hold && w !== alarm && w.id !== recent));
        strip = others.length && width >= 480 && sum(open, min) > left();
      }
      if (strip) { others.filter(w => open.includes(w) && w !== alarm && w.id !== recent).forEach(fold); shared = others; }
      const groups = strip ? [others] : others.filter(w => open.includes(w)).map(w => [w]), h = new Map([[hold, v]]);
      const lines = groups.map(g => Math.max(...g.map(w => open.includes(w) ? want.get(w) : barH(w))));
      let room = left() - v;
      const bigNow = big ? Math.max(0, Math.min(asked || want.get(big), room - lines.reduce((n, x) => n + Math.min(x, STRIP), 0))) : 0;
      room -= bigNow;
      groups.forEach((g, i) => { const x = Math.min(lines[i], Math.max(0, room) / (groups.length - i)); room -= x; g.forEach(w => h.set(w, x)); });
      if (big) h.set(big, asked ? bigNow : bigNow + room);
      return h;
    }
  }

  function place() {
    const on = mq.matches;
    document.body.classList.toggle('win-on', on);
    opts.wins.forEach(w => setShut(w, on && !!L.shut[w.id]));
    if (!on) { root.style.height = ''; opts.wins.forEach(w => ['left', 'top', 'width', 'height'].forEach(k => { w.el.style[k] = ''; })); return; }
    const H = room(), cols = [visible(0), visible(1)].map(ids => ids.map(id => byId[id])), both = cols[0].length && cols[1].length;
    root.style.height = H + 2 * GAP + 'px';
    // With one column empty, the other gets the whole width
    const W = root.clientWidth - 2 * PAD, w0 = both ? Math.round((W - SPLIT) * L.split / 100) : W;
    split.style.display = both ? '' : 'none'; split.style.left = PAD + w0 + 'px';
    split.setAttribute('aria-valuenow', Math.round(L.split));
    opts.wins.forEach(w => { w.holding = false; });
    cols.forEach((ws, c) => {
      const second = both && c === 1, x = PAD + (second ? w0 + SPLIT : 0), width = second ? W - SPLIT - w0 : w0;
      const set = (w, box) => Object.entries(box).forEach(([k, v]) => { w.el.style[k] = v + 'px'; });
      ws.forEach(w => set(w, { left: x, width }));   // the width first: heights depend on it
      let y = GAP;
      fit(ws, H, width).forEach((row, i, all) => {
        // In a shared row, a folded window is only its title and the open ones get the width, the alarms the most
        const n = row.ws.length, isShut = w => w.el.classList.contains('shut'), shut = row.ws.filter(isShut).length, room = width - GAP * (n - 1), bar = shut < n ? Math.min(236, room / n) : room / n, part = w => n - shut === 2 && w.keep === true ? 1.3 : n - shut === 2 && row.ws.some(x => x.keep === true && !isShut(x)) ? 0.7 : 1, each = (room - bar * shut) / Math.max(1, n - shut);
        let at = x;
        row.ws.forEach(w => {
          const wide = isShut(w) ? bar : each * part(w);
          set(w, { left: at, top: y, width: wide, height: isShut(w) ? barH(w) : row.h });
          at += wide + GAP;
          if (w.sizer) w.sizer.style.display = i === all.length - 1 ? 'none' : '';
        });
        y += row.h + GAP;
      });
    });
    opts.wins.forEach(w => { if (!w.holding) w.heldAs = 0; });
  }

  // Change the arrangement, then let each window glide to its new spot
  function rearrange(change) {
    const was = opts.wins.map(w => w.el.getBoundingClientRect());
    opts.wins.forEach(w => { if (w.glide) w.glide.cancel(); });
    change(); save(); place();
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    opts.wins.forEach((w, i) => {
      const r = w.el.getBoundingClientRect(), dx = was[i].left - r.left, dy = was[i].top - r.top;
      if (r.width && was[i].width && (dx || dy)) w.glide = w.el.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }], { duration: 200, easing: 'ease-out' });
    });
  }
  function track(e, el, move, done) {
    if (e.button) return;
    e.preventDefault();
    el.setPointerCapture(e.pointerId);
    document.body.classList.add('win-busy');
    const step = move;
    move = ev => { if (ev.pointerType === 'mouse' && !ev.buttons) end(ev); else step(ev); };   // the button came up somewhere we weren't told
    const end = ev => {
      el.removeEventListener('pointermove', move); el.removeEventListener('pointerup', end); el.removeEventListener('pointercancel', end); el.removeEventListener('lostpointercapture', end);
      document.body.classList.remove('win-busy'); done(ev);
    };
    el.addEventListener('pointermove', move); el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end); el.addEventListener('lostpointercapture', end);
  }

  split.addEventListener('pointerdown', e => {
    const r = root.getBoundingClientRect(), cs = getComputedStyle(root), x0 = r.left + parseFloat(cs.paddingLeft), w = r.width - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    track(e, split, ev => { L.split = clampSplit((ev.clientX - x0) / w * 100); place(); }, save);
  });
  split.addEventListener('keydown', e => {
    const d = { ArrowLeft: -2, ArrowRight: 2 }[e.key];
    if (d) { e.preventDefault(); L.split = clampSplit(L.split + d); save(); place(); }
  });

  const colOf = id => L.cols[0].includes(id) ? 0 : 1;
  // A big window going to the other big one's side trades places with it. Each side keeps its width.
  const swaps = (id, c) => !!byId[id].fill && c !== colOf(id) && L.cols[c].some(k => byId[k].fill);
  function moveTo(id, c, i) {
    rearrange(() => {
      if (swaps(id, c)) { L.cols.reverse(); L.split = 100 - L.split; return; }
      L.cols = L.cols.map(ids => ids.filter(x => x !== id));
      L.cols[c].splice(i, 0, id);
    });
  }
  // Where a drop at x, y would land: a column, and a place in that column's saved order
  function dropAt(x, y, id) {
    const r = root.getBoundingClientRect(), full = [visible(0), visible(1)];
    const both = full[0].length && full[1].length;
    const midX = both ? split.getBoundingClientRect().left + 7 : r.left + r.width / 2;
    let c = x < midX ? 0 : 1;
    const ids = full[c].filter(k => k !== id);
    const next = ids.find(k => { const el = byId[k].el, b = el.getBoundingClientRect(); return el.classList.contains('shut') ? y < b.top || (y <= b.bottom && x < b.left + b.width / 2) : y < b.top + b.height / 2; });
    const rest = L.cols[c].filter(k => k !== id);
    return { c, next, ids, both, i: next ? rest.indexOf(next) : rest.length, midX, r, from: colOf(id), swap: both && swaps(id, c) };
  }
  function showMark(d) {
    const pad = 14, left = d.c === 0 ? pad : d.midX - d.r.left + 5, right = d.c === 0 ? d.midX - d.r.left - 5 : d.r.width - pad;
    let top = GAP, h = 5;
    mark.classList.toggle('whole', !!d.swap);
    if (d.swap) h = d.r.height - 2 * GAP;   // the whole side lights up
    else if (!d.ids.length) h = Math.min(320, Math.max(120, d.r.height - 2 * GAP));   // an empty column lights up as a whole
    else if (d.next) top = byId[d.next].el.getBoundingClientRect().top - d.r.top - 8;
    else top = byId[d.ids[d.ids.length - 1]].el.getBoundingClientRect().bottom - d.r.top + 3;
    const home = !d.ids.length && !d.swap && d.c === d.from;   // alone in its column already: nothing to show
    Object.assign(mark.style, { display: home ? 'none' : 'block', left: left + 'px', width: Math.max(40, right - left) + 'px', top: top + 'px', height: h + 'px' });
  }

  function startDrag(e, w) {
    if (!mq.matches || e.button) return;
    if (e.target.closest('button, a, input, select') && !e.target.closest('.win-grip')) return;
    const x0 = e.clientX, y0 = e.clientY;
    let on = false, drop = null, off = false;
    const stop = () => { mark.style.display = chip.style.display = 'none'; w.el.classList.remove('moving'); removeEventListener('keydown', esc, true); };
    const esc = ev => { if (ev.key === 'Escape' && on) { ev.stopPropagation(); off = true; stop(); } };
    addEventListener('keydown', esc, true);
    track(e, w.head, ev => {
      if (off) return;
      const x = ev.clientX, y = ev.clientY;
      if (!on) {
        if (Math.hypot(x - x0, y - y0) < 6) return;
        on = true; w.el.classList.add('moving'); chip.style.display = 'block';
      }
      chip.style.left = x + 12 + 'px'; chip.style.top = y + 10 + 'px';
      drop = dropAt(x, y, w.id); showMark(drop); chip.textContent = drop.swap ? '⇄ Swap sides' : w.title;
    }, ev => {
      stop();
      if (on && !off && drop && ev.type === 'pointerup') moveTo(w.id, drop.c, drop.i);
    });
    if (e.target.closest('.win-grip')) w.grip.focus({ preventScroll: true });
  }

  function keyMove(e, w) {
    if (!/^Arrow/.test(e.key) || !mq.matches) return;
    e.preventDefault();
    const c = colOf(w.id), ids = visible(c), i = ids.indexOf(w.id);
    if (e.key === 'ArrowLeft' && c === 1) moveTo(w.id, 0, Math.min(i, L.cols[0].length));
    else if (e.key === 'ArrowRight' && c === 0) moveTo(w.id, 1, Math.min(i, L.cols[1].length));
    else {
      const swap = ids[i + (e.key === 'ArrowUp' ? -1 : e.key === 'ArrowDown' ? 1 : NaN)];
      if (swap) moveTo(w.id, c, L.cols[c].indexOf(swap));
    }
    w.grip.focus({ preventScroll: true }); w.el.scrollIntoView({ block: 'nearest' });
  }

  // Place again whenever a window opens or closes, or what's in it changes size
  let queued = 0;
  const later = () => { if (!queued) queued = requestAnimationFrame(() => { queued = 0; place(); }); };
  const ro = new ResizeObserver(later), seen = new WeakSet();
  const watch = () => opts.wins.forEach(w => [w.el, ...w.el.children].forEach(el => { if (!seen.has(el)) { seen.add(el); ro.observe(el); } }));
  const mo = new MutationObserver(() => { watch(); later(); });
  opts.wins.forEach(w => mo.observe(w.el, { childList: true }));
  watch();
  addEventListener('resize', later);
  mq.addEventListener('change', place);
  place();
  return {
    reset() { try { localStorage.removeItem(opts.key); } catch (e) { /* nothing saved */ } rearrange(() => { L = fresh(); recent = null; opts.wins.forEach(w => { w.heldAs = 0; }); }); },
    open(id) { recent = id; if (byId[id].el.classList.contains('shut')) { L.shut[id] = false; save(); place(); } },
    place,
    layout: () => JSON.parse(JSON.stringify(L))
  };
}
