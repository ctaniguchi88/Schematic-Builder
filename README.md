# Schematic-Builder

An interactive 480V control cabinet for practicing safe multimeter checks. Open `index.html` in a browser, or view it on GitHub Pages.

## What you can do
- Load a **Chiller Pump Starter** or **Boiler & BMS** panel, or add and remove parts one at a time. The panel wires itself the way it's landed in the field.
- Click any part for a **close-up** that shows each terminal and where its wires land.
- Drag the **red and black leads** (mouse or touch) onto terminals to read AC volts, DC volts or ohms.
- Switch to **clamp** mode and click a wire to read its current.
- Flip the disconnect and breaker, turn the HAND/OFF selector, blow fuses or trip the overload to create faults.

## Wiring used
Feeder → flange disconnect → main breaker → Class J branch fuses → starter (contactor + overload) → motor terminals.
The control transformer (480V → 120V, fused primary) is tapped off the main breaker. X1 (red) feeds HAND/OFF → coil A1, A2 → OL 95-96 → X2 (white, bonded to ground). A 24VDC supply feeds the BMS controller (blue). Equipment grounds are green.

The **Code Check** panel notes the NEC sections behind the layout (430.52, 430.72(C), 430.102, 250.119, 200.6). Phase colors brown/orange/yellow are industry practice, not an NEC rule. This is a training aid, not a substitute for the code book.

## Chiller plant module
`chiller.html` (linked from the cabinet page's toolbar) shows a generic water-cooled chiller plant in the same drawn style: the air handler, chilled water pump and loop, the chiller's evaporator, compressor, condenser and expansion valve, the condenser water pump and loop, and the cooling tower.
- Turn the chiller, both pumps and the tower fan on and off, and watch flow, temperatures and the chiller's status. With no chilled water or condenser water flow the chiller trips, the same way a real one protects itself.
- Take the tour for the cycle step by step, or point at (or tap) any part for a summary and Learn more.
- Temperatures are typical design values (44/54°F chilled water, 85/95°F condenser water), not readings from a real plant.
