/* © 2026 Carlo Taniguchi. All rights reserved. See LICENSE. */
/* =====================================================================
   EQUIPMENT AND THE CABINETS THAT RUN THEM
   Shared by the cabinet trainer and the chiller and boiler pages.

   Every piece of mechanical equipment with a motor gets an entry here.
   Its cabinet opens at index.html?equip=<id>, wired to run that motor,
   and the plant page reads the cabinet's state, so a disconnect switched
   off in the cabinet stops the pump on the plant page.

   To add equipment: add an entry here, give its plant page a drive with
   the same id in its DRIVE list (with equip: '<id>'), and it gets a
   cabinet, a link both ways and the start checklist with no other code.

   The two pages share their state through the browser's localStorage,
   under the key in SB_KEY.
   ===================================================================== */
const SB_EQUIPMENT = {
  chwp: { name: 'Chilled water pump', short: 'CHWP', plant: 'chiller', page: 'chiller.html', plantName: 'chiller plant', drive: 'chwPump', tag: 'VFD-1',
    hp: 15, fla: 21, rpm: 1770, minHz: 20, label: 'CHW PUMP 15HP',
    proves: 'chilled water flow (flow switch FS-1)',
    downstream: 'The chiller won\'t start until FS-1 proves chilled water flow, so this pump has to run first.' },
  cwp: { name: 'Condenser water pump', short: 'CWP', plant: 'chiller', page: 'chiller.html', plantName: 'chiller plant', drive: 'cwPump', tag: 'VFD-2',
    hp: 20, fla: 27, rpm: 1770, minHz: 20, label: 'CW PUMP 20HP',
    proves: 'condenser water flow (flow switch FS-2)',
    downstream: 'Without condenser water flow the chiller trips on high pressure, so this pump runs whenever the chiller does.' },
  ctfan: { name: 'Cooling tower fan', short: 'CT FAN', plant: 'chiller', page: 'chiller.html', plantName: 'chiller plant', drive: 'fan', tag: 'VFD-3',
    hp: 10, fla: 14, rpm: 1760, minHz: 15, label: 'TOWER FAN 10HP',
    proves: 'cool condenser water back to the chiller',
    downstream: 'If the fan won\'t run, the tower water gets warmer and the chiller\'s head pressure climbs.' },
  blower: { name: 'Burner blower', short: 'BLOWER', plant: 'boiler', page: 'boiler.html', plantName: 'boiler', drive: 'blower', tag: 'VFD-1',
    hp: 3, fla: 4.8, rpm: 3450, minHz: 20, label: 'BURNER BLOWER 3HP',
    proves: 'combustion air (the air proving switch)',
    downstream: 'The flame safeguard won\'t light the burner until the air proving switch sees the blower\'s air.' },
  hwp: { name: 'Hot water pump', short: 'HWP', plant: 'boiler', page: 'boiler.html', plantName: 'boiler', drive: 'pump', tag: 'VFD-2',
    hp: 7.5, fla: 11, rpm: 1760, minHz: 20, label: 'HW PUMP 7.5HP',
    proves: 'hot water flow through the boiler',
    downstream: 'The burner won\'t fire until the flow switch at the boiler proves water is moving.' },
  ahufan: { name: 'AHU-1 supply fan', short: 'AHU-1', plant: 'building', page: 'building.html', plantName: 'building', drive: 'sf1', tag: 'VFD-1',
    hp: 5, fla: 7.6, rpm: 1750, minHz: 20, label: 'AHU-1 FAN 5HP',
    proves: 'duct pressure for the VAV boxes',
    downstream: 'Without this fan the cold room and the warm room get no air, whatever their VAV boxes do.' },
  labsf: { name: 'Lab supply fan', short: 'AHU-2', plant: 'building', page: 'building.html', plantName: 'building', drive: 'sf2', tag: 'VFD-2',
    hp: 5, fla: 7.6, rpm: 1750, minHz: 20, label: 'LAB SUPPLY 5HP',
    proves: 'fresh air to the lab',
    downstream: 'Without this fan the exhaust pulls the lab too negative, and its doors can get hard to open.' },
  labef: { name: 'Lab exhaust fan', short: 'EF-1', plant: 'building', page: 'building.html', plantName: 'building', drive: 'ef1', tag: 'VFD-3',
    hp: 5, fla: 7.6, rpm: 1750, minHz: 20, label: 'LAB EXHAUST 5HP',
    proves: 'exhaust airflow through the fume hoods',
    downstream: 'Without this fan the fume hoods capture nothing. Warn the lab and stop hood work before you switch it off. No safety switch may stop it by itself: low airflow sounds an alarm instead.' }
};
const SB_ICON = { chiller: '❄️', boiler: '🔥', building: '🏢' };
const SB_KEY = 'sb-equipment';
function sbLoad() { try { return JSON.parse(localStorage.getItem(SB_KEY)) || {}; } catch (e) { return {}; } }
function sbGet(id) { return sbLoad()[id] || {}; }
function sbSave(id, patch) {
  const all = sbLoad();
  const before = JSON.stringify(all[id] || {});
  all[id] = Object.assign({}, all[id], patch);
  // write only when something changed, so two open pages don't keep waking each other up
  if (JSON.stringify(all[id]) !== before) {
    try { localStorage.setItem(SB_KEY, JSON.stringify(all)); } catch (e) { /* private browsing: the link just doesn't persist */ }
  }
  return all[id];
}
// Goes with every list of things to check
const SB_START = '<b>Start with these.</b> They\'re the common causes. Real equipment can have other problems this trainer doesn\'t show, so keep testing until you find the cause.';
// Cabinets with a start timer, TR1, and its usual delay in seconds
const SB_TIMER = { ahufan: 10, labsf: 10 };
// When that timer started counting. The cabinet and the plant page share it, so both show the same count.
// It's saved once per start and cleared when the start command drops.
function sbTimerAt(id, sec) { const at = sbGet(id).tdrAt || 0, gone = Date.now() - at; return at && gone >= 0 && gone < sec * 1000 ? at : 0; }
function sbTimerStart(id, sec) { let at = sbTimerAt(id, sec); if (!at) { at = Date.now(); sbSave(id, { tdrAt: at }); } return at; }
function sbTimerClear(id) { if (sbGet(id).tdrAt) sbSave(id, { tdrAt: 0 }); }
// A drive's HAND, OFF or AUTO pressed on a plant page. OFF also resets the drive's fault. Its cabinet may not
// be open to do that itself, so clear here what the keypad clears. An open cabinet checks again and saves what it finds.
function sbDriveMode(id, mode, handHz) {
  const c = sbGet(id).cab, patch = { mode, handHz };
  if (c && !c.ok && (mode === 'OFF' ? /^The drive tripped on /.test(c.why) : c.why === 'The drive is in OFF')) patch.cab = Object.assign({}, c, { ok: true, why: '' });
  return sbSave(id, patch);
}
// True when a change to the saved state was someone pressing OFF on this drive from another page
function sbOffPressed(ev, id) {
  const at = t => { try { return (JSON.parse(t) || {})[id] || {}; } catch (e) { return {}; } };
  const was = at(ev.oldValue), now = at(ev.newValue);
  return now.mode === 'OFF' && (was.mode !== 'OFF' || !!(was.cab && !was.cab.ok && now.cab && now.cab.ok));
}
function sbForget(id) {
  const all = sbLoad();
  delete all[id];
  try { localStorage.setItem(SB_KEY, JSON.stringify(all)); } catch (e) { /* ignore */ }
}
// How each plant's water is doing, for the building page: { run, t, why }. It has its own key, so it never wakes the cabinets.
// A page saves only when its own value changes, so two open plant pages don't keep overwriting each other.
const SB_WATER = 'sb-water', sbWaterMine = {};
function sbWaterAll() { try { return JSON.parse(localStorage.getItem(SB_WATER)) || {}; } catch (e) { return {}; } }
const sbWater = plant => sbWaterAll()[plant] || {};
function sbWaterSave(plant, v) {
  const key = JSON.stringify(v);
  if (sbWaterMine[plant] === key) return;
  sbWaterMine[plant] = key;
  try { localStorage.setItem(SB_WATER, JSON.stringify(Object.assign(sbWaterAll(), { [plant]: v }))); } catch (e) { /* private browsing */ }
}
const sbCabinetUrl = id => 'index.html?equip=' + id;
const sbEquipFor = (plant, drive) => Object.keys(SB_EQUIPMENT).find(k => SB_EQUIPMENT[k].plant === plant && SB_EQUIPMENT[k].drive === drive);

/* =====================================================================
   DRIVE PARAMETERS
   Numbered and named the way ABB numbers them on its ACH580 HVAC drive
   (and the ACS580 family it shares its parameter layout with), so the
   numbers here match what you'd scroll to on a real keypad. Defaults are
   this trainer's typical start-up values, not ABB's factory defaults.
   Every drive keeps its own settings, shared by its cabinet and its
   plant page. They change how the simulated drive runs.
   ===================================================================== */
const SB_PARAM_GROUPS = [
  ['99', 'Motor data', 'Copied from the motor nameplate at start-up.'],
  ['30', 'Limits', 'The slowest and fastest the drive will run the motor.'],
  ['23', 'Ramps', 'How fast the drive speeds the motor up and slows it down.'],
  ['21', 'Start/stop mode', 'What the drive does when the run command goes away.'],
  ['28', 'Frequency reference', 'Where the speed command comes from in AUTO, and speeds to skip.'],
  ['12', 'Analog input AI1', 'The BMS speed signal wired to AI1.'],
  ['31', 'Fault functions', 'Whether the drive restarts by itself after a fault.']
];
const SB_PARAMS = [
  { id: '99.06', name: 'Motor nominal current', unit: 'A', min: 0.5, max: 200, step: 0.1, def: e => e.fla,
    help: 'The nameplate full load amps. The drive\'s motor overload protection works from this, so set it to the nameplate, never higher. The default here is a typical code table value, so use the real nameplate on the job.' },
  { id: '99.07', name: 'Motor nominal voltage', unit: 'V', min: 200, max: 600, step: 1, def: () => 460,
    help: 'The nameplate voltage. The drive gives the motor this voltage at its nominal frequency, and less at lower speeds.' },
  { id: '99.08', name: 'Motor nominal frequency', unit: 'Hz', min: 50, max: 60, step: 10, def: () => 60,
    help: '60 Hz for a North American motor.' },
  { id: '99.09', name: 'Motor nominal speed', unit: 'rpm', min: 500, max: 3600, step: 5, def: e => e.rpm,
    help: 'The nameplate speed at full load. The keypad\'s speed reading is worked out from it.' },
  { id: '99.10', name: 'Motor nominal power', unit: 'hp', min: 0.5, max: 500, step: 0.5, def: e => e.hp,
    help: 'The nameplate horsepower.' },
  { id: '30.13', name: 'Minimum frequency', unit: 'Hz', min: 0, max: 60, step: 1, def: e => e.minHz,
    help: 'The drive never runs slower than this. Pumps need enough speed to prove flow, and motors cooled by their own fan run hot when they\'re too slow.' },
  { id: '30.14', name: 'Maximum frequency', unit: 'Hz', min: 10, max: 66, step: 1, def: () => 60,
    help: 'The drive never runs faster than this. Above 60 Hz a pump or fan needs more power than its motor is rated for.' },
  { id: '23.12', name: 'Acceleration time 1', unit: 's', min: 1, max: 300, step: 1, def: () => 30,
    help: 'Seconds to ramp from 0 up to maximum. A gentle ramp keeps the start current low and avoids water hammer.' },
  { id: '23.13', name: 'Deceleration time 1', unit: 's', min: 1, max: 300, step: 1, def: () => 30,
    help: 'Seconds to ramp from maximum down to 0. Too short on a big fan and the drive trips on high DC bus voltage.' },
  { id: '21.03', name: 'Stop mode', opts: ['Coast', 'Ramp'], def: () => 'Coast',
    help: 'Coast cuts the output and lets the motor spin down by itself. Ramp slows it on the deceleration time, which is gentler on a pump\'s piping.' },
  { id: '28.11', name: 'Ext1 frequency ref1', opts: ['AI1 scaled', 'EFB ref1'], def: () => 'AI1 scaled',
    help: 'AI1 is a wired 0-10V or 4-20mA signal from the BMS. EFB ref1 is the speed sent over the drive\'s built-in fieldbus, such as BACnet MS/TP.' },
  { id: '28.51', name: 'Critical frequency function', opts: ['Disabled', 'Enabled'], def: () => 'Disabled',
    help: 'Skips a band of speeds where the equipment vibrates, such as a tower fan\'s resonance. The drive passes through the band but won\'t stay in it.' },
  { id: '28.52', name: 'Critical frequency 1 low', unit: 'Hz', min: 0, max: 66, step: 1, def: () => 0, help: 'Bottom of the band to skip.' },
  { id: '28.53', name: 'Critical frequency 1 high', unit: 'Hz', min: 0, max: 66, step: 1, def: () => 0, help: 'Top of the band to skip.' },
  { id: '12.15', name: 'AI1 unit selection', opts: ['V', 'mA'], def: () => 'V',
    help: 'Match the BMS output: volts for 0-10V, mA for 4-20mA. The switch on the drive\'s control board has to match too.' },
  { id: '12.17', name: 'AI1 min', unit: 'V or mA', min: 0, max: 20, step: 0.5, def: () => 0,
    help: 'The signal that means minimum speed: 0 V, or 4 mA for a 4-20mA loop. With 4 mA, a broken wire reads as 0 mA and the drive can tell.' },
  { id: '12.18', name: 'AI1 max', unit: 'V or mA', min: 1, max: 20, step: 0.5, def: () => 10,
    help: 'The signal that means maximum speed: 10 V, or 20 mA.' },
  { id: '31.12', name: 'Autoreset selection', opts: ['None', 'All faults'], def: () => 'None',
    help: 'Which faults the drive resets by itself. Be careful: with autoreset on, equipment can restart without anyone at the drive.' },
  { id: '31.14', name: 'Number of trials', unit: '', min: 0, max: 5, step: 1, def: () => 0,
    help: 'How many times the drive resets itself before it stays faulted and waits for a person.' },
  { id: '31.16', name: 'Delay time', unit: 's', min: 0, max: 120, step: 1, def: () => 0,
    help: 'Seconds the drive waits after the cause clears before it resets itself.' }
];
const sbParamDefaults = e => Object.fromEntries(SB_PARAMS.map(p => [p.id, p.def(e)]));
// A drive's settings: what was saved for it, over the defaults for its motor
function sbParams(id, e) {
  e = e || SB_EQUIPMENT[id] || {};
  return Object.assign(sbParamDefaults(e), (id && sbGet(id).params) || {});
}
function sbSetParam(id, pid, v) { const params = Object.assign({}, sbGet(id).params, { [pid]: v }); return sbSave(id, { params }); }
// The speed the drive actually runs at for a request, after its limits and skip band
function sbLimitHz(P, hz) {
  if (!(hz > 0)) return 0;
  hz = Math.min(P['30.14'], Math.max(P['30.13'], hz));
  const lo = P['28.52'], hi = P['28.53'];
  if (P['28.51'] === 'Enabled' && hi > lo && hz > lo && hz < hi) hz = hz < (lo + hi) / 2 ? lo : hi;
  return hz;
}
// What the BMS is sending for a speed, as the drive sees it
function sbRefText(P, hz) {
  if (P['28.11'] === 'EFB ref1') return `BACnet ${Math.round(hz / P['30.14'] * 100)}%`;
  const u = P['12.15'], lo = P['12.17'], hi = P['12.18'];
  return `AI1 ${(lo + (hi - lo) * Math.min(1, hz / P['30.14'])).toFixed(1)} ${u}`;
}
// True when the motor's current is past what 99.06 says it can carry
const sbOverloaded = (P, amps) => amps > P['99.06'] * 1.1;

/* The light and dark switch, used for each page's theme and for the parameter window.
   Click it, or slide it left for light and right for dark. pick(light) runs when someone
   uses it; the function it returns shows a setting without picking it. */
function sbThemeSwitch(sw, pick) {
  if (!document.getElementById('sb-sw-css')) {
    const st = document.createElement('style'); st.id = 'sb-sw-css';
    st.textContent = `button.sb-sw,button.sb-sw:hover{position:relative;display:block;flex:0 0 auto;box-sizing:border-box;width:124px!important;height:32px;min-height:0;margin:0;padding:0;border-radius:16px;cursor:pointer;touch-action:pan-y;border:1px solid #6d6d80;background:#1b1b23;filter:none}
button.sb-sw span{position:absolute;top:2px;bottom:2px;left:2px;width:74px;display:flex;align-items:center;justify-content:center;border-radius:14px;background:#1565c0;color:#fff;font-size:.76rem;font-weight:800;transform:translateX(44px);transition:transform .2s ease-out}
button.sb-sw span::after{content:'🌙 Dark'}
button.sb-sw.lt,button.sb-sw.lt:hover{border-color:#8a8f99;background:#dfe3ea}
button.sb-sw.lt span{transform:none;background:#ffb300;color:#1b1b1b}
button.sb-sw.lt span::after{content:'☀️ Light'}
@media (max-width:860px){.toolbar-actions button.sb-sw{width:102px!important}.toolbar-actions button.sb-sw span{width:56px;transform:translateX(40px)}.toolbar-actions button.sb-sw.lt span{transform:none}.toolbar-actions button.sb-sw span::after{content:'Dark'}.toolbar-actions button.sb-sw.lt span::after{content:'Light'}}
@media (prefers-reduced-motion:reduce){button.sb-sw span{transition:none}}`;
    document.head.appendChild(st);
  }
  sw.classList.add('sb-sw'); sw.innerHTML = '<span></span>'; sw.title = 'Slide or click: light or dark';
  sw.setAttribute('role', 'switch'); if (!sw.hasAttribute('aria-label')) sw.setAttribute('aria-label', 'Dark mode');
  const show = light => { sw.classList.toggle('lt', light); sw.setAttribute('aria-checked', !light); };
  const use = light => { show(light); pick(light); };
  let x0 = null, slid = false;
  sw.addEventListener('pointerdown', ev => { x0 = ev.clientX; slid = false; sw.setPointerCapture(ev.pointerId); });
  sw.addEventListener('pointerup', ev => { const dx = x0 === null ? 0 : ev.clientX - x0; x0 = null; slid = Math.abs(dx) > 10; if (slid) use(dx < 0); });
  sw.addEventListener('click', () => { if (slid) slid = false; else use(!sw.classList.contains('lt')); });
  return show;
}

// The parameter window has its own light or dark setting, apart from the page's. Until one is picked it matches the page.
let sbPmTheme = null;
try { sbPmTheme = localStorage.getItem('sb-params-theme'); } catch (e) { /* private browsing */ }

// The parameter menu, the same on the cabinet and the plant pages
function sbParamMenu(id, opts) {
  const e = opts.equip || SB_EQUIPMENT[id] || {};
  let host = document.getElementById('sb-params');
  if (!host) {
    host = document.createElement('div'); host.id = 'sb-params';
    host.addEventListener('click', ev => { if (ev.target === host) sbParamClose(); });
    document.body.appendChild(host);
    const st = document.createElement('style');
    // Dark unless the window has the lt class
    st.textContent = `#sb-params{--pm-bg:#2e2e38;--pm-in:#1b1b23;--pm-btn:#3f3f4e;--pm-line:#4a4a5a;--pm-edge:#6d6d80;--pm-text:#fff;--pm-soft:#c4c4d2;--pm-id:#82b7ff;--pm-chg:#ffb74d;color-scheme:dark}
#sb-params.lt{--pm-bg:#fff;--pm-in:#fff;--pm-btn:#eceff1;--pm-line:#ddd;--pm-edge:#bbb;--pm-text:#1b1b1b;--pm-soft:#555;--pm-id:#1565c0;--pm-chg:#bf4600;color-scheme:light}
#sb-params{display:none;position:fixed;inset:0;z-index:96;background:rgba(0,0,0,.55);align-items:center;justify-content:center;padding:12px}
#sb-params.show{display:flex}
#sb-params .pm{background:var(--pm-bg);color:var(--pm-text);border-radius:12px;width:100%;max-width:560px;max-height:88vh;display:flex;flex-direction:column;box-shadow:0 20px 50px rgba(0,0,0,.5);font-family:inherit}
#sb-params .pm-h{padding:12px 14px 8px;border-bottom:1px solid var(--pm-line)}
#sb-params .pm-h b{font-size:.95rem}#sb-params .pm-h div{font-size:.72rem;color:var(--pm-soft);margin-top:3px;line-height:1.35}
#sb-params .pm-t{float:right;margin:-3px 0 6px 10px}
#sb-params .pm-b{overflow-y:auto;padding:4px 14px 10px}
#sb-params h4{margin:12px 0 2px;font-size:.74rem;text-transform:uppercase;letter-spacing:.04em;color:var(--pm-text)}
#sb-params h4 small{text-transform:none;letter-spacing:0;font-weight:400;color:var(--pm-soft);margin-left:6px}
#sb-params .pr{display:grid;grid-template-columns:52px 1fr 120px;gap:2px 8px;align-items:center;padding:6px 0;border-bottom:1px dashed var(--pm-line)}
#sb-params .pr code{font-weight:800;font-size:.78rem;color:var(--pm-id)}
#sb-params .pr span{font-size:.78rem;font-weight:700}
#sb-params .pr.chg span::after{content:' • changed';color:var(--pm-chg);font-weight:700;font-size:.68rem}
#sb-params .pr input,#sb-params .pr select{width:100%;padding:5px 6px;font-size:.8rem;border:1px solid var(--pm-edge);border-radius:6px;background:var(--pm-in);color:var(--pm-text)}
#sb-params .pr p{grid-column:2/4;margin:0;font-size:.7rem;color:var(--pm-soft);line-height:1.35}
#sb-params .pm-f{display:flex;gap:8px;padding:10px 14px;border-top:1px solid var(--pm-line)}
#sb-params .pm-f button{flex:1;margin:0;justify-content:center;padding:9px;border-radius:8px;font-weight:800;cursor:pointer;border:1px solid var(--pm-edge);background:var(--pm-btn);color:var(--pm-text)}
#sb-params .pm-f button.go{background:#1565c0;color:#fff;border-color:#1565c0}
@media (max-width:520px){#sb-params{padding:0;align-items:flex-end}#sb-params .pm{max-height:92vh;border-radius:12px 12px 0 0}#sb-params .pr{grid-template-columns:46px 1fr 104px}}`;
    document.head.appendChild(st);
    document.addEventListener('keydown', ev => { if (ev.key === 'Escape' && host.classList.contains('show')) host.classList.remove('show'); });
  }
  const P = sbParams(id, e), D = sbParamDefaults(e);
  const field = p => p.opts
    ? `<select data-p="${p.id}">${p.opts.map(o => `<option${P[p.id] === o ? ' selected' : ''}>${o}</option>`).join('')}</select>`
    : `<input type="number" data-p="${p.id}" min="${p.min}" max="${p.max}" step="${p.step}" value="${P[p.id]}" inputmode="decimal">`;
  host.innerHTML = `<div class="pm" role="dialog" aria-modal="true" aria-label="Drive parameters">
    <div class="pm-h"><button class="pm-t" aria-label="Dark mode for this window"></button><b>⚙️ ${opts.title} parameters</b><div>Numbered the way ABB numbers them on its ACH580 HVAC drives. Changes take effect right away. Try setting 99.06 below the nameplate, or 30.13 too low for the pump's flow switch or the blower's air switch.</div></div>
    <div class="pm-b">${SB_PARAM_GROUPS.map(([g, name, about]) => `<h4>${g} ${name}<small>${about}</small></h4>` +
      SB_PARAMS.filter(p => p.id.startsWith(g + '.')).map(p => `<div class="pr${P[p.id] !== D[p.id] ? ' chg' : ''}" data-row="${p.id}"><code>${p.id}</code><span>${p.name}${p.unit ? ` (${p.unit})` : ''}</span>${field(p)}<p>${p.help}</p></div>`).join('')).join('')}</div>
    <div class="pm-f"><button onclick="sbParamReset()">↺ Back to defaults</button><button class="go" onclick="sbParamClose()">Done</button></div></div>`;
  const look = light => host.classList.toggle('lt', light);
  const show = sbThemeSwitch(host.querySelector('.pm-t'), light => { sbPmTheme = light ? 'light' : 'dark'; try { localStorage.setItem('sb-params-theme', sbPmTheme); } catch (e) { /* private browsing */ } look(light); });
  const lightNow = (sbPmTheme || document.documentElement.dataset.theme) === 'light';
  look(lightNow); show(lightNow);
  host.classList.add('show');
  window.sbParamClose = () => host.classList.remove('show');
  window.sbParamReset = () => { sbSave(id, { params: {} }); opts.onChange(); sbParamMenu(id, opts); };
  host.querySelectorAll('[data-p]').forEach(el => el.addEventListener('change', () => {
    const p = SB_PARAMS.find(x => x.id === el.dataset.p);
    let v = p.opts ? el.value : Math.min(p.max, Math.max(p.min, +el.value || 0));
    if (!p.opts) { v = Math.round(v / p.step) * p.step; v = +v.toFixed(2); el.value = v; }
    const cur = Object.assign(sbParams(id, e), { [p.id]: v });
    // keep pairs in order: minimum below maximum, low below high
    if (p.id === '30.13' && v >= cur['30.14']) { v = cur['30.14'] - 1; el.value = v; }
    if (p.id === '30.14' && v <= cur['30.13']) { v = cur['30.13'] + 1; el.value = v; }
    if (p.id === '12.18' && v <= cur['12.17']) { v = cur['12.17'] + 1; el.value = v; }
    if (p.id === '12.15') { const ma = v === 'mA'; sbSetParam(id, '12.17', ma ? 4 : 0); sbSetParam(id, '12.18', ma ? 20 : 10); }
    sbSetParam(id, p.id, v);
    opts.onChange();
    if (p.id === '12.15') { sbParamMenu(id, opts); return; }
    el.closest('.pr').classList.toggle('chg', sbParams(id, e)[p.id] !== D[p.id]);
  }));
  const first = host.querySelector('[data-p]'); if (first && first.focus) first.focus();
}
