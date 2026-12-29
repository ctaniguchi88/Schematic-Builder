# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

An interactive HVAC/electrical trainer: a 480V control cabinet with a multimeter, plus chiller and boiler plant pages whose motors are run by those cabinets. `README.md` describes every feature from the learner's side.

## Running

Plain HTML, CSS and JavaScript. There is no build step, package manager, linter or test suite. Open a page directly, or serve the folder:

```bash
python3 -m http.server 8000
```

The site is published on GitHub Pages, so keep paths relative.

To check a change, drive the pages in a browser. The plant pages expose hooks for this on `window`: `_S`, `_DRIVE`, `_W` (weather), `_LIVE`, `_vfdRead`, `liveSettle()` (jump all readings to their targets), and `_plant()` (chiller) or `_sim()` (boiler). `index.html` runs at top-level script scope, so `S`, `solved`, `refresh()`, `loadCabinet()` etc. can be used directly from the console.

## Architecture

Classic scripts, no modules, so load order matters: `equipment.js`, then `live.js` (plant pages only), then the page's inline script. Names in the shared files are globals. The plant pages wrap their script in a `{ }` block, so their `const`s aren't global; anything needed outside goes in the `Object.assign(window, …)` near the end.

- `index.html`: the cabinet, meter, lessons and wiring mode.
- `chiller.html`, `boiler.html`: plant simulations.
- `equipment.js`: `SB_EQUIPMENT`, drive parameters (`SB_PARAMS`, ABB ACH580 numbering) and their menu, and the shared `localStorage` helpers.
- `live.js`: easing readings, the weather panel, tooltip placement and the embedded cabinet frame.

### Cabinet (`index.html`)

Handlers change the state object `S`, then call `refresh()`, which rebuilds everything: `buildWires()` → `solve()` → render → meter evaluation.

- `PARTS` defines each part's slot, terminals (`lugs`), clickable zones and SVG `draw(S)`. Terminals are addressed as `part.pin`, such as `mccb.T1`; `feed.*` is the incoming feeder.
- `buildWires()` derives the wiring from the installed parts (`S.present`). It is also the answer key for "Wire it yourself", where `wires` holds only what the learner has landed (`WM.placed`).
- `solve()` joins terminals into nets with union-find, assigns AC phasors and DC volts, and iterates because the coil and PLC states feed back into the nets. Loads backfeed open sides on purpose, so a meter across an open fuse reads voltage. Meter readings come from `solved`, never from hard-coded values.
- A new part needs a `PARTS` entry, its wires in `buildWires()`, any internal switching in `buildNets()`, and its text in `PART_INFO`. The starter and VFD share one slot and exclude each other.
- `LESSONS` steps advance when their `tick` passes; `globalDangers()` raises the safety mistakes defined in `CONSEQ`.

### Plant pages

`plant()` (chiller) or `sim()` (boiler) computes the settled values from `S`, `DRIVE` and the weather `W`, and `draw()` rebuilds the SVG and side panel. Numbers wrapped in `lv()`/`lvt()` then ease toward those targets once a second without a redraw.

### How cabinets and plants connect

All state passes through the `localStorage` key `sb-equipment`, keyed by equipment id; always go through `sbGet`/`sbSave`. The plant pages embed the cabinet as an iframe at `index.html?equip=<id>&embed=1`, and changes in either direction arrive as `storage` events.

- The cabinet writes `panel` (switches and fuses) and `cab` (whether the motor can run, and why not, from `equipChecklist()`).
- The plant writes `autoHz` and `plant` status.
- Both write `mode` and `handHz`; `params` holds the drive's settings.

`sbSave` writes only when something changed. That keeps two open pages from waking each other in a loop, so don't save values that differ on every call, such as timestamps.

To add equipment, add an `SB_EQUIPMENT` entry and a drive in that page's `DRIVE` with a matching `equip` id, and include it in `drives()`.

### Duplicated code to keep in sync

- The "VARIABLE FREQUENCY DRIVES" section is identical in `chiller.html` and `boiler.html`. Motor current and overload formulas are repeated in `solve()` in `index.html`.
- The theme code and the module tabs (`.sb-nav`) are repeated on every page.
- `concepts/` holds three chiller layout experiments (`chiller.html?layout=a|b|c`) that the main site doesn't link to. `concepts/cabinet.html` and `concepts/live.js` are lightly edited copies of `index.html` and `live.js`, while `equipment.js` is shared, so changes to it affect both. The concept chiller has its own time-based simulation (`step()`, `DYN`) and alarms (`ALARMS`). It uses the same `localStorage` state as the main site.

## Content

- User-facing text is plain, short and written for technicians. Keep the electrical behavior and NEC references accurate, since this teaches safety.
- Parameter names and numbers follow ABB's ACH580 manual, but the defaults are this trainer's own. Plant numbers are for generic equipment, not one maker's.
- Update `README.md` when a feature changes.
