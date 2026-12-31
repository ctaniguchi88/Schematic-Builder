/* © 2026 Carlo Taniguchi. All rights reserved. See LICENSE. */
/* =====================================================================
   LOCAL WEATHER, FREEZE AND HEAT REMINDERS (shared by every page)
   Set a location once and all three pages show its weather. The plants
   can run on it, and when freezing weather or high heat is forecast a
   strip across the top says when, how bad, and which systems to check.

   Weather comes from Open-Meteo (open-meteo.com, CC BY 4.0). It's free
   for non-commercial use and needs no account. Only the search text and
   a location rounded to about a kilometer are sent, and only after the
   learner sets one. Everything else stays in this browser.

   A plant page sets WX.plant = { page, min, max, apply(oat, wb), note }.
   The cabinet page has no plant, and an embedded cabinet shows nothing.
   ===================================================================== */
/* Heat has two steps: warm weather, then high heat. Each place gets its own numbers (heatLimits).
   Most places: both start at 95°F, where California's outdoor high-heat rules begin.
   The Bay Area: warm from 75°F, because people and buildings there aren't used to heat, and high heat over 85°F,
   which San Francisco's health department counts as extreme heat.
   Anywhere, a heat index of 103°F is high heat. The National Weather Service chart turns to Danger there. */
const WX_FREEZE = 32, WX_NEAR = 36, WX_HOT = 95, WX_FEELS = 103, WX_BAY = { warm: 75, high: 86 }, WX_STARTS = [75, 80, 85, 90, 95], WX_FRESH = 15 * 60e3, WX_OLD = 6 * 3600e3, WX_KEEP = 14 * 864e5;

/* What to check. run: keeping it in service through the freeze. down: taking it out of service.
   Typical checks from manufacturer cold-weather guidance; the site's own procedure comes first. */
const WX_SYSTEMS = [
  { id: 'tower', icon: '💦', name: 'Cooling tower and outdoor piping', run: [
    ['Test the basin heater, its thermostat and its low water cutoff', 'It protects an idle tower\'s basin. It won\'t stop ice while the tower runs.'],
    ['Keep a heat load and full water flow over the tower', 'Low flow with no heat is how fill ices up. Stay above the maker\'s minimum flow.'],
    ['Check the fan speed control and the vibration switch', 'Ice on the blades throws the fan out of balance.'],
    ['Check heat trace and insulation on makeup and outdoor piping', 'Feel that the trace is warm. A breaker that\'s on doesn\'t prove it\'s working.'],
    ['Put the tower on rounds during the freeze', 'Look for ice on the louvers, fill and fan.']
  ], down: [
    ['Lock out the fan and the condenser water pump', ''],
    ['Lock out the basin heater before you drain', 'A heater left on in a dry basin burns up.'],
    ['Shut off the makeup water indoors and drain its line', 'The makeup line is small and freezes first.'],
    ['Drain the basin and all outdoor piping, and leave the drains open', 'Trapped water splits pipe and pump casings.']
  ] },
  { id: 'coils', icon: '💨', name: 'Air handlers and water coils', run: [
    ['Test the freezestat: it should stop the fan and close the outdoor air damper', 'Commonly set between 35 and 38°F. Use your design setting.'],
    ['Check that the outdoor air dampers close all the way', 'A damper stuck open freezes a coil even with the fan off.'],
    ['Check the preheat or heating coil valve opens and has hot water', ''],
    ['Test the glycol, if the loop has it, against the forecast low', 'Use a refractometer made for that glycol.'],
    ['With no glycol, keep water moving through the coils', 'Still water freezes first.']
  ], down: [
    ['Close and check the outdoor air dampers', ''],
    ['Isolate and drain the coils, then blow them out', 'Coils don\'t drain fully by gravity. Water left in a tube splits it.'],
    ['Flush with inhibited glycol if the coil maker calls for it', 'Never automotive antifreeze.']
  ] },
  { id: 'chiller', icon: '❄️', name: 'Chiller and chilled water loop', run: [
    ['Check the machine room heat, doors and louvers', 'The room has to stay above freezing.'],
    ['Leave the chilled water pump in AUTO and able to run', 'Freeze protection may need it to start on its own.'],
    ['Check the chilled water low temperature cutout and flow switch', 'Never jumper either one.']
  ], down: [
    ['Read the maker\'s shutdown procedure before you cut the power', 'The oil heater may need to stay on.'],
    ['If its room can freeze, drain the evaporator and condenser water sides', 'Open the vents and low drains, and blow out the tubes. Or fill with the right glycol mix.'],
    ['Drain the pumps, strainers and gauge lines too', 'Small lines and dead legs get missed.']
  ] },
  { id: 'boiler', icon: '🔥', name: 'Boilers and hot water', run: [
    ['Keep the combustion air openings clear, and never cover them', 'Covering them to keep the cold out starves the burner and makes carbon monoxide.'],
    ['Test the low water cutoff and prove the standby boiler lights', 'You want to find out before the coldest night.'],
    ['Run the lead and standby hot water pumps', ''],
    ['Check the flue, air intake and gas regulator vents for snow and ice', 'A blocked regulator vent can send the wrong gas pressure to the burner. Clear it with a soft brush, or call the gas company.'],
    ['Check condensate drains, traps and return lines that run outdoors', 'A frozen drain backs up into the boiler or coil.'],
    ['Check the backup fuel, if you have it', '']
  ], down: [
    ['Don\'t shut down the building\'s heat before a freeze unless you have to', 'Heat is what protects everything else.'],
    ['If it has to be off, arrange temporary heat or drain the boiler and its piping', 'Follow the maker\'s procedure. Let it cool first.']
  ] },
  { id: 'building', icon: '🏢', name: 'Building piping and controls', run: [
    ['Keep areas with wet sprinkler pipe at 40°F or warmer', 'Have your fire protection contractor drain the dry system low points.'],
    ['Check heaters in entries, stairwells, penthouses and pump rooms', ''],
    ['Check heaters in outdoor control panels', 'Drives and controllers have a lowest working temperature.'],
    ['Shut off and drain hose bibs and irrigation', ''],
    ['Know where the shutoff valves are, and who\'s on call', 'Pipes often leak when they thaw, not when they freeze.']
  ], down: null }
];

/* Getting ready for high heat. Same layout, with nothing to shut down. */
const WX_HEAT = [
  { id: 'h-tower', icon: '💦', name: 'Cooling tower and condenser water', run: [
    ['Compare the forecast wet bulb with the tower\'s design wet bulb', 'Above design, the water comes back warmer and the chiller\'s head pressure climbs.'],
    ['Clean the strainers and check the spray nozzles for clogs', 'Lost flow shows up first on the hottest day.'],
    ['Check that every tower fan reaches full speed', 'Check belts, gearbox oil and vibration while you\'re there.'],
    ['Check the makeup water, float and bleed', 'The tower evaporates more water in the heat.'],
    ['Check the water treatment and biocide with your treatment company', 'Warm water grows bacteria faster, Legionella included.']
  ] },
  { id: 'h-chiller', icon: '❄️', name: 'Chillers and chilled water', run: [
    ['Compare head pressure and condenser approach with the clean-tube log', 'If they\'re creeping up, look for dirty tubes, low flow or a tower that can\'t keep up.'],
    ['Prove the standby chiller and pumps start', 'Find out before the hottest afternoon.'],
    ['Check refrigerant and oil levels, and clear up open alarms', ''],
    ['Know which loads to shed first if you run out of cooling', 'Labs and critical rooms usually go last.'],
    ['If it trips on high pressure, find out why before you reset it', 'Never raise or jumper the cutout.']
  ] },
  { id: 'h-air', icon: '💨', name: 'Air handlers and room cooling', run: [
    ['Change dirty filters and check that the cooling coils are clean', ''],
    ['Check that the outdoor air dampers go to minimum in the heat', 'A stuck economizer brings in the hottest air of the day.'],
    ['Check that the chilled water valves open all the way', ''],
    ['Check belts and clear the condensate drains', 'A plugged drain floods when the coil runs hard.'],
    ['Start cooling earlier in the day if your schedule allows', 'It\'s easier to hold a cool building than to catch up.'],
    ['Check on the rooms that have no air conditioning', 'They can stay warm all night, and get warmer each day of a hot spell.']
  ] },
  { id: 'h-elec', icon: '⚡', name: 'Drives and electrical rooms', run: [
    ['Clean the drive cabinet filters and check the cooling fans', 'Turn off and lock out before you open a cabinet.'],
    ['Keep the air around the drives at 104°F (40°C) or cooler', 'Above that, many drives can\'t carry their full current. Check the manual for yours.'],
    ['Check the cooling in the electrical and server rooms', ''],
    ['Check for hot connections under load', 'An infrared scan, by a qualified person in the right PPE.']
  ] },
  { id: 'h-boiler', icon: '🔥', name: 'Boilers and hot water', run: [
    ['Check that warm weather shutdown is holding the heating boiler off', 'Unless the building needs reheat or hot water.'],
    ['Check boiler room ventilation', 'Never cover the combustion air openings.']
  ] },
  { id: 'h-crew', icon: '🧑‍🔧', name: 'Your crew', run: [
    ['Do roof and boiler room work early in the morning', ''],
    ['Set up drinking water, shade and cool-down breaks', 'California requires shade above 80°F outdoors and has indoor heat rules from 82°F. Check the rules where you work.'],
    ['Pair people up, and ease in anyone new to the heat', 'Most trouble comes in the first days on a hot job.'],
    ['Know the signs of heat stroke: confusion, passing out, very hot skin', 'Call 911, move them somewhere cool and cool them with water right away.']
  ] }
];
const WX_KINDS = {
  freeze: { icon: '❄️', tab: 'Freeze', list: 'Freeze checklist', systems: WX_SYSTEMS, prep: 'FREEZE PREP', demo: 'Practice a freeze', top: { chiller: ['tower', 'coils', 'chiller'], boiler: ['boiler'], building: ['coils'] } },
  heat: { icon: '🌡️', tab: 'Heat', list: 'Heat checklist', systems: WX_HEAT, prep: 'HEAT PREP', demo: 'Practice a heat wave', top: { boiler: ['h-boiler', 'h-elec'], building: ['h-air'] } }
};
// Roughly the nine Bay Area counties, without the Sacramento side of the valley
const wxInBay = p => !!p && p.lat >= 36.9 && p.lat <= 38.9 && p.lon >= -123.6 && p.lon <= -121.55 && !(p.lat > 38.4 && p.lon > -121.9);
// National Weather Service heat index, from °F and % relative humidity
function wxHeatIndex(T, R) {
  const simple = 0.5 * (T + 61 + (T - 68) * 1.2 + R * 0.094);
  if ((simple + T) / 2 < 80) return Math.round((simple + T) / 2);
  let h = -42.379 + 2.04901523 * T + 10.14333127 * R - 0.22475541 * T * R - 0.00683783 * T * T - 0.05481717 * R * R + 0.00122874 * T * T * R + 0.00085282 * T * R * R - 0.00000199 * T * T * R * R;
  if (R < 13 && T >= 80 && T <= 112) h -= (13 - R) / 4 * Math.sqrt((17 - Math.abs(T - 95)) / 17);
  else if (R > 85 && T >= 80 && T <= 87) h += (R - 85) / 10 * (87 - T) / 5;
  return Math.round(h);
}

const WX = (() => {
  const KEY = 'sb-local-weather', FOLLOW = 'sb-wx-follow', PREP = 'sb-freeze-prep', DEMO = 'sb-freeze-practice';
  const read = (k, d, s = localStorage) => { try { return JSON.parse(s.getItem(k)) || d; } catch (e) { return d; } };
  const write = (k, v, s = localStorage) => { try { s.setItem(k, JSON.stringify(v)); } catch (e) { /* private browsing: it just isn't kept */ } };
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const embedded = new URLSearchParams(location.search).get('embed') === '1';
  let L = read(KEY, {}), busy = false, failed = false, view = 'main', found = null, msg = '', dlg = null, chip = null, strip = null;
  let kind = null, drawn = null;   // which checklist is open: 'freeze' or 'heat'
  const practice = () => { const p = read(DEMO, null, sessionStorage); return p ? (p === 'heat' ? 'heat' : 'freeze') : ''; };

  /* ---------- Data ---------- */
  // A made-up week for practice: mild today, then two hard nights, or three hot afternoons
  function practiceData() {
    const at = Date.now(), t0 = Math.floor(at / 3600e3) * 3600e3, off = -new Date().getTimezoneOffset() * 60e3;
    const hot = practice() === 'heat', bay = wxInBay(L.place);
    const lows = hot ? (bay ? [54, 56, 59, 64, 63, 58, 55] : [66, 70, 75, 79, 77, 70, 66]) : [44, 36, 24, 19, 29, 38, 42], highs = hot ? (bay ? [68, 72, 79, 91, 88, 76, 69] : [84, 91, 99, 106, 103, 92, 86]) : [55, 47, 38, 31, 40, 50, 54];
    const d0 = Math.floor((t0 + off) / 864e5), temp = [];
    for (let i = 0; i < 168; i++) {
      const l = t0 + off + i * 3600e3, d = Math.min(6, Math.floor(l / 864e5) - d0), h = (l % 864e5) / 3600e3;
      temp.push(Math.round((lows[d] + highs[d]) / 2 + (highs[d] - lows[d]) / 2 * Math.cos((h - 16) / 24 * 2 * Math.PI)));   // coldest at 4 AM
    }
    const feels = temp.map(f => hot ? wxHeatIndex(f, Math.max(24, 150 - f * 1.2)) : f), wbs = temp.map(f => hot ? Math.round(Math.min(f - 1, 62 + (f - 66) * 0.35)) : f - 4);
    return { at, off, t0, temp, feels, wbs, now: { oat: temp[0], feels: feels[0], wb: wbs[0], wind: 8 } };
  }
  const data = () => practice() ? practiceData() : L.data || null;
  const place = () => practice() ? 'Practice forecast' : L.place ? L.place.name : '';
  const get = async url => { const r = await fetch(url, { signal: AbortSignal.timeout ? AbortSignal.timeout(12000) : undefined }); if (!r.ok) throw new Error(r.status); return r.json(); };

  async function refresh(force) {
    if (!L.place || busy || embedded) return;
    if (!force && L.data && L.data.feels && Date.now() - L.data.at < WX_FRESH) return;
    busy = true;
    const p = L.place;
    try {
      const j = await get(`https://api.open-meteo.com/v1/forecast?latitude=${p.lat}&longitude=${p.lon}&current=temperature_2m,relative_humidity_2m,wet_bulb_temperature_2m,wind_speed_10m&hourly=temperature_2m,relative_humidity_2m,wet_bulb_temperature_2m&temperature_unit=fahrenheit&wind_speed_unit=mph&timeformat=unixtime&timezone=auto&forecast_days=7`);
      const temp = j.hourly.temperature_2m, c = j.current;
      if (typeof c.temperature_2m !== 'number' || !temp || temp.length < 48) throw new Error('no data');
      const rh = j.hourly.relative_humidity_2m || [], feel = (f, r) => typeof f === 'number' && typeof r === 'number' ? wxHeatIndex(f, r) : f;
      if (L.place === p) {
        L.data = { at: Date.now(), off: j.utc_offset_seconds * 1000, t0: j.hourly.time[0] * 1000, temp, feels: temp.map((f, i) => feel(f, rh[i])), wbs: j.hourly.wet_bulb_temperature_2m || [], now: { oat: Math.round(c.temperature_2m), feels: Math.round(feel(c.temperature_2m, c.relative_humidity_2m)), wb: Math.round(typeof c.wet_bulb_temperature_2m === 'number' ? c.wet_bulb_temperature_2m : c.temperature_2m), wind: Math.round(c.wind_speed_10m || 0) } };
        write(KEY, L);
      }
      failed = false;
    } catch (e) { failed = true; }
    busy = false;
    render(); follow();
  }

  /* ---------- What the forecast means ---------- */
  const local = (d, t) => new Date(t + d.off);   // read it with the UTC getters
  const DAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const hour = (d, t) => { const h = local(d, t).getUTCHours(); return (h % 12 || 12) + (h < 12 ? ' AM' : ' PM'); };
  const when = (d, t) => DAY[local(d, t).getUTCDay()] + ' ' + hour(d, t);
  // Where warm weather and high heat start here: the learner's own choice first, then the location's
  function heatLimits() {
    const bay = wxInBay(L.place), warm = L.heatFrom || (bay ? WX_BAY.warm : WX_HOT);
    return { bay, warm, high: Math.max(warm, bay ? WX_BAY.high : WX_HOT) };
  }
  const isHot = (f, feels) => f >= heatLimits().high || feels >= WX_FEELS;
  const isWarm = (f, feels) => f >= heatLimits().warm || feels >= WX_FEELS;
  function outlook(k = 'freeze', d = data()) {
    if (!d) return null;
    if (k === 'heat') return heatOutlook(d);
    const now = Date.now(), from = Math.max(0, Math.floor((now - d.t0) / 3600e3)), hrs = [];
    for (let i = from; i < d.temp.length; i++) if (typeof d.temp[i] === 'number') hrs.push({ t: d.t0 + i * 3600e3, f: d.temp[i] });
    const old = now - d.at > WX_OLD || hrs.length < 24;
    if (!hrs.length) return { old: true, stage: 'none' };
    if (!old && d.now.oat <= WX_FREEZE) hrs[0] = { t: hrs[0].t, f: Math.min(hrs[0].f, d.now.oat) };
    const low = hrs.reduce((a, b) => b.f < a.f ? b : a), first = hrs.find(h => h.f <= WX_FREEZE);
    if (!first) return { old, low, stage: low.f <= WX_NEAR ? 'near' : 'none' };
    const lead = first.t - now, hours = hrs.filter(h => h.f <= WX_FREEZE).length;
    return { old, low, first, hours, lead, stage: lead <= 3600e3 ? 'now' : lead <= 48 * 3600e3 ? 'soon' : 'ahead' };
  }
  function heatOutlook(d) {
    const now = Date.now(), from = Math.max(0, Math.floor((now - d.t0) / 3600e3)), F = d.feels || [], B = d.wbs || [], hrs = [];
    for (let i = from; i < d.temp.length; i++) if (typeof d.temp[i] === 'number') hrs.push({ t: d.t0 + i * 3600e3, f: d.temp[i], feels: typeof F[i] === 'number' ? F[i] : d.temp[i], wb: typeof B[i] === 'number' ? B[i] : -99 });
    const old = now - d.at > WX_OLD || hrs.length < 24;
    if (!hrs.length) return { old: true, stage: 'none' };
    if (!old) hrs[0] = { ...hrs[0], f: Math.max(hrs[0].f, d.now.oat), feels: Math.max(hrs[0].feels, d.now.feels || d.now.oat) };
    const top = key => hrs.reduce((a, b) => b[key] > a[key] ? b : a), high = top('f'), feels = top('feels'), wet = top('wb');
    const warm = hrs.filter(h => isWarm(h.f, h.feels)), hot = hrs.filter(h => isHot(h.f, h.feels)), first = warm[0], base = { old, high, feels, wet: wet.wb > -99 ? wet : null };
    if (!first) return { ...base, stage: high.f >= heatLimits().warm - 5 ? 'near' : 'none' };
    const lead = first.t - now, peak = hot[0] ? { first: hot[0], hours: hot.length, lead: hot[0].t - now } : null;
    return { ...base, first, hours: warm.length, lead, peak, stage: lead <= 3600e3 ? 'now' : lead <= 48 * 3600e3 ? 'soon' : 'ahead' };
  }
  // Red is only for high heat that's here. Warm weather, or high heat still to come, stays orange.
  const hotNow = o => !!o.peak && o.peak.lead <= 3600e3;
  const look = (k, o) => `${k} ${o.stage}${k === 'heat' && !hotNow(o) ? ' warm' : ''}`;
  // What a Hide covers. High heat showing up in the forecast, or arriving, brings the strip back.
  const step = o => o.stage + (o.peak ? (hotNow(o) ? '-hot' : '-high') : '');
  const lead = o => o.lead <= 3600e3 ? 'now' : o.lead < 36 * 3600e3 ? `in about ${Math.round(o.lead / 3600e3)} hours` : `in about ${Math.round(o.lead / 864e5)} days`;
  const isOn = o => !!o && ['now', 'soon', 'ahead'].includes(o.stage);
  // What's coming, soonest first. A mountain or desert week can have both.
  const active = () => ['freeze', 'heat'].map(k => ({ k, o: outlook(k) })).filter(x => isOn(x.o)).sort((a, b) => a.o.lead - b.o.lead);
  function mainKind() {
    const a = active()[0], d = data();
    return practice() || (a ? a.k : d && d.now.oat >= 65 ? 'heat' : 'freeze');
  }
  const showing = () => kind || mainKind();
  function headline(d, o) {
    if (o.high) {
      const h = Math.round(o.high.f), f = Math.round(o.feels.feels), top = `High of ${h}°F ${when(d, o.high.t)}${f >= h + 3 ? `. Feels as hot as ${f}°F` : ''}`;
      if (hotNow(o)) return `High heat is here. ${top}`;
      if (o.peak) return `${o.stage === 'now' ? 'Warm weather is here. ' : ''}High heat ${lead(o.peak)}, ${when(d, o.peak.first.t)}. ${top}`;
      return o.stage === 'now' ? `Warm weather is here. ${top}` : `Warm weather ${lead(o)}, ${when(d, o.first.t)}. ${top}`;
    }
    const low = `${Math.round(o.low.f)}°F`;
    if (o.stage === 'now') return `Freezing weather is here. Low of ${low} ${when(d, o.low.t)}`;
    return `Freezing weather ${lead(o)}, ${when(d, o.first.t)}. Low of ${low} ${when(d, o.low.t)}`;
  }

  /* ---------- Checklist ---------- */
  const store = () => practice() ? sessionStorage : localStorage;
  const pkey = () => practice() ? PREP + '-practice' : PREP;
  function prep() {
    const p = read(pkey(), {}, store());
    p.done = p.done || {}; p.mode = p.mode || {}; p.who = p.who || {};
    Object.keys(p.done).forEach(k => { if (Date.now() - p.done[k] > WX_KEEP) delete p.done[k]; });   // last month's checks don't count
    return p;
  }
  const savePrep = p => write(pkey(), p, store());
  const modeOf = (p, s) => s.down && p.mode[s.id] === 'down' ? 'down' : 'run';
  const progress = (p, s) => { const m = modeOf(p, s), n = s[m].length; return { n, done: s[m].filter((x, i) => p.done[`${s.id}.${m}.${i}`]).length }; };
  const total = (p, k) => WX_KINDS[k].systems.reduce((a, s) => { const g = progress(p, s); return { n: a.n + g.n, done: a.done + g.done, left: a.left + (g.done < g.n ? 1 : 0) }; }, { n: 0, done: 0, left: 0 });
  // The page you're on comes first
  const systems = k => { const top = WX_KINDS[k].top[WX.plant && WX.plant.page] || []; return [...WX_KINDS[k].systems].sort((a, b) => top.includes(b.id) - top.includes(a.id)); };

  /* ---------- Running the plants on it ---------- */
  const following = () => !!(WX.plant && L.place && !practice() && read(FOLLOW, {})[WX.plant.page] !== false);
  function setFollow(on) { if (!WX.plant) return; const f = read(FOLLOW, {}); f[WX.plant.page] = on; write(FOLLOW, f); }
  const clamp = v => Math.min(WX.plant.max, Math.max(WX.plant.min, v));
  function follow() {
    if (following() && L.data && !outlook('freeze', L.data).old) WX.plant.apply(clamp(L.data.now.oat), Math.min(L.data.now.wb, clamp(L.data.now.oat)));
    liveButton();
  }
  function liveButton() {
    const b = document.getElementById('wx-live');
    if (!b || !WX.plant) return;
    const on = following(), d = L.data, off = on && d && clamp(d.now.oat) !== d.now.oat;
    b.classList.toggle('on', on); b.setAttribute('aria-pressed', on);
    b.textContent = on ? (off ? `📍 Local (plant stops at ${clamp(d.now.oat)}°F)` : '📍 Local weather') : '📍 Use local weather';
    b.title = off ? `It's ${d.now.oat}°F outside. ${WX.plant.note}` : on ? 'The plant is running on your local weather. Move a slider to set your own.' : 'Run the plant on your local weather';
  }

  /* ---------- Chip and strip ---------- */
  function render() {
    if (embedded || !chip) return;
    const d = data(), on = active(), p = prep(), first = on[0];
    chip.className = 'wx-chip' + (first ? ' ' + look(first.k, first.o) : '');
    const lost = L.place && !practice() && (d ? outlook().old : failed);   // never let old weather pass for an all-clear
    chip.innerHTML = lost ? '⚠️ <span>Weather not updating</span>' : !d ? (L.place ? '📍 Weather…' : '📍 <span>Set local weather</span>') : `${first ? WX_KINDS[first.k].icon : '📍'} <b>${d.now.oat}°F</b> <span>${esc(place())}</span>`;
    chip.title = d ? 'Local weather, freeze and heat checklists' : 'Set your location for local weather, freeze and heat reminders';
    const hidden = ({ k, o }) => { const h = L[k === 'heat' ? 'hideHeat' : 'hide']; return h && h.stage === step(o) && Date.now() < h.until && !practice(); };
    const rows = on.filter(x => !hidden(x)), show = rows.length > 0, was = strip.innerHTML;
    strip.hidden = !show;
    strip.innerHTML = rows.map(({ k, o }) => { const t = total(p, k); return `<div class="wx-strip ${look(k, o)}"><span class="wx-say">${WX_KINDS[k].icon} ${practice() ? '<b class="wx-prac">PRACTICE</b> ' : ''}<b>${headline(d, o)}.</b> ${o.old ? 'This forecast is old. ' : ''}${t.left ? `${t.left} of ${WX_KINDS[k].systems.length} areas still need checking.` : 'Everything is checked.'}</span>
      <span class="wx-acts"><button onclick="WX.open('main','${k}')">${t.left ? 'What to check' : 'See the list'}</button>${practice() ? '<button onclick="WX.practice(false)">End practice</button>' : `<button onclick="WX.snooze('${k}')" title="Comes back in 12 hours, or sooner as it gets closer">Hide for now</button>`}</span></div>`; }).join('');
    if (!!was !== show || strip.offsetHeight !== render.h) { render.h = strip.offsetHeight; dispatchEvent(new Event('resize')); }   // the page fits its windows under the strip
    if (dlg && dlg.open && !dlg.contains(document.activeElement && document.activeElement.matches('input') ? document.activeElement : null)) body();
    liveButton();
  }

  /* ---------- Window ---------- */
  function days(d) {
    const by = [];
    d.temp.forEach((f, i) => { if (typeof f !== 'number') return; const t = d.t0 + i * 3600e3, k = Math.floor((t + d.off) / 864e5); const x = by.find(y => y.k === k) || (by.push({ k, t, lo: f, hi: f }), by[by.length - 1]); x.lo = Math.min(x.lo, f); x.hi = Math.max(x.hi, f); const fl = (d.feels || [])[i]; if (isHot(f, fl)) x.hot = true; else if (isWarm(f, fl)) x.warm = true; });
    return by.filter(x => x.k >= Math.floor((Date.now() + d.off) / 864e5)).slice(0, 7);
  }
  const ago = t => { const m = Math.round((Date.now() - t) / 60e3); return m < 2 ? 'just now' : m < 90 ? m + ' min ago' : Math.round(m / 60) + ' hours ago'; };
  function setupHTML() {
    return `<form onsubmit="WX.search(event)"><label for="wx-q">Your ZIP code or city</label><div class="wx-find"><input id="wx-q" name="q" autocomplete="postal-code" placeholder="60601 or Chicago" required><button class="go">Find it</button></div></form>
      <button onclick="WX.locate()">📍 Use my current location</button>
      ${msg ? `<p class="wx-msg" role="status">${esc(msg)}</p>` : ''}
      ${found ? `<div class="wx-hits">${found.map((r, i) => `<button onclick="WX.pick(${i})">${esc(r.label)}</button>`).join('')}</div>` : ''}
      <p class="wx-small">Your location is saved in this browser. It's sent only to Open-Meteo, the weather service, and rounded to about a kilometer.</p>
      ${L.place ? '<div class="wx-row2"><button onclick="WX.show(\'main\')">← Back</button><button onclick="WX.forget()">Remove my location</button></div>' : '<p class="wx-small">No location yet? <button class="wx-link" onclick="WX.practice(true)">Practice a freeze</button> or <button class="wx-link" onclick="WX.practice(\'heat\')">practice a heat wave</button></p>'}`;
  }
  function mainHTML() {
    const d = data();
    if (!d) return `<p class="wx-msg">${failed ? 'Couldn\'t reach the weather service, so there\'s no forecast and no freeze or heat reminder. Check the internet connection.' : 'Getting the weather…'}</p><div class="wx-row2"><button onclick="WX.refresh(true)">Try again</button><button onclick="WX.show('setup')">Change location</button></div>`;
    const k = showing(), K = WX_KINDS[k], hot = k === 'heat', o = outlook(k, d), p = prep(), fz = isOn(o);
    const wet = hot && o.wet ? ` Highest wet bulb: ${Math.round(o.wet.wb)}°F ${when(d, o.wet.t)}.` : '';
    const lim = heatLimits(), hrs = n => `${n} hour${n === 1 ? '' : 's'}`, span = !hot ? 'at or below freezing' : lim.warm === lim.high ? 'of high heat' : `at ${lim.warm}°F or above`;
    const verdict = fz ? `<b>${headline(d, o)}.</b> About ${hrs(o.hours)} ${span} in the next 7 days${hot && lim.warm < lim.high && o.peak ? `, ${o.peak.hours} of them high heat` : ''}.${wet}${o.old ? " This forecast is old, so check another source." : ""}${o.stage === 'ahead' ? ' It\'s a few days out, so check the forecast again before you commit people.' : ''}`
      : o.old ? '<b>This forecast is too old to trust.</b> Check another source for freezing weather or high heat.'
      : hot ? `<b>Nothing reaches ${lim.warm}°F in the next 7 days${o.stage === 'near' ? ', but it\'s close' : ''}.</b> The high is ${Math.round(o.high.f)}°F ${when(d, o.high.t)}.${wet}`
      : o.stage === 'near' ? `<b>No freeze forecast, but it's close:</b> a low of ${Math.round(o.low.f)}°F ${when(d, o.low.t)}. Roofs and open areas can run colder than the forecast.`
      : `<b>No freezing weather in the next 7 days.</b> The low is ${Math.round(o.low.f)}°F ${when(d, o.low.t)}.`;
    return `<div class="wx-now"><b>${d.now.oat}°F</b><span>Wet bulb ${d.now.wb}°F<br>Wind ${d.now.wind} mph</span><span class="wx-when">${practice() ? 'Made up for practice' : `Updated ${ago(d.at)}${failed ? '. Couldn\'t reach the weather service just now' : ''}`}</span></div>
      <div class="wx-week">${days(d).map((x, i) => `<div class="${x.hot ? 'hot' : x.warm ? 'warm' : x.lo <= WX_FREEZE ? 'cold' : ''}"><small>${i ? DAY[local(d, x.t).getUTCDay()] : 'Today'}</small><b title="High">${Math.round(x.hi)}°</b><span title="Low">${Math.round(x.lo)}°</span></div>`).join('')}</div>
      <div class="wx-seg" role="group" aria-label="Checklist">${Object.keys(WX_KINDS).map(x => `<button class="${x === k ? 'on' : ''}" aria-pressed="${x === k}" onclick="WX.kind('${x}')">${WX_KINDS[x].icon} ${WX_KINDS[x].tab}</button>`).join('')}</div>
      <p class="wx-verdict ${fz ? look(k, o) : k + ' ' + (o.old ? 'old' : o.stage)}">${verdict}</p>
      ${hot ? `<label class="wx-from">Start heat warnings at <select onchange="WX.heatFrom(+this.value)">${WX_STARTS.map(v => `<option value="${v}"${v === lim.warm ? ' selected' : ''}>${v}°F${v === (lim.bay ? WX_BAY.warm : WX_HOT) ? ' (usual here)' : ''}</option>`).join('')}</select></label>
      <p class="wx-small">${lim.bay ? 'The Bay Area isn\'t used to heat, so warnings start low. San Francisco counts any day over 85°F as extreme heat.' : 'High heat here means 95°F or more, or a day that feels like 103°F.'}</p>` : ''}
      <h3>${K.list} <small id="wx-total"></small></h3>
      <p class="wx-small">Typical checks for a plant like this one. Your site's procedure and the equipment manuals come first. Lock out before hands-on work.</p>
      <p class="wx-small">${SB_START}</p>
      <div id="wx-list">${systems(k).map(s => { const m = modeOf(p, s);
        return `<details data-sys="${s.id}"><summary><span>${s.icon} ${s.name}</span><small></small></summary>
          ${s.down ? `<div class="wx-seg" role="group" aria-label="Plan for ${s.name}"><button class="${m === 'run' ? 'on' : ''}" aria-pressed="${m === 'run'}" onclick="WX.mode('${s.id}','run')">Keep it running</button><button class="${m === 'down' ? 'on' : ''}" aria-pressed="${m === 'down'}" onclick="WX.mode('${s.id}','down')">Shut it down</button></div>` : ''}
          ${s[m].map(([what, why], i) => { const k = `${s.id}.${m}.${i}`; return `<label class="wx-item"><input type="checkbox" data-k="${k}" ${p.done[k] ? 'checked' : ''}><span>${what}${why ? `<small>${why}</small>` : ''}</span></label>`; }).join('')}
          <label class="wx-who">Assigned to <input data-who="${s.id}" maxlength="60" value="${esc(p.who[s.id] || '')}" placeholder="Name or crew"></label></details>`; }).join('')}</div>
      <div class="wx-row2"><button class="go" onclick="WX.copy(this)">📋 Copy list to send out</button><button onclick="WX.clear()">Uncheck all</button></div>
      <div class="wx-row2">${practice() ? '<button onclick="WX.practice(false)">End practice</button>' : '<button onclick="WX.show(\'setup\')">Change location</button><button onclick="WX.practice(\'' + k + '\')">' + K.demo + '</button>'}</div>
      <p class="wx-small">The reminder shows while one of these pages is open. It doesn't send texts or emails. Weather by <a href="https://open-meteo.com/" target="_blank" rel="noopener">Open-Meteo</a>. Don't rely on it alone to protect a building or a crew.</p>`;
  }
  function counts() {
    const p = prep(), k = showing(), t = total(p, k), el = dlg.querySelector('#wx-total');
    if (el) el.textContent = `${t.done} of ${t.n} done`;
    dlg.querySelectorAll('details[data-sys]').forEach(x => { const g = progress(p, WX_KINDS[k].systems.find(s => s.id === x.dataset.sys)); x.querySelector('summary small').textContent = g.done === g.n ? '✅ Done' : `${g.done} of ${g.n}`; });
  }
  function body() {
    const b = dlg.querySelector('.wx-b'), top = b.scrollTop, open = [...b.querySelectorAll('details[open]')].map(x => x.dataset.sys), had = !!b.querySelector('#wx-list') && drawn === showing();
    const setup = view === 'setup' || (!L.place && !practice());
    dlg.querySelector('.wx-t').textContent = setup ? '📍 Set your location' : `${practice() ? '🎓' : '📍'} ${place()}`;
    b.innerHTML = setup ? setupHTML() : mainHTML();
    if (!setup && b.querySelector('#wx-list')) {
      drawn = showing();
      b.querySelectorAll('details').forEach((x, i) => { x.open = had ? open.includes(x.dataset.sys) : isOn(outlook(drawn)) && i === 0; });
      counts();
    }
    b.scrollTop = top;
  }

  const api = {
    plant: null, refresh, outlook, following,
    kind(k) { kind = k; body(); const b = dlg.querySelector('.wx-seg .on'); if (b) b.focus({ preventScroll: true }); },
    open(v, k) { kind = k || null; view = v || 'main'; msg = ''; found = null; if (!dlg.open) dlg.showModal(); body(); dlg.querySelector('.wx-b').scrollTop = 0; refresh(); },
    show(v) { view = v; msg = ''; found = null; body(); dlg.querySelector('.wx-b').scrollTop = 0; },
    async search(e) {
      e.preventDefault();
      const q = new FormData(e.target).get('q').trim();
      if (q.length < 2) return;
      msg = 'Looking…'; found = null; body();
      try {
        const zip = /^\d{5}$/.test(q), j = await get(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q.replace(/,.*$/, ''))}&count=10&language=en&format=json${zip ? '&countryCode=US' : ''}`);
        const st = (q.split(',')[1] || '').trim().toLowerCase();
        let r = (j.results || []).map(x => ({ name: x.name, lat: +x.latitude.toFixed(2), lon: +x.longitude.toFixed(2), us: x.country_code === 'US', st: (x.admin1 || '').toLowerCase(), label: [x.name, x.admin1, x.country_code === 'US' ? '' : x.country].filter(Boolean).join(', ') }));
        r.sort((a, b) => b.us - a.us);
        if (st.length > 2 && r.some(x => x.st.startsWith(st))) r = r.filter(x => x.st.startsWith(st));
        found = r.slice(0, 6); msg = found.length ? 'Pick yours:' : 'Nothing found. Try a nearby city or a 5-digit ZIP code.';
      } catch (err) { msg = 'Couldn\'t reach the weather service. Check the internet connection and try again.'; }
      body();
      const i = dlg.querySelector('#wx-q'); if (i) i.value = q;
    },
    pick(i) { setPlace(found[i]); },
    locate() {
      if (!navigator.geolocation) { msg = 'This browser can\'t share a location. Type a ZIP code instead.'; body(); return; }
      msg = 'Waiting for the browser\'s permission…'; body();
      navigator.geolocation.getCurrentPosition(p => setPlace({ name: 'My location', lat: +p.coords.latitude.toFixed(2), lon: +p.coords.longitude.toFixed(2) }),
        () => { msg = 'No location shared. Type a ZIP code or city instead.'; body(); }, { timeout: 15000, maximumAge: 36e5 });
    },
    forget() { L = {}; write(KEY, L); try { localStorage.removeItem(FOLLOW); } catch (e) { /* nothing saved */ } view = 'setup'; failed = false; render(); body(); liveButton(); },
    snooze(k = 'freeze') { const o = outlook(k); L[k === 'heat' ? 'hideHeat' : 'hide'] = { stage: step(o), until: Date.now() + 12 * 3600e3 }; write(KEY, L); render(); },
    heatFrom(v) { L.heatFrom = v; delete L.hideHeat; write(KEY, L); body(); render(); const s = dlg.querySelector('.wx-from select'); if (s) s.focus({ preventScroll: true }); },
    mode(id, m) { const p = prep(); p.mode[id] = m; savePrep(p); body(); render(); const b = dlg.querySelector(`details[data-sys="${id}"] .wx-seg .on`); if (b) b.focus(); },
    clear() { const p = prep(); p.done = {}; savePrep(p); body(); render(); },
    practice(on) { kind = null; if (on) write(DEMO, on === 'heat' ? 'heat' : 'freeze', sessionStorage); else try { sessionStorage.removeItem(DEMO); sessionStorage.removeItem(PREP + '-practice'); } catch (e) { /* nothing saved */ } view = 'main'; if (!on && !L.place) dlg.close(); render(); if (dlg.open) { body(); dlg.querySelector('.wx-b').scrollTop = 0; } follow(); },
    // The plant pages' button, and what happens when a learner sets the weather by hand
    toggle() { if (practice()) { api.open(); return; } if (!L.place) { api.open('setup'); return; } setFollow(!following()); follow(); },
    manual() { if (following()) { setFollow(false); liveButton(); } },
    text() {
      const d = data(), k = showing(), o = outlook(k, d), p = prep(), out = [];
      out.push((practice() ? 'PRACTICE - NOT A REAL FORECAST\n' : '') + `${WX_KINDS[k].prep}: ${place()}`, isOn(o) ? headline(d, o) + '.' : k === 'heat' ? `Nothing in the forecast reaches ${heatLimits().warm}°F right now.` : 'No freeze in the forecast right now.', `Forecast from ${new Date(d.at).toLocaleString()}. Check it again before you go.`);
      if (k === 'heat' && o.wet) out.push(`Highest wet bulb: ${Math.round(o.wet.wb)}°F ${when(d, o.wet.t)}.`);
      systems(k).forEach(s => { const m = modeOf(p, s); out.push('', s.name.toUpperCase() + (s.down ? (m === 'down' ? ' (shut down)' : ' (keep running)') : ''), 'Assigned to: ' + (p.who[s.id] || '________')); s[m].forEach(([w], i) => out.push(`[${p.done[`${s.id}.${m}.${i}`] ? 'x' : ' '}] ${w}`)); });
      out.push('', 'Site procedure and equipment manuals come first. Lock out before hands-on work.');
      return out.join('\n');
    },
    async copy(btn) {
      let ok = true;
      try { await navigator.clipboard.writeText(api.text()); }
      catch (e) { const t = document.createElement('textarea'); t.value = api.text(); dlg.append(t); t.select(); try { ok = document.execCommand('copy'); } catch (x) { ok = false; } t.remove(); }
      btn.textContent = ok ? '✓ Copied. Paste it in a text or email' : 'Couldn\'t copy'; setTimeout(() => { btn.textContent = '📋 Copy list to send out'; }, 3000);
    }
  };
  function setPlace(p) {
    L = { place: { name: p.name, lat: p.lat, lon: p.lon } }; write(KEY, L);
    try { sessionStorage.removeItem(DEMO); } catch (e) { /* nothing saved */ }
    view = 'main'; failed = false; found = null; msg = ''; busy = false; body(); dlg.querySelector('.wx-b').scrollTop = 0; render(); refresh(true);
  }

  function start() {
    if (embedded) return;
    const css = document.createElement('style');
    css.textContent = `
.wx-chip{display:inline-flex;align-items:center;gap:6px;width:auto;margin:0;padding:7px 11px;min-height:34px;border-radius:9px;border:1px solid #5a5a6c;background:#3f3f4e;color:#fff;font:700 .76rem 'Segoe UI',Tahoma,sans-serif;cursor:pointer;white-space:nowrap;box-shadow:none}
.wx-chip span{max-width:130px;overflow:hidden;text-overflow:ellipsis}
.wx-chip.soon,.wx-chip.now{border-color:#4fc3f7;background:#01579b}
html[data-theme=light] .wx-chip{background:#eef0f4;color:#1b1d24;border-color:#c9ccd6}
html[data-theme=light] .wx-chip.soon,html[data-theme=light] .wx-chip.now{background:#01579b;color:#fff}
.wx-chip.heat.soon,html[data-theme=light] .wx-chip.heat.soon{border-color:#ffb74d;background:#a84300;color:#fff}.wx-chip.heat.now,html[data-theme=light] .wx-chip.heat.now{border-color:#ff8a80;background:#b71c1c;color:#fff}.wx-chip.heat.now.warm,html[data-theme=light] .wx-chip.heat.now.warm{border-color:#ffb74d;background:#a84300}
.wx-strips{flex:1 0 100%;display:grid;gap:5px}.wx-strips[hidden]{display:none}
.wx-strip{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px 14px;padding:7px 12px;border-radius:8px;background:#0d3c61;color:#fff;font:.82rem/1.35 'Segoe UI',Tahoma,sans-serif;box-sizing:border-box}
.wx-strip.soon{background:#01579b}.wx-strip.heat.ahead{background:#7a3d00}.wx-strip.heat.soon{background:#a84300}.wx-strip.now{background:#b71c1c}.wx-strip.heat.now.warm{background:#a84300}.wx-strip.heat button:first-child{color:#7a3d00}
.wx-say{flex:1 1 260px}.wx-acts{display:flex;gap:6px}
.wx-strip button{width:auto;margin:0;padding:6px 12px;min-height:32px;border-radius:7px;border:1px solid rgba(255,255,255,.6);background:rgba(255,255,255,.12);color:#fff;font:700 .78rem 'Segoe UI',Tahoma,sans-serif;cursor:pointer;white-space:nowrap}
.wx-strip button:first-child{background:#fff;color:#0d3c61}
.wx-prac{background:#ffca28;color:#15151d;border-radius:4px;padding:1px 6px;font-size:.7rem}
#wx-live{width:auto;margin:0}#wx-live.on{background:#1565c0;border-color:#1565c0;color:#fff}
#wx-dlg{--w-bg:#22222b;--w-2:#2e2e38;--w-t:#fff;--w-t2:#c9c9d6;--w-l:#4a4a5a;--w-b:#3f3f4e;border:0;border-radius:14px;padding:0;width:min(560px,calc(100vw - 20px));max-height:min(820px,calc(100dvh - 20px));background:var(--w-bg);color:var(--w-t);font:.86rem/1.4 'Segoe UI',Tahoma,sans-serif;box-shadow:0 20px 50px rgba(0,0,0,.55);overflow:hidden}
html[data-theme=light] #wx-dlg{--w-bg:#fff;--w-2:#f1f3f7;--w-t:#1b1d24;--w-t2:#50545f;--w-l:#c9ccd6;--w-b:#eef0f4}
#wx-dlg[open]{display:flex;flex-direction:column}#wx-dlg::backdrop{background:rgba(0,0,0,.6)}
#wx-dlg *{box-sizing:border-box}
#wx-dlg .wx-h{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 14px;background:#0d3c61;color:#fff}
#wx-dlg .wx-t{font-size:1rem;font-weight:800;margin:0;color:#fff}
#wx-dlg .wx-b{padding:14px;overflow-y:auto;overscroll-behavior:contain}
#wx-dlg button{width:auto;margin:0;padding:8px 13px;min-height:38px;border-radius:8px;border:1px solid var(--w-l);background:var(--w-b);color:var(--w-t);font:700 .82rem 'Segoe UI',Tahoma,sans-serif;cursor:pointer;display:inline-block;text-align:center;box-shadow:none}
#wx-dlg button.go,#wx-dlg .wx-seg button.on{background:#1565c0;border-color:#1565c0;color:#fff}
#wx-dlg .wx-h button{background:transparent;border-color:rgba(255,255,255,.5);color:#fff;min-width:38px}
#wx-dlg button.wx-link{padding:0;min-height:0;border:0;background:none;color:inherit;text-decoration:underline;font-size:inherit}
#wx-dlg h3{margin:14px 0 2px;font-size:.98rem;color:var(--w-t)}#wx-dlg h3 small,#wx-dlg summary small{font-weight:600;color:var(--w-t2);font-size:.76rem}
#wx-dlg p{margin:8px 0}#wx-dlg .wx-small{font-size:.76rem;color:var(--w-t2)}#wx-dlg a{color:inherit}
.wx-find{display:flex;gap:8px;margin:5px 0 10px}
#wx-dlg input:not([type=checkbox]){flex:1;min-width:0;padding:8px 10px;min-height:38px;border-radius:8px;border:1px solid var(--w-l);background:var(--w-2);color:var(--w-t);font:inherit;font-size:16px}
.wx-hits{display:grid;gap:6px}#wx-dlg .wx-hits button{text-align:left}
.wx-now{display:flex;align-items:center;gap:14px}.wx-now>b{font-size:2rem;line-height:1}.wx-now span{font-size:.78rem;color:var(--w-t2)}.wx-now .wx-when{margin-left:auto;text-align:right}
.wx-week{display:grid;grid-template-columns:repeat(7,1fr);gap:5px;margin:12px 0}
.wx-week div{display:flex;flex-direction:column;align-items:center;padding:6px 2px;border-radius:8px;background:var(--w-2);border:2px solid transparent}
.wx-week small,.wx-week span{font-size:.7rem;color:var(--w-t2)}.wx-week .cold{background:#01579b;border-color:#4fc3f7}.wx-week .cold *{color:#fff}.wx-week .hot{background:#a84300;border-color:#ffb74d}.wx-week .hot *{color:#fff}.wx-week .warm{border-color:#fb8c00}
.wx-from{display:flex;align-items:center;gap:8px;font-weight:700;font-size:.82rem}#wx-dlg .wx-from select{width:auto;min-height:34px;padding:4px 8px;border-radius:8px;border:1px solid var(--w-l);background:var(--w-2);color:var(--w-t);font:inherit}
.wx-verdict{padding:9px 12px;border-radius:8px;background:var(--w-2);border-left:4px solid #66bb6a}.wx-verdict.near,.wx-verdict.old{border-color:#ffb300}.wx-verdict.ahead,.wx-verdict.soon{border-color:#29b6f6}.wx-verdict.heat.ahead,.wx-verdict.heat.soon{border-color:#fb8c00}.wx-verdict.now{border-color:#e53935}.wx-verdict.heat.now.warm{border-color:#fb8c00}
#wx-list details{border:1px solid var(--w-l);border-radius:9px;margin:7px 0;padding:0 11px}
#wx-list summary{display:flex;justify-content:space-between;align-items:center;gap:8px;min-height:42px;cursor:pointer;font-weight:700;list-style:none}#wx-list summary::-webkit-details-marker{display:none}#wx-list summary>span::before{content:'▸ '}#wx-list details[open] summary>span::before{content:'▾ '}#wx-list summary small{white-space:nowrap}
.wx-seg{display:flex;gap:6px;margin:2px 0 6px}#wx-dlg .wx-seg button{flex:1;min-height:34px;padding:5px}
.wx-item{display:flex;gap:10px;padding:7px 0;border-top:1px solid var(--w-l);cursor:pointer}.wx-item input{width:20px;height:20px;margin:0;flex:none;accent-color:#1e88e5}.wx-item small{display:block;color:var(--w-t2);font-size:.77rem}.wx-item:has(:checked)>span{opacity:.65}
.wx-who{display:flex;align-items:center;gap:8px;padding:8px 0 11px;border-top:1px solid var(--w-l);font-size:.78rem;color:var(--w-t2);white-space:nowrap}
.wx-row2{display:flex;flex-wrap:wrap;gap:8px;margin-top:9px}#wx-dlg .wx-row2 button{flex:1 1 auto}
@media (max-width:860px){.wx-chip span{max-width:110px}.wx-acts{width:100%}.wx-acts button{flex:1}}`;
    document.head.append(css);
    chip = document.createElement('button'); chip.type = 'button'; chip.addEventListener('click', () => api.open());
    strip = document.createElement('div'); strip.className = 'wx-strips'; strip.setAttribute('role', 'status'); strip.hidden = true;
    const right = document.getElementById('top-right'), left = document.querySelector('#toolbar .tb-left');
    if (right) { right.prepend(chip); document.getElementById('topnav').append(strip); }
    else if (left) { left.append(chip); document.getElementById('toolbar').append(strip); }
    dlg = document.createElement('dialog'); dlg.id = 'wx-dlg'; dlg.setAttribute('aria-labelledby', 'wx-t');
    dlg.innerHTML = '<div class="wx-h"><h2 class="wx-t" id="wx-t"></h2><button aria-label="Close" data-close>✕</button></div><div class="wx-b"></div>';
    dlg.addEventListener('click', e => { if (e.target === dlg || e.target.closest('[data-close]')) dlg.close(); });
    dlg.addEventListener('keydown', e => e.stopPropagation());   // Escape here doesn't also act on the page
    dlg.addEventListener('change', e => {
      const p = prep(), k = e.target.dataset.k, w = e.target.dataset.who;
      if (k) { if (e.target.checked) p.done[k] = Date.now(); else delete p.done[k]; } else if (w) p.who[w] = e.target.value.trim(); else return;
      savePrep(p); counts(); render();
    });
    document.body.append(dlg);
    // Another page changed the location, fetched newer weather or ticked something
    addEventListener('storage', e => { if (e.key === KEY) { L = read(KEY, {}); render(); follow(); } else if (e.key === PREP) render(); else if (e.key === FOLLOW) follow(); });
    setInterval(() => { if (!document.hidden) { refresh(); render(); } }, 60e3);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) { refresh(); render(); } });
    render(); follow(); refresh();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
  return api;
})();
