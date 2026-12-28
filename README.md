# Schematic-Builder

An interactive 480V control cabinet for practicing safe multimeter checks. Open `index.html` in a browser, or view it on GitHub Pages.

## What you can do
- Load a **Chiller Pump Starter** or **Boiler & BMS** panel, or add and remove parts one at a time. The panel wires itself the way it's landed in the field.
- Click any part for a **close-up** that shows each terminal and where its wires land.
- Drag the **red and black leads** (mouse or touch) onto terminals to read AC volts, DC volts or ohms.
- Switch to **clamp** mode and click a wire to read its current.
- Flip the disconnect and breaker, turn the HAND/OFF selector, blow fuses or trip the overload to create faults.

## Getting around
- Point at any part (or tap it on a phone) for a quick summary, then **Learn more** for a full breakdown.
- In a close-up, drag to move the drawing, and use **＋ / －**, the mouse wheel or a pinch to zoom. **⤢ Full cabinet** (or Esc) goes back.
- **Highlight** buttons above the cabinet show one circuit at a time: 480V power, 120V control, 24V DC or ground.
- **Theme** follows your device's light or dark setting. Press it to pick light or dark yourself.

## Wiring used
Feeder → flange disconnect → main breaker → Class J branch fuses → starter (contactor + overload) → motor terminals.
The control transformer (480V → 120V, fused primary) is tapped off the main breaker. X1 (red) feeds HAND/OFF → coil A1, A2 → OL 95-96 → X2 (white, bonded to ground). A 24VDC supply feeds the BMS controller (blue). Equipment grounds are green.

The **Code Check** panel notes the NEC sections behind the layout (430.52, 430.72(C), 430.102, 250.119, 200.6). Phase colors brown/orange/yellow are industry practice, not an NEC rule. This is a training aid, not a substitute for the code book.
