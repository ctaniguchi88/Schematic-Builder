# Schematic-Builder

An interactive 480V control cabinet for practicing safe multimeter checks. Open `index.html` in a browser, or view it on GitHub Pages.

## What you can do
- Open the cabinet for a piece of plant equipment, or add and remove parts one at a time. The panel wires itself the way it's landed in the field. Take a device out and its circuit is open, so nothing past it has power.
- Click any part for a **close-up** that shows each terminal and where its wires land.
- **Follow a wire:** click a wire and the others dim, with a ring at each end where it lands. A box beside the cabinet says what the wire does, why it's there and what happens if it comes loose. Click it again, or an empty spot, to bring the others back. In clamp mode a click reads current instead, and it's off in Wire it yourself.
- Drag the **red and black leads** (mouse or touch) onto terminals to read AC volts, DC volts or ohms.
- Switch to **clamp** mode and click a wire to read its current.
- Flip the disconnect and breaker, turn the HAND/OFF selector, blow fuses or trip the overload to create faults.
- Go to pull a fuse, take out a part or move a wire while the disconnect is ON and a **STOP warning** comes up before anything changes. It says what 480V can do, how to make the cabinet safe, and takes you to the disconnect. It also warns when a drive's capacitors are still charged, and that the top of the disconnect stays live. You can still blow a fuse from the warning as a practice fault.

## Local weather, freeze and heat reminders
Press **📍 Set local weather** at the top of any page and enter a ZIP code or city, or use your current location. It's saved in your browser and shared by all three pages.
- The chiller, boilers and building run on your local weather. Move a slider or pick a typical day to set your own, and press **📍 Use local weather** to go back. The chiller model stops at 40°F.
- When 32°F or colder is in the 7-day forecast, a strip across the top says when it starts and how cold it gets.
- The same strip comes up for heat, and where it starts depends on your location. In the **San Francisco Bay Area** it's warm weather from 75°F and high heat over 85°F, which San Francisco's health department counts as extreme heat. Everywhere else it starts at 95°F. A heat index of 103°F or higher (where the National Weather Service chart turns to Danger) is high heat anywhere. You can change the starting temperature in the window. The strip is orange for warm weather and turns red when high heat arrives. It shows the high, what it feels like and, in the window, the highest wet bulb to compare with your cooling tower's design. If a week has both, each gets its own strip.
- The **heat** checklist covers the cooling tower, chillers, air handlers, drives and electrical rooms, boilers and your crew. Switch between **Freeze** and **Heat** in the window.
- **What to check** opens the checklist. For a freeze, that's the cooling tower, air handlers and coils, chiller, boilers and building piping. Choose **Keep it running** or **Shut it down** for each system, put a name on it, check items off and copy the list to send out. Checks clear after 14 days.
- **Practice a freeze** and **Practice a heat wave** use a made-up forecast, so you can try them any time. It's marked PRACTICE and doesn't change your plant.
- The reminder shows only while a page is open. It doesn't send texts or emails. If the weather can't be updated, the page says so.
- The checks are typical ones. Your site's procedure and the equipment manuals come first.
- Weather is from [Open-Meteo](https://open-meteo.com/) (CC BY 4.0), free for non-commercial use. It gets your search text and a location rounded to about a kilometer.

## Training mode
Press **🎓 Training** in the toolbar to turn guided lessons on. Pick a lesson, and each step tells you which meter setting to use and which terminals to test (the targets pulse on the cabinet). Lessons:
1. **Prove the panel dead:** stop the pump, open and lock the disconnect, then live-dead-live.
2. **Find the blown fuse:** the pump tripped on overload. Find the open fuse with the meter, lock out, prove dead, confirm with ohms, replace it and restart.
3. **Check 24V control power:** read the 24VDC supply and the controller, then the 120VAC input and the grounded conductor.

Dangerous mistakes, like using the ohms setting on a live circuit, the DC setting on live AC, testing without PPE, skipping live-dead-live or switching on a locked-out disconnect, turn the meter display red and show what that mistake could cost in the field. A lesson only counts as passed with no grave mistakes. Progress is saved in your browser.

## Wire it yourself
Press **🔧 Wire it yourself** in the toolbar and pick a panel: the chiller pump starter, the boiler and BMS panel, or the boiler panel with a 24V coil. Every part is mounted but no wires are in. Pick a wire color, click the terminal where the wire starts, then click where it lands.

- A right wire lands, with a line on why it goes there.
- A wrong wire doesn't land. You get a short, plain reason (crossed phases, a phase on ground, 480V on a 120V part, a skipped fuse or overload, a backfed breaker, the wrong color, and more), and **🔎 Explain it in depth** opens the full breakdown with the code rule behind it. Mistakes that would hurt someone count as grave.
- **💡 Show me the next wire** flashes both ends of the next wire, and **↶ Undo** takes the last one out.
- The feeder stays locked out until every wire is in. Then switch the disconnect on, put the selector in HAND and test your work with the meter.

## Getting around
- Point at any part (or tap it on a phone) for a quick summary, then **Learn more** for a full breakdown. The summary sits in the empty space beside the cabinet so it doesn't cover anything, and it stays open while you move the pointer over to it. Add and remove parts from the parts list.
- In a close-up, drag to move the drawing, and use **＋ / －**, the mouse wheel or a pinch to zoom. **⤢ Full cabinet** (or Esc) goes back.
- **Highlight** buttons above the cabinet show one circuit at a time: 480V power, 120V control, 24V DC or ground.
- The **Light / Dark** switch starts on your device's setting. Slide it left for light or right for dark, or just click it. The drive parameter window has its own switch, which changes only that window.

## VFD in the cabinet
Add **🎛️ VFD** from the parts list, or open one of the plant equipment cabinets below. The drive takes the starter's spot (adding one takes the other out).

- Its keypad shows output Hz, RPM, motor current, output voltage and the DC bus. **HAND** runs it from the keypad with ▲ and ▼, **AUTO** runs it when the BMS relay puts the drive's own 24V on DI1, and **OFF** stops it and resets a fault.
- At 48 Hz the motor terminals read about 384 V. The drive input still reads 480 V.
- Clamp an input wire and a motor wire: the line current is lower than the motor current.
- Blow a fuse and the drive trips on input phase loss instead of single-phasing the motor.
- Measure DC+ to DC− on V⎓ DC: about 650 VDC, and it stays charged after the disconnect is off. The CHARGE light and the meter show it bleeding down (faster here than a real drive's 5 minutes).

## Plant equipment cabinets
Each motor on the chiller, boiler and building pages has its own cabinet: the chilled water pump, condenser water pump and cooling tower fan, the burner blower and hot water pump, and the building's three fans. Open one from **Plant equipment cabinets** in the parts list, or from **🧰 Open its cabinet** on a drive's card on the chiller or boiler page.

- The cabinet's disconnect, breaker, fuses, drive and BMS run command decide whether that motor runs on the plant page. Turn the disconnect off and the plant page shows the pump stopped, and says why.
- HAND, OFF and AUTO and the HAND speed are shared both ways. In AUTO the cabinet runs at the speed the plant asks for.
- A **start checklist** goes through the cabinet in the order you'd check it in the field: disconnect, breaker, fuses, drive, motor leads, then the run command. The first item that fails is shown as **What to fix**, with why it matters and a tip for the real job.
- **Reset this cabinet** puts it back to normal. **Leave** goes back to a plain build.
- The cabinets talk through the browser's own storage, so they only link up on the same device and browser.

### Adding equipment
Each cabinet comes from one entry in `equipment.js`: its name, which page and drive it runs, the motor's HP, FLA and RPM, the drive's lowest speed, and what it proves and feeds. Add an entry there, and an `equip` id on that page's drive, and the new equipment gets a cabinet with the same checklist.

## On a phone
- The tabs at the top (🧰 Cabinet, ❄️ Chiller plant, 🔥 Boilers, 🏢 Building) switch between the pages. On the chiller, boiler and building pages the status and alarms come first, then the drawing, with the controls under it.
- The parts, lessons and wiring tools sit in a panel along the bottom of the screen. Tap its bar to open or close it.
- Use **＋** and **－** in the corner of the cabinet, or pinch, to zoom in on the full cabinet, then drag to move around. **⤢ Full cabinet** goes back to normal size.
- In Wire it yourself, tapping close to a terminal picks it, and picking a wire color closes the panel so you can reach the terminals.

## Wiring used
Feeder → flange disconnect → main breaker → Class J branch fuses → starter (contactor + overload) → motor terminals.
The control transformer (480V → 120V, fused primary) is tapped off the main breaker. X1 (red) feeds the HAND/OFF/AUTO selector → coil A1, A2 → OL 95-96 → X2 (white, bonded to ground). In AUTO the selector feeds the BMS relay output DO1, which powers the coil when the BMS run command is on (click the controller's screen). A 24VDC supply feeds the BMS controller (blue). Equipment grounds are green.

The **Starter coil** button switches the coil between 120VAC (from the control transformer) and 24VDC (from the 24V supply, wired in blue). Lessons always use the 120VAC coil.

The **Code Check** panel notes the NEC sections behind the layout (430.52, 430.72(C), 430.102, 250.119, 200.6). Phase colors brown/orange/yellow are industry practice, not an NEC rule. This is a training aid, not a substitute for the code book.

## Variable frequency drives (VFDs)
The chiller page has drives on the chilled water pump (VFD-1), the condenser water pump (VFD-2) and the cooling tower fan (VFD-3). The boiler page has one on the burner blower (VFD-1) and, in hot water mode, the hot water pump (VFD-2). Each drive's panel shows what its keypad would: output Hz, speed, current, voltage, motor power, DC bus voltage, the speed reference and the heatsink temperature. Press HAND to set the speed yourself, AUTO to let the controls run it, or OFF to stop it.

- A pump below 25 Hz can't prove flow, so the chiller trips on low flow, or the boiler's flow switch shuts the burner off.
- A slow tower fan sends warmer water back to the chiller, and its head pressure climbs.
- The burner won't light until the blower is fast enough to close the air proving switch.
- Power goes with the cube of speed, so each panel shows how much power the slower speed saves.

## Chiller plant module
`chiller.html` (linked from the cabinet page's toolbar) shows a generic water-cooled chiller plant in the same drawn style: the air handler, chilled water pump and loop, the chiller's evaporator, compressor, condenser and expansion valve, the condenser water pump and loop, and the cooling tower.
- Turn the chiller, both pumps and the tower fan on and off, and watch flow, temperatures and the chiller's status. With no chilled water or condenser water flow the chiller trips, the same way a real one protects itself.
- Take the tour for the cycle step by step, or point at (or tap) any part for a summary and Learn more.
- **Live readings:** flows, temperatures, refrigerant pressures (psig, an existing R-134a machine), tower approach, tons and compressor kW per ton move and wobble a little, like a real BMS screen. **⏸ Pause** holds them so you can write them down.
- **Outdoor conditions:** use your local weather, set the outdoor air and wet bulb, or pick a San Francisco design day (84°F, 66°F wet bulb), a warm day, a mild day, or inland heat and humid days that are over this plant's design. Outdoor air sets the building's load: about 90% on the design day, a quarter of it all year for labs and computers, and less in mild weather because the air handlers' economizers use outdoor air. The wet bulb sets how cold the tower can make the water, so a hot, humid day pushes up head pressure. On a cool day the tower fan cycles off and the bypass valve holds 65°F.
- **Condenser water reset:** the tower fan doesn't hold one temperature all year. The setpoint moves with the load, following ASHRAE Guideline 36: about 75°F back to the chiller at full load (84°F leaving), lower at light load, and never under 65°F. Design weather comes from California's Title 24 table (JA2 Table 2-3). The lift limits and tower size are typical values, not one maker's.
- Pump speed sets the flow, so running the chilled water pump fast in HAND shows low delta T.
- The numbers are for a generic 300-ton chiller (450 gpm of chilled water, 44°F out and 60°F back, and 900 gpm of condenser water), not one maker's equipment. The pump heads fit their motors: 62 ft on the 15 hp chilled water pump and 50 ft on the 20 hp condenser water pump.

### Relays and a front door in your own cabinet
- **Relays:** add the door terminals, run relay CR1, running relay CR2, safety relay CR3, a motor thermostat and start timer TR1 from **Add / Remove Parts**, one at a time or with **➕ Add all relays and door controls**. The code check says what's still missing. CR1 and the door terminals are enough to run the motor. The rest are up to you: CR2 tells the BMS the motor is running, and the thermostat can't stop the motor until CR3 is in.
- **They work with a VFD:** add one to a starter cabinet and a note explains why, says how real starter cabinets use relays, and offers to swap in the drive.
- **Cabinet front:** every cabinet has one. A starter cabinet's door has its HAND-OFF-AUTO switch, power, running and overload lights, and an overload reset. A VFD cabinet's door is blank until you add the door controls.
- **Leave this cabinet** turns a plant cabinet into your own, with every relay part on offer.

### Control relays and safety switches (all eight plant cabinets)
Each plant cabinet has relays, and a safety switch that fits its equipment.
- **Cabinet front:** press **🚪 Cabinet front** above the cabinet to see the closed door. It has a HAND-OFF-AUTO switch, POWER, RUNNING and DRIVE FAULT lights, and a RESET button, all wired to strip TB-D inside. The trainer keeps the switch and the drive keypads matched, which a real drive does not do. On a real one, leave the keypad in AUTO so the door switch has control.
- **CR1, run relay (24VDC coil):** the door switch powers it in HAND and BMS output DO1 powers it in AUTO. Its contact gives the drive its run command.
- **TR1, start timer (AHU-1 and the lab supply fan):** an on-delay timer ahead of CR1. It waits 10 seconds after a start command, in HAND or AUTO, so the outdoor air damper has time to open. The delay is shortened here: a real damper often takes 30 to 150 seconds to open. The plant page shows the fan as STARTING while it counts. Click its dial to change the delay. It never delays a stop or a safety.
- **CR2, running relay (24VDC coil):** the drive powers it while it runs, and its contact tells BMS input DI1.
- **CR3, safety shutdown relay (120VAC coil):** held in through the safety switch. If it drops out, the drive stops, even in HAND.

| Cabinet | Safety switch |
|---|---|
| Chilled water pump | High pressure switch (some sites add one; most pumps don't have it) |
| Condenser water pump, hot water pump, burner blower | Motor thermostat, in the motor's windings |
| Cooling tower fan | Vibration switch |
| AHU-1 supply fan | High static switch, the same one that trips on the building page |
| Lab supply fan | Freezestat, the same one that trips on the building page |
| Lab exhaust fan | None, so there's no CR3. Nothing should stop hood exhaust by itself. Low airflow sounds an alarm instead |

- **Try it:** click the switch to trip it, or click a relay to burn out its coil, then find the bad one with the meter. A tripped switch won't reset while the drive is in HAND, because the motor would start at once. Terminals, coil resistances and wire numbers are typical, not from one maker's panel.

## Building module
`building.html` (the **🏢 Building** tab) follows the chilled water and hot water out of the plants and into three rooms.
- **Cold room:** kept at 68°F by a cooling-only VAV box. Its equipment makes heat all year.
- **Warm room:** heated to 76°F by a VAV box with a hot water reheat coil. It doesn't start cooling until 81°F, so there's a 5°F gap between heating and cooling.
- **Open lab:** a VAV box with reheat, two fume hoods and an exhaust fan. The lab's supply stays 200 cfm under the exhaust it measures, so a weak exhaust fan cuts the supply too and the lab stays at negative pressure.
- **Air handlers:** AHU-1 mixes return and outdoor air for the first two rooms, with free cooling (economizer) when it's cool out. It holds about 400 cfm of fresh air while people are in, resets its supply air (55 to 60°F) and duct pressure (0.3 to 1.0 in. w.c.), and a high static switch latches a trip at 2.5 in. AHU-2 brings only outdoor air to the lab, and its freezestat latches a trip below 38°F.
- **Try it:** change a room's setpoint with − and +, open and close the hood sashes, send the people home (the warm room is let go to 65 and 85°F), or set the outdoor temperature. Point at any part for a summary and Learn more, or take the tour.
- **Three cabinets:** the AHU-1 fan, the lab supply fan and the lab exhaust fan each have one. Open them from the **Motor cabinet** tab on the left edge, or from **More** on a drive keypad. Stop the exhaust fan and the BMS stops the lab's supply fan too. Put the supply fan in HAND first and the lab goes positive.
- **Linked to the plants:** a chiller or boiler trip, or a pump stopped in its cabinet, takes that water away from the building. The link is one way: the building doesn't change the load on those pages. The boiler page's warm weather shutdown is ignored here, because the building needs reheat all year.
- The setpoints sit inside common ASHRAE 55 comfort ranges (about 68 to 75°F in winter clothes, 73 to 79°F in summer clothes). The 100 feet per minute at the hoods is California's minimum average (8 CCR 5154.1). Airflows, loads and fan sizes are typical teaching values, not a real building's.

## Drive parameters
Every drive has a **⚙️ Params** key under **More** on its keypad on the chiller, boiler and building pages, and **⚙️ Drive parameters** in its cabinet. Both open the same settings, numbered and named the way ABB numbers them on its ACH580 HVAC drives (the ACS580 family shares the layout), so they match what you'd scroll to on a real keypad. The defaults are this trainer's typical start-up values, not ABB's factory settings.

| Parameter | What it changes here |
|---|---|
| 99.06 to 99.10 Motor data | Nameplate amps, volts, Hz, rpm and hp. Set 99.06 below the motor's current and the drive trips on motor overload. |
| 30.13 / 30.14 Minimum / maximum frequency | The slowest and fastest the drive will run, in HAND and AUTO. Set 30.13 too low and a pump can't prove flow. |
| 23.12 / 23.13 Acceleration / deceleration time 1 | How fast the keypad's Hz ramps up and down. |
| 21.03 Stop mode | Coast drops the output at once; Ramp slows down on 23.13. |
| 28.11 Ext1 frequency ref1 | AI1 (a wired 0-10V or 4-20mA signal) or EFB ref1 (BACnet). The keypad shows the signal. |
| 28.51 to 28.53 Critical frequency 1 | A band of speeds the drive won't stay in, like a tower fan's resonance. |
| 12.15, 12.17, 12.18 AI1 | Volts or mA, and the signal that means minimum and maximum speed. |
| 31.12, 31.14, 31.16 Autoreset | Whether the drive resets a fault by itself, how many times, and after how long. |

A drive fault now stays latched after its cause is fixed, as on a real drive: press OFF to reset it, or turn on autoreset. Parameter names come from ABB's ACH580 HVAC control program firmware manual (3AXD50000027537) and the ACS580 and ACQ580 firmware manuals.

## Each motor's cabinet beside the drawing
On a screen 1200 px wide or more, the chiller, boiler and building pages are made of windows. Each page starts with the cabinet folded to a tab on the left edge, so the drawing gets the whole width. Tabs switch between that page's motors, and **🧰 Open its cabinet** on a drive's card opens it there too. On a smaller screen the page is one column, and the cabinet opens when you ask for it. Turn off the disconnect, blow a fuse or take a part out from the parts list, and the pump or fan on the drawing stops at once. New equipment gets this the same way once it's in `equipment.js`.

## Windows, plant time and alarms
The chiller, boiler and building pages work the same way.
- **Windows:** drag a window by its title bar to move it, or drag the cabinet or the plant to the other side to swap the two. Drag the bar between the columns to share out the width, and fold a window with its arrow. Everything always fits the screen, and the arrangement is saved in your browser. **↺ Reset windows** puts it back.
- **Motor cabinet:** it starts folded away so the drawing gets the room. Click the orange tab on the left edge to open it, and ✕ to fold it back. The tab bounces a few times when the page opens, then stays still.
- **Drive keypads:** each one is a single row with the status, speed and **HAND**, **OFF** and **AUTO**. ▼ and ▲ appear in HAND. **More** opens its readings, parameters and cabinet. It stays open, at the same size, until you press **Less**. On a short screen, the alarms, readings and Learn share one row while a keypad is open. Drag the bottom edge of the drawing to give it more room.
- **Plant time:** temperatures, pressures and levels change over time, as they do in a real plant. Run it at 1× to 60×, skip ahead 10 minutes, or pause it.
- **Alarms:** each one says what happened, how to clear it and what to check. It stays on the list until you acknowledge it. Trips carry a 🔒 LATCHED tag. Open one, or the Learn window, to read what a latched alarm is.
- **Trips:** the chiller, the boiler's high limit, low water cutoff and flame safeguard, and the building's freezestat and high static switch stay off after a trip until the cause is fixed and you press **Reset** on the drawing, even if you refresh the page. Many real chillers restart on their own when lost flow comes back; this one holds the trip so you find the cause first.
- **Pumps follow the chiller:** in AUTO, the pumps and tower fan stop about 3 minutes after the chiller trips or is turned off, and stand by. After a reset they start, prove flow, and then the chiller starts. The times are shortened for training. A pump in HAND keeps running. The drawing shows each motor as running, standby, off or failed.

## Boiler module
`boiler.html` (linked from the cabinet page's toolbar and the chiller page) shows a generic building boiler in the same drawn style.
- Switch between a **hot water** heating system (circulator, expansion tank, air separator, heating coils) and a **low-pressure steam** system (pressure control, gauge glass, radiators, steam trap, condensate receiver and feed pump).
- Switch between **fire-tube** and **water-tube** construction to see the difference.
- Fire the burner, stop the pump and test the low water cutoff. The burner purges, lights and then heats, and it never fires harder than the blower's air allows. It won't light until low fire is proven, and the blower runs 15 seconds after the flame goes out. With no circulation the flow switch shuts the burner off. **⚠️ Stick flow switch** is a practice fault that leaves only the high limit. With no feed water a steam boiler's level falls until the low water cutoff trips. The cutoff has to be reset by hand, after a test too.
- Take the tour, or point at (or tap) any part for a summary and Learn more.
- Temperatures and pressures are typical values (180/160°F hot water, about 2 psi steam) for an existing building with a non-condensing boiler. New California systems run much cooler.
- **Outdoor temperature:** use your local weather or set your own. The heating load falls as it warms up. The hot water supply follows an outdoor reset schedule, 180°F on a 35°F design morning down to 155°F at 60°F. The firing rate and blower speed follow the load, the burner fires at 25% and cycles below that (4:1 turndown), and above 65°F the BMS holds the boiler off (warm weather shutdown).
- **Live readings:** firing rate, gas input and heat output (MBH), stack temperature, flow and steam flow move the same way as on the chiller page. The numbers are for a generic 3,000 MBH boiler.

## Saved checks
`checks/` drives every page and compares what the motors do with what the trainer says. Serve the folder and open `/checks/?run=all`. Run it before publishing a change.

## Copyright
© 2026 Carlo Taniguchi. All rights reserved. This is not open source. See [LICENSE](LICENSE).
