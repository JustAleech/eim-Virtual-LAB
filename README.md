# Philippine EIM Virtual Installation Lab

An interactive, offline-capable web simulator for **Electrical Installation and Maintenance (EIM)** training—covering residential/commercial wiring, analog multimeter & grounding testing, Fire Detection and Alarm Systems (FDAS), CCTV installation, and TESDA EIM NC II review materials.

## Features

- **EIM Wiring Simulator (`js/eim-simulator.js` + `js/eim-v2-upgrades.js`)**
  - PEC-aligned **Schematic** and **Realistic** views on a zoomable/pannable grid board
  - Devices: AC Supply, Meter Base, Distribution Panel Board, 1-Gang / 3-Way / 4-Way Switches, Dimmer Switch, Lamp, Convenience Outlet, Special Purpose Outlet, GFCI / RCD Outlet, Bell / Buzzer, and Grounding System
  - Automatic wire routing with manual drag handles, tee dots, jump arcs, and wire grouping
  - Live circuit test for supply, lighting, outlets, 3-way control, grounding, and short circuits
  - **Built-in upgrades**: Undo/Redo stack, **Quick Meter Probe** (V / continuity beep / Ω), **Live Load & Breaker Trip Monitor**, **Fault Injection Challenge**, **5 Guided Labs + printable Certificate**, **Bill of Materials (BOM)**, **SVG/PNG Export**, **Blueprint & Print Themes**, **Wide Desktop Mode**, and keyboard shortcuts
- **Analog Multimeter & Grounding Tester (`js/multimeter-simulator.js`)**
  - Sanwa SP20-style analog dial, rotary range selector, 0Ω ADJ wheel, AC clamp mode, continuity buzzer, close-up panel zoom view, and hidden fault exercises
- **FDAS & CCTV Simulators (`js/fdas-cctv-simulator.js`)**
  - Interactive fire alarm wiring (AC, FACP, battery, smoke/heat detectors, MCP, horn, strobe, EOL resistor) with status LEDs and battery discharge timer
  - Interactive IP CCTV wiring (AC, UPS, PoE switch, cameras, NVR, HDD, monitor, router) with live simulated feeds, night/IR mode, motion detection, FOV cones, and bandwidth/storage estimator
- **Electrical Learning Center & Offline Video Tutorials**
  - TESDA EIM NC II reviewer with Ohm's Law calculator, embedded photos (`js/learning-content.js`), and offline MP4 tutorial videos (`js/video-data.js`)

## Folder Structure

```text
.
├── index.html                    # Main hub & layout shell
├── welcome.html                  # Entry redirect for GitHub Pages
├── .nojekyll                     # Disable Jekyll on GitHub Pages
├── .gitignore
├── LICENSE
├── README.md
├── .github/
│   └── workflows/
│       └── pages.yml             # Auto-deploy to GitHub Pages
├── css/
│   ├── main.css                  # Hub, Learning Center & EIM board styles
│   ├── fdas-cctv.css             # FDAS & CCTV simulator styles
│   ├── multimeter.css            # Multimeter & grounding tester styles
│   ├── eim-v2.css                # Wide desktop mode, themes, inspector & modals
│   └── media-assets.css          # Embedded base64 seal/image styles
└── js/
    ├── eim-simulator.js          # Core EIM wiring simulator
    ├── eim-v2-upgrades.js        # Undo/Redo, Probe, Loads, Faults, Labs, BOM, Export
    ├── fdas-cctv-simulator.js    # FDAS & CCTV simulator
    ├── multimeter-simulator.js   # Analog multimeter & grounding tester
    ├── ui-enhancements.js        # Hub animations, floating tools & video player
    ├── learning-content.js       # TESDA EIM NC II reviewer content & photos
    └── video-data.js             # Embedded offline MP4 video tutorials (base64)
```

## How to Run Locally

No build step or server is required—just open `index.html` (or `welcome.html`) directly in any modern browser. Keep the `css/` and `js/` folders in the same directory as `index.html`.

## Deploy on GitHub Pages

1. Push this folder to a GitHub repository on the `main` branch.
2. Go to **Settings → Pages → Build and deployment**.
3. Under **Source**, choose **GitHub Actions** (uses `.github/workflows/pages.yml`) *or* **Deploy from a branch** → `main` / `(root)`.
4. Your site will be live at `https://<username>.github.io/<repo-name>/`.

> **Note:** `manifest.webmanifest` and `icon-192.png` are referenced in `index.html` for optional PWA installation; add them to the repo root if you want home-screen app support.

## Keyboard Shortcuts (EIM Board)

| Key | Action |
| --- | --- |
| `Ctrl+Z` / `Ctrl+Y` | Undo / Redo |
| `1` / `2` / `3` | Select Line / Neutral / Ground wire |
| `R` | Rotate selected component 90° |
| `Delete` / `Backspace` | Delete selected wire or component |
| `T` | Run circuit test |
| `Esc` | Cancel wiring / close modal / deselect |

## Project Note & Disclaimer

- **Prepared by:** John Carlo A. Domingo
- **Submitted to:** Prof. Jelly P. Aspera
- **Disclaimer:** Training and learning simulation only. Always follow current Philippine Electrical Code (PEC) requirements, applicable laws, manufacturer instructions, and qualified supervision during actual installation work.
