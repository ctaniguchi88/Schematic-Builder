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
    downstream: 'With no water moving, the boiler heats up to its high limit and the burner shuts off.' }
};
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
function sbForget(id) {
  const all = sbLoad();
  delete all[id];
  try { localStorage.setItem(SB_KEY, JSON.stringify(all)); } catch (e) { /* ignore */ }
}
const sbCabinetUrl = id => 'index.html?equip=' + id;
const sbEquipFor = (plant, drive) => Object.keys(SB_EQUIPMENT).find(k => SB_EQUIPMENT[k].plant === plant && SB_EQUIPMENT[k].drive === drive);
