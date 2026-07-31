# J.A.R.V.I.S. 2.0 — AI Command Center

A fan-made, Iron-Man-inspired interactive command center HUD that runs entirely in your browser. Zero build, zero dependencies — 100% vanilla HTML/CSS/JS.

## Run it
Open `index.html` (keep the `css/`, `js/`, `assets/` folders together). Works over `file://` or any static server.

## Modules
Boot sequence with voice greeting · Arc Reactor Core canvas (IDLE/LISTENING/PROCESSING/OVERDRIVE) · Comms Terminal with witty British personality + WIT slider · 6-agent delegation mesh (Email, Calendar, Contacts, Research, Expense, Calculator) with House Party Protocol · Mission Control task feed · System Vitals gauges + Perimeter radar · Rotating wireframe Global Uplink globe · Expense Agent donut (localStorage-persisted) · Real-clock Agenda · ⌘K command palette · Easter eggs ("I am Iron Man", Konami code, and one more).

## Audio
Voice greeting + 4 SFX were AI-generated. The binary mp3 assets (assets/audio/) are not tracked in this repo; the app detects their absence and falls back to Web Audio synthesized beeps, so everything still runs. A fully self-contained single-file build with all audio embedded exists as `jarvis-2-command-center.html` in the project author's delivery.

## Notes
Settings persist via localStorage · honors prefers-reduced-motion · pauses render loops when tab hidden · fan-made concept interface, not affiliated with Marvel/Disney.
