# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

An interactive HVAC/electrical trainer: a 480V control cabinet with a multimeter, plus chiller and boiler plant pages whose motors are run by those cabinets. `README.md` describes every feature from the learner's side.

## Running

Plain HTML, CSS and JavaScript. There is no build step, package manager or linter. The saved checks are in `checks/`. Open a page directly, or serve the folder:

```bash
python3 -m http.server 8000
```

The site is published on GitHub Pages, so keep paths relative.

Run the saved checks before every merge: serve the folder and open `/checks/?run=all`. It takes about 40 seconds and prints what failed. The parts run side by side on their own `*.localhost` addresses, so saved work is left alone. Every bug found in a review or in use gets a check there, so it can't come back.

To check a change, drive the pages in a browser. The plant pages expose hooks for this on `window`: `_S`, `_DRIVE`, `_W` (weather), `_LIVE`, `_vfdRead`, `_ALARMS`, `settle(seconds)` (run the plant ahead), `_plant()` and `_DYN` (chiller) or `_sim()` and `_dyn()` (boiler). `index.html` runs at top-level script scope, so `S`, `solved`, `refresh()`, `loadCabinet()` etc. can be used directly from the console.

## Architecture

Classic scripts, no modules, so load order matters: `equipment.js`, then `live.js` and `windows.js` (plant pages only), then `forecast.js`, then the page's inline script. Names in the shared files are globals. The plant pages wrap their script in a `{ }` block, so their `const`s aren't global; anything needed outside goes in the `Object.assign(window, …)` near the end.

- `index.html`: the cabinet, meter, lessons and wiring mode.
- `chiller.html`, `boiler.html`: plant simulations.
- `building.html`: a cold room, a warm room and an open lab, with their air handlers, VAV boxes and lab exhaust. It's built like the plant pages (`sim()` is exposed as `_bldg()`, and `_ROOMS`, `_dyn()` and `_water()` help with checks). 
- `equipment.js`: `SB_EQUIPMENT`, drive parameters (`SB_PARAMS`, ABB ACH580 numbering) and their menu, and the shared `localStorage` helpers.
- `live.js`: easing readings, the weather panel, tooltip placement and the embedded cabinet frame.
- `windows.js`: `sbWindows()`, the movable windows on the plant pages.
- `forecast.js`: `WX`, the local weather, freeze and heat strips, and checklists (`WX_KINDS`) on every page. A plant page sets `WX.plant` in `weatherBar()` and calls `WX.manual()` when the learner sets the weather. Nothing shows in an embedded cabinet. `WX.practice('freeze')` and `WX.practice('heat')` try it with made-up weather. Heat limits depend on the location: `heatLimits()` starts at 75°F in the Bay Area (the owner's choice) and 95°F elsewhere. Old or missing weather must never look like an all-clear.

### Cabinet (`index.html`)

Messages about something the learner did go through `showNote()`, which holds them until the next action.

Handlers change the state object `S`, then call `refresh()`, which rebuilds everything: `buildWires()` → `solve()` → render → meter evaluation.

- `PARTS` defines each part's slot, terminals (`lugs`), clickable zones and SVG `draw(S)`. Terminals are addressed as `part.pin`, such as `mccb.T1`; `feed.*` is the incoming feeder.
- `buildWires()` derives the wiring from the installed parts (`S.present`). It is also the answer key for "Wire it yourself", where `wires` holds only what the learner has landed (`WM.placed`).
- `solve()` joins terminals into nets with union-find, assigns AC phasors and DC volts, and iterates because the coil and PLC states feed back into the nets. Loads backfeed open sides on purpose, so a meter across an open fuse reads voltage. Meter readings come from `solved`, never from hard-coded values.
- A new part needs a `PARTS` entry, its wires in `buildWires()`, any internal switching in `buildNets()`, and its text in `PART_INFO`. The starter and VFD share one slot and exclude each other.
- Hands-on work (fuses, parts, wires) goes through `handsOn()`, which stops it while the disconnect is ON. Send any new hands-on action through it. Handles, selectors and keypads don't need it, and lessons keep their own rules.
- Every plant cabinet has a door (`showFront()`, `drawDoor()`). The HAND-OFF-AUTO switch is `S.vfd.mode`, and the solver works out what it powers through strip `door` (TB-D), so in these cabinets HAND needs control power and CR1 too. `cab.handCmd` tells the plant pages. `TIMED` cabinets have start timer `tr1`. The plant pages time the same delay in `startWait()`, with the default in `SB_TIMER`. Both read one shared start time, `tdrAt` (`sbTimerStart()`), written once per start. A count in progress is `starting(d)`, a normal start and never a fault. `cab.runCmd` is false only for a real wiring, power or BMS cause, never because the plant is asking for 0 Hz. RESET on the door is shared as `resets`.
- Every plant cabinet has control relays, and `SAFETIES` says which safety switch each one has (`none` for the lab exhaust fan, which has no CR3). A cabinet the learner builds gets relays one part at a time: `syncOwnRelays()` turns `S.relayed` on with the first of `RELAY_PARTS` and off with the last, `S.timed` follows TR1, `ownMissing()` lists what it still needs, and `OWN_SAFETY` is its switch. The relays need the VFD, so `showPartCard()` explains that in a starter cabinet. `drawDoor()` has three doors: relay, starter and blank. Inside the code the switch is always the part `hps`. `setRelays()` swaps in the extra drive and BMS terminals and the shorter ground bus, so call it with the cabinet empty, or through `syncOwnRelays()`, which redraws those parts. `S.rlyOk` and `S.hpsOk` are saved in `panel`.
- Clicking a wire follows it: `S.trace` holds its two terminals (`wireKey()`), and `drawWires()` dims the rest. `wireNote()` explains it, so a new wire in `buildWires()` needs its text there. It is off in clamp mode and in Wire it yourself.
- `LESSONS` steps advance when their `tick` passes; `globalDangers()` raises the safety mistakes defined in `CONSEQ`.

### Plant pages

`step(dt)` moves the plant forward in time and keeps its state in `DYN` (temperatures, flows, trips). `plant()` (chiller) or `sim()` (boiler) turns that into status and readings, and `draw()` rebuilds the SVG and panels. Between redraws `simTick()` updates the numbers wrapped in `lv()`/`lvt()`. `alarmDefs()` lists the alarms. `withAlarm()` keeps the status line from saying all is well while one is active. A trip stays latched until `resetBlock()` returns nothing and the learner resets it, and `keepTrip()` holds it in `sessionStorage` through a refresh. On the chiller, AUTO pumps and the fan run only while `calls(id)` is true: the call drops `POST_RUN` seconds after the chiller stops, at once for a pump whose lost flow caused the trip, and never for the chilled water pump on a freeze trip. So `resetBlock()` checks whether the pump is able to run, not whether flow is proven. Reset sits on the drawing (`showReset()`), never in the alarm list.

### How cabinets and plants connect

All state passes through the `localStorage` key `sb-equipment`, keyed by equipment id; always go through `sbGet`/`sbSave`. The plant pages embed the cabinet as an iframe at `index.html?equip=<id>&embed=1`, and changes in either direction arrive as `storage` events.

- The cabinet writes `panel` (switches and fuses) and `cab` (whether the motor can run, and why not, from `equipChecklist()`).
- The plant writes `autoHz` and `plant` status.
- Both write `mode` and `handHz`; `params` holds the drive's settings.

`sbSave` writes only when something changed. That keeps two open pages from waking each other in a loop, so don't save values that differ on every call, such as timestamps.

Two plant pages can be open at once and disagree, since trips, the chiller's ON/OFF and the burner aren't shared. `shareWithCabinets()` therefore writes only what its own page changed, and the `storage` handler redraws only when `cabInputs()` changed. Without both, the pages overwrite each other endlessly and redraw so fast that clicks never land. Test plant page changes with two tabs open.

To add equipment, add an `SB_EQUIPMENT` entry and a drive in that page's `DRIVE` with a matching `equip` id, and include it in `drives()`.

The chiller and boiler pages also save how their water is doing with `sbWaterSave()`, under the separate key `sb-water` so it never wakes the cabinets. The building page reads it in `readPlants()`, along with the pumps' cabinets, and never writes back to the plants.

On the building page, a trip and the safety switch in that fan's cabinet are the same thing. `TRIPS` there ties each trip to its cabinet, and `syncSwitches()` keeps `panel.hpsOk` and the trip matched both ways. Its names must match the ones in `SAFETIES`.

### Duplicated code to keep in sync

- The "VARIABLE FREQUENCY DRIVES" section is identical in `chiller.html`, `boiler.html` and `building.html`, and the alarm list, tips and window glue match too. Motor current and overload formulas are repeated in `solve()` in `index.html`.
- The theme code and the module tabs (`.sb-nav`) are repeated on every page. The light/dark switch itself is `sbThemeSwitch()` in `equipment.js`.
- `concepts/` holds the three chiller layout experiments (`chiller.html?layout=a|b|c`) that the main site doesn't link to. The owner picked B, and the live plant pages are built from it. `concepts/cabinet.html` and `concepts/live.js` are lightly edited copies of `index.html` and `live.js`, while `equipment.js` and `windows.js` are shared.
- The windows are placed with CSS and never moved in the DOM, because moving the cabinet's iframe reloads it. They always fit the screen, so the page never scrolls: the cabinet and plant (`fill`) take the spare height, and small windows fold or scroll inside when there's too little. A window with `hold` (an open drive keypad) never folds or shrinks by itself: `fitHeld()` sets its height from the screen, never from what else is open, and keeps room for the drawing and one alarm row. Dragging the cabinet or plant to the other side swaps the two sides. Below 1200 px wide they switch off and the one-column layout applies. The arrangement is saved under `sb-windows-chiller`, `sb-windows-boiler` and `sb-windows-building`.
- When a shared script changes, bump the `?v=` number on its script tag, on every page that loads it, so browsers load the new one.

## Content and design

- The audience is apprentice and journeyman stationary engineers and plant operators. User-facing text is plain and short.
- Wiring and electrical behavior follow field practice and the US NEC. Keep NEC references accurate, since this teaches safety.
- Art is clean, flat 2D cartoon-style SVG. No photos and no pencil look.
- Every part has a one-line summary on hover (tap on touch) and a Learn more panel. Pop-ups are small, sit in empty space and never cover what the learner is working on. Removing parts belongs in the parts list, not the pop-up.
- On a full-size screen, use the empty space: the plant drawing is big enough to read at a glance. The cabinet starts folded to a tab on the left edge on every plant page (`cabStart()` in `live.js`), at the owner's request. The tab bounces briefly when the page opens, then stays still. Drive keypads are one compact row each. On a phone, the drawing comes first.
- Every cabinet is wired to and runs the equipment it serves. Pulling a device shows its effect on the plant.
- When a learner is stuck, say what's missing and why it matters on the job.
- Lists of things to check carry the `SB_START` line: start with these, and real equipment can have other problems.
- Parameter names and numbers follow ABB's ACH580 manual, but the defaults are this trainer's own typical values. Plant numbers are for generic equipment, not one maker's.
- Update `README.md` when a feature changes.

## Working on this project

- Work on a branch. Ask before opening a pull request and before each merge, and walk the owner through reviewing it.
- Before handing over a UI change, check it in a real browser at desktop and phone sizes for clutter, overlap, clipped controls and script errors. Phone checks need touch emulation, since some code runs only when there's no hover.
- The copyright line (`.sb-copy`) is on every page, and every source file starts with the notice. Terms are in `LICENSE`. Don't add an open source license.
- Keep the whole site consistent. A change to something that appears in more than one place goes everywhere it applies (cabinet, chiller, boiler, building), and gets checked on each page.
- Batch related fixes into one pull request.
- Say plainly what wasn't tried in a real browser and which values are typical rather than from a real plant.

## Roadmap

`README.md` and the merged pull requests cover what's finished. Next, in order:

1. Test the chiller and boiler pages on a real phone. Paused by the owner on 2026-12-29: work on the PC site first.
2. All plant equipment added from here gets the same windows, gradual response and alarm pattern.
3. The chiller's pump heads now fit their motors with typical numbers. Replace them with the owner's nameplate numbers.

Not started:

- Click a part to open a 3D model that can be rotated to see its back and terminals. The cabinet itself stays 2D.
- More plant systems, such as RO/DI water and lab air, with faults traced from the panel to the equipment.
- Real motor nameplate values in place of the typical ones, once the owner provides them.
- A first real plant system, chillers or boilers, depending on which photos and diagrams come first.
