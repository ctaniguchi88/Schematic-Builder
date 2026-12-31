/* © 2026 Carlo Taniguchi. All rights reserved. See LICENSE. */
/* =====================================================================
   LIVE READINGS AND OUTDOOR WEATHER (shared by the chiller and boiler pages)
   Each page works out where its numbers should settle (the targets).
   Here those numbers ease toward their targets once a second with a
   little wobble, the way real gauges and BMS points move. The drawing
   isn't redrawn on each tick, so hover summaries stay put.
   ===================================================================== */
const LIVE = { cur: {}, reg: {}, on: true, timer: null };
// A live number. tag is 'span' for the side panel and 'tspan' inside the SVG drawing.
function lv(key, target, digits = 0, wobble = 0, unit = '', tag = 'span', ramp = null) {
  if (typeof target !== 'number' || !isFinite(target)) { delete LIVE.cur[key]; delete LIVE.reg[key]; return String(target); }
  if (LIVE.cur[key] === undefined) LIVE.cur[key] = target;
  LIVE.reg[key] = { t: target, d: digits, w: wobble, u: unit, ramp };
  return `<${tag} data-live="${key}">${liveFmt(key, LIVE.cur[key])}</${tag}>`;
}
const lvt = (key, target, digits, wobble, unit) => lv(key, target, digits, wobble, unit, 'tspan');
// A ramp moves at a set rate (units a second) instead of easing, the way a drive ramps its output
function liveFmt(key, v) { const r = LIVE.reg[key]; return (r ? v.toFixed(r.d) : String(v)) + (r ? r.u : ''); }
function liveTick() {
  if (!LIVE.on) return;
  Object.keys(LIVE.reg).forEach(k => {
    const r = LIVE.reg[k], c = LIVE.cur[k];
    const gap = r.t - c;
    // Close a third of the gap each second, then wobble a little around the target
    let v = Math.abs(gap) < Math.pow(10, -r.d) / 2 ? r.t : r.ramp ? c + Math.sign(gap) * Math.min(Math.abs(gap), gap > 0 ? r.ramp.up : r.ramp.down) : c + gap / 3;
    LIVE.cur[k] = v;
    // No wobble near zero, and a reading that can't go below zero never shows below zero
    let shown = v + (r.w && Math.abs(r.t) > 5 * r.w ? (Math.random() - 0.5) * 2 * r.w : 0);
    if (r.t >= 0 && shown < 0) shown = 0;
    document.querySelectorAll(`[data-live="${k}"]`).forEach(el => { el.textContent = (Math.abs(shown) < Math.pow(10, -r.d) / 2 ? 0 : shown).toFixed(r.d) + r.u; });
  });
}
// The numbers a learner would read right now (before the wobble), for the BMS-style trend and the tests
const liveNow = k => LIVE.cur[k];
function liveToggle() {
  LIVE.on = !LIVE.on;
  const b = document.getElementById('live-btn');
  if (b) { b.innerHTML = LIVE.on ? '<span>⏸ Pause</span>' : '<span>▶ Resume</span>'; }
}
function liveStart() { if (!LIVE.timer) LIVE.timer = setInterval(liveTick, 1000); }
// Settle every number on its target at once (for "Settle now" and the tests)
function liveSettle() { Object.keys(LIVE.reg).forEach(k => { LIVE.cur[k] = LIVE.reg[k].t; }); document.querySelectorAll('[data-live]').forEach(el => { const k = el.dataset.live; if (LIVE.reg[k]) el.textContent = liveFmt(k, LIVE.cur[k]); }); }

/* Outdoor weather. Each page keeps its own, so you can try a summer day on
   the chiller and a winter day on the boiler. */
function sbWeather(page, defaults) {
  let w = Object.assign({}, defaults);
  try { const s = JSON.parse(localStorage.getItem('sb-weather-' + page) || 'null'); if (s && typeof s.oat === 'number') w = Object.assign(w, s); } catch (e) { }
  w.page = page;
  return w;
}
function sbWeatherSave(w) { try { localStorage.setItem('sb-weather-' + w.page, JSON.stringify({ oat: w.oat, wb: w.wb })); } catch (e) { } }
// The outdoor panel: a slider for outdoor air, a wet bulb slider where the page uses it, and a few typical days
function weatherPanel(w, opts) {
  const el = document.getElementById('weather');
  if (!el) return;
  const wb = opts.wetBulb;
  el.innerHTML = `<div class="wx-row"><label for="wx-oat">Outdoor air</label><b id="wx-oat-v">${w.oat}°F</b></div>
    <input type="range" id="wx-oat" min="${opts.min}" max="${opts.max}" step="1" value="${w.oat}" aria-label="Outdoor air temperature">` +
    (wb ? `<div class="wx-row"><label for="wx-wb">Wet bulb</label><b id="wx-wb-v">${w.wb}°F</b></div>
    <input type="range" id="wx-wb" min="35" max="${opts.max - 15}" step="1" value="${w.wb}" aria-label="Outdoor wet bulb temperature">` : '') +
    `<div class="wx-days">${opts.days.map((d, i) => `<button onclick="weatherDay(${i})">${d.name}</button>`).join('')}</div>
    <div class="wx-note" id="wx-note"></div>`;
  const oat = document.getElementById('wx-oat'), wbs = document.getElementById('wx-wb');
  const set = (k, v) => {
    w[k] = v;
    if (wb && w.wb > w.oat) { w.wb = w.oat; if (wbs) wbs.value = w.wb; }
    document.getElementById('wx-oat-v').textContent = w.oat + '°F';
    if (wb) document.getElementById('wx-wb-v').textContent = w.wb + '°F';
    sbWeatherSave(w); opts.onChange();
  };
  oat.addEventListener('input', () => set('oat', +oat.value));
  if (wbs) wbs.addEventListener('input', () => set('wb', Math.min(+wbs.value, w.oat)));
  window.weatherDay = i => {
    const d = opts.days[i]; w.oat = d.oat; if (wb) w.wb = d.wb;
    oat.value = w.oat; if (wbs) wbs.value = w.wb;
    set('oat', w.oat);
  };
}

/* Summary bubble placement for the plant drawings: the nearest empty spot on the
   drawing, off every part and temperature label, never on the part itself. */
let tipRect = null;
const ptrTrail = [];
addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; ptrTrail.push([e.clientX, e.clientY, performance.now()]); if (ptrTrail.length > 6) ptrTrail.shift(); }, true);
function headingToTip(open) {
  if (!open || !tipRect || ptrTrail.length < 2) return false;
  const [x0, y0] = ptrTrail[0], [x1, y1, t1] = ptrTrail[ptrTrail.length - 1];
  if (performance.now() - t1 > 150) return false;
  const d = (x, y) => Math.hypot(Math.max(tipRect.left - x, 0, x - tipRect.right), Math.max(tipRect.top - y, 0, y - tipRect.bottom));
  return d(x1, y1) < d(x0, y0) - 4;
}
function placePlantTip(tip, r) {
  const tw = tip.offsetWidth || 200, th = tip.offsetHeight || 90, pad = 6, W = innerWidth, H = innerHeight;
  const st = document.getElementById('plant').getBoundingClientRect();
  // On a narrow screen the drawing is small, so the bubble may also sit just below or above it
  const small = st.height < th * 3;
  const area = { l: Math.max(st.left, 0) + pad, t: Math.max(small ? st.top - th - pad : st.top, 0) + pad, r: Math.min(st.right, W) - pad, b: Math.min(small ? st.bottom + th + pad : st.bottom, H) - pad };
  const obs = [];
  document.querySelectorAll('#plant .comp, #plant text.temp').forEach(el => { const b = el.getBoundingClientRect(); if (b.width && b.height) obs.push([b.left - 3, b.top - 3, b.right + 3, b.bottom + 3, 1]); });
  obs.push([r.left - 6, r.top - 6, r.right + 6, r.bottom + 6, 6]);
  const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
  let best = null;
  const tryAt = (x, y) => {
    x = Math.max(area.l, Math.min(x, area.r - tw)); y = Math.max(area.t, Math.min(y, area.b - th));
    let o = 0;
    for (const [l, t, rr, b, w] of obs) { const ix = Math.min(x + tw, rr) - Math.max(x, l), iy = Math.min(y + th, b) - Math.max(y, t); if (ix > 0 && iy > 0) o += ix * iy * w; }
    const sc = o * 10 + Math.hypot(Math.max(x - cx, 0, cx - (x + tw)), Math.max(y - cy, 0, cy - (y + th)));
    if (!best || sc < best[2]) best = [x, y, sc];
  };
  [[r.right + 10, cy - th / 2], [r.left - 10 - tw, cy - th / 2], [cx - tw / 2, r.top - 10 - th], [cx - tw / 2, r.bottom + 10]].forEach(([x, y]) => tryAt(x, y));
  for (let y = area.t; y <= area.b - th; y += 16) for (let x = area.l; x <= area.r - tw; x += 16) tryAt(x, y);
  if (!best) best = [pad, pad];
  tip.style.left = Math.max(pad, Math.min(best[0], W - tw - pad)) + 'px';
  tip.style.top = Math.max(pad, Math.min(best[1], H - th - pad)) + 'px';
  tipRect = tip.getBoundingClientRect();
}

/* The motor's cabinet, opened beside the drawing. It's the cabinet page itself in a frame,
   so everything you do in it (a switch, a fuse, a part taken out) reaches the plant at once. */
const CAB = { id: null, list: () => [] };   // each page sets CAB.list to its drives
function cabTabs() {
  const el = document.getElementById('cab-tabs');
  if (!el) return;
  el.innerHTML = CAB.list().filter(d => d.equip && (!d.only || d.only())).map(d =>
    `<button class="${CAB.id === d.equip ? 'on' : ''}" onclick="openCab('${d.equip}')" title="${d.name}">${d.tag} · ${SB_EQUIPMENT[d.equip].short}</button>`).join('');
  // Bring a newly opened cabinet's tab into view where the tabs scroll sideways
  const on = el.querySelector('.on');
  if (on && el.dataset.seen !== CAB.id) { el.dataset.seen = CAB.id; el.scrollLeft += on.getBoundingClientRect().left - el.getBoundingClientRect().left - 8; }
}
function openCab(id, scroll = true) {
  const panel = document.getElementById('cab-panel'), fr = document.getElementById('cab-frame');
  if (!panel || !fr || typeof SB_EQUIPMENT === 'undefined' || !SB_EQUIPMENT[id]) { location.href = sbCabinetUrl(id); return false; }
  if (CAB.id !== id) { CAB.id = id; fr.src = sbCabinetUrl(id) + '&embed=1&t=' + Date.now(); }   // the time makes the browser fetch the current cabinet, not one it saved before an update
  document.body.classList.add('cab-open');
  cabTabs();
  if (scroll && getComputedStyle(panel).position !== 'fixed' && panel.scrollIntoView) panel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  return false;
}
function closeCab() {
  document.body.classList.remove('cab-open');
  const t = document.getElementById('cab-tab');
  if (t && t.offsetWidth) t.focus({ preventScroll: true });
}
/* The cabinet starts folded away to a tab on the left edge, so the drawing gets the room.
   The tab bounces a few times when the page opens, then stays still. */
function cabStart() {
  cabTabs();
  const css = document.createElement('style');
  css.textContent = `
  #cab-tab { display: none; }
  body.win-on:not(.cab-open) #app { margin-left: 30px; }
  body.win-on:not(.cab-open) #cab-tab { display: flex; flex-direction: column; justify-content: center; align-items: center; gap: 10px; position: fixed; left: 0; top: 50%; z-index: 40; width: 36px; height: 210px; margin: -80px 0 0; padding: 10px 0; border: 2px solid #15151d; border-left: 0; border-radius: 0 12px 12px 0; background: #ff9900; color: #15151d; font-size: 0.82rem; font-weight: 800; cursor: pointer; }
  #cab-tab:hover, #cab-tab:focus-visible { background: #ffb340; }
  #cab-tab b { writing-mode: vertical-rl; transform: rotate(180deg); white-space: nowrap; }
  #cab-tab.hello { animation: cab-tab-hello 0.8s ease-in-out 0.7s 4; }
  @keyframes cab-tab-hello { 0%, 100% { transform: none; } 45% { transform: translateX(14px); } }
  @media (prefers-reduced-motion: reduce) { #cab-tab.hello { animation: none; } }`;
  const t = document.createElement('button');
  t.id = 'cab-tab'; t.className = 'hello'; t.title = 'Open the motor cabinet';
  t.setAttribute('aria-label', 'Open the motor cabinet');
  t.innerHTML = '<span aria-hidden="true">🧰</span><b>Motor cabinet</b><span aria-hidden="true">▶</span>';
  t.addEventListener('animationend', () => t.classList.remove('hello'));
  t.addEventListener('click', () => {
    t.classList.remove('hello');
    const d = CAB.list().filter(x => x.equip && (!x.only || x.only())), id = d.some(x => x.equip === CAB.id) ? CAB.id : d.length && d[0].equip;
    if (id) openCab(id, false);
  });
  document.head.append(css); document.body.append(t);
}
