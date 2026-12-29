# ARES-7 — Mars Rover

A complete, offline-ready HTML5 Canvas Mars Rover game built with vanilla **HTML**, **CSS**, and **JavaScript**. Runs 100% locally with zero backend dependencies or external downloads.

## How to Run
Simply open `index.html` in any modern web browser (Chrome, Edge, Firefox, Safari).

## Controls
| Key | Action |
| --- | --- |
| `D` / `→` | Drive forward (pitch nose forward in mid-air) |
| `A` / `←` | Reverse / brake (pitch nose back in mid-air) |
| `W` / `↑` / `Space` | RCS thruster jump & mid-air hover boost |
| `F` | Scanner pulse (reveals buried relics & pulls nearby crystals) |
| `P` / `Esc` | Pause / resume |
| `R` | Quick redeploy |
| `M` | Mute / unmute audio |

On-screen touch controls automatically appear on touch devices.

## Features
- **Mars Physics & 6-Wheel Rover**: Spring-damped rocker-bogie suspension, Mars gravity, mid-air pitch control, stunt flips, smooth landings, and capsize detection.
- **3 Mission Sectors + Endless Free Traverse**:
  1. **Jezero Crater** — Rolling amber dunes and rich mineral veins.
  2. **Valles Marineris** — Steep canyon ridges, dust devils, and micrometeorites.
  3. **Olympus Mons Ridge** — Dramatic dusk peaks, intense dust storms, gas geysers, and meteor showers.
- **Dynamic World Systems**: Procedural terrain, multi-layer parallax mountains, rolling dust storms, sunlight recharge beams, and Comm Relay checkpoints.
- **Collectibles & Scanner**: Mineral crystals, solar cells, repair kits, and buried ancient relics revealed with the Scanner Pulse (`F`).
- **Synthesized Audio**: Built-in Web Audio API sound engine (zero external MP3 dependencies).
- **Persistent Records**: Best score, max distance, and total relics saved in `localStorage`.

## Project Structure
```
MARS ROVER/
├── index.html
├── style.css
├── game.js
├── README.md
└── assets/
    ├── images/
    │   ├── favicon.svg
    │   ├── rover-badge.svg
    │   ├── icon-hull.svg
    │   ├── icon-battery.svg
    │   ├── icon-boost.svg
    │   ├── icon-crystal.svg
    │   └── icon-radar.svg
    └── audio/
        └── README.txt
```
# MARS-ROVER1
