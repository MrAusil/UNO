# Phase 4 — Cinematic Video Concept & Storyboard

## Creative Direction
- **Title:** `UNO Multiplayer — Real-Time Browser Card Table`
- **Tone Preset:** `polished` (with subtle `cinematic` weight)
- **Format & Specs:** Landscape `1920×1080`, `30 fps`, `60.0s` (`1800` frames)
- **Visual Identity (extracted from `src/styles/globals.css` & `tailwind.config.ts`):**
  - Primary Dark Background: `#0D0D0D` (`bg-uno-dark`)
  - Table Felt Gradient: `radial-gradient(ellipse at center, #1a3a2a 0%, #0d1f16 70%, #080f0b 100%)`
  - Card & Surface Dark: `#1A1A2E`, `#16213E`, `#0F3460`
  - Brand Card Colors: Red `#E63946`, Blue `#457B9D`, Green `#2A9D8F`, Yellow `#E9C46A`, Wild `#6A0DAD` / `#2D1B69`
  - Display / Body / Mono Typography: `Bebas Neue` / `Georgia` display, `DM Sans` / system sans body, `JetBrains Mono` / monospace codes & timers
- **Music & Beat Sync:** `happy-beats-business-moves-vol-12-by-ende-dot-app.mp3` (`109.96 BPM`, CC BY 4.0 by Sascha Ende), paired with low-HF-risk Kenney.nl CC0 SFX (`impactSoft_medium_*`, `impactBell_heavy_*`, `interface/click_*`, `interface/drop_*`, `casino/card-slide-1`, `casino/card-place-1`).
- **Audio-Reactive Treatment:** Subtle per-frame RMS/bass envelope drives ambient radial crimson/emerald table glow and hero card halo intensity (no equalizer bars, no waveforms, no strobing).

---

## 8-Scene Storyboard (60.0s Total)

### SCENE 01 — Cinematic Opening (`0.0s → 5.5s`, `5.5s`)
- **Visual:** Deep `#0D0D0D` canvas with radial crimson aura and translucent floating UNO cards (`7`, `+4`, `+2`, `↺`, `⊘`, `W`) echoing `FloatingCards.tsx`. Crisp display title: `"GAME NIGHT SHOULDN'T WAIT."` Subtitle: `"No downloads. No accounts. Just deal."`
- **Motion:** Cards drift subtly; headline enters fast (`0.45s`) and holds settled (`>3.5s` reading time).
- **Audio:** Music fades in (`0.0s → 1.0s`, vol `0.32`); `impactSoft_medium_001.ogg` lands on beat `0.56s`.

### SCENE 02 — The Problem (`5.5s → 12.5s`, `7.0s`)
- **Visual:** Header: `"Most browser games break where it counts."` Three dark glass cards (`#1A1A2E`, `border-white/10`) appear sequentially on beats `6.56s`, `7.64s`, and `8.74s` (strong beat):
  1. **Account Walls** — `"Sign-ups before round one"`
  2. **Client-Side Trust** — `"Exposed hands & desynced turns"`
  3. **Disconnected Voice** — `"Separate apps just to talk"`
- **Audio:** `drop_001.ogg` (`6.50s`), `drop_002.ogg` (`7.58s`), `impactSoft_medium_004.ogg` (`8.68s`, beat-locked to `8.74s`).

### SCENE 03 — Product Introduction (`12.5s → 19.0s`, `6.5s`)
- **Visual:** Beat-locked reveal (`13.11s` strong cue). Left column: `● MULTIPLAYER` pill, giant `UNO` title, `"Play UNO online with friends in real time."`, `"2–8 players · No account needed"`. Right column: framed real browser capture `01_landing_home.png` with subtle audio-reactive crimson glow.
- **Audio:** `impactBell_heavy_000.ogg` at `13.05s` (beat-locked to `13.11s`).

### SCENE 04 — Core Capabilities: Instant Lobby & Room Sync (`19.0s → 27.5s`, `8.5s`)
- **Visual:** Real application showcase transitioning from `02_create_room_form.png` (`Create a Room` with 16 emoji avatars, `Maya` 🦊) into `03_lobby_multiplayer.png` (`Room UUTN4S`, `2/2 ready`, `"Ready for UNO!"` chat, `Voice Active`, `Start Game`). Three concise feature tags lock to beats (`20.75s`, `22.93s`, `25.11s`): `"6-Char Room Code"`, `"16 Emoji Avatars"`, `"Live Chat & Ready Sync"`.
- **Audio:** `click_003.ogg` (`20.70s`), `impactSoft_medium_002.ogg` (`22.88s`, beat-locked to `22.93s`), `drop_001.ogg` (`25.05s`).

### SCENE 05 — Live Practical Demonstration: Table Gameplay (`27.5s → 40.5s`, `13.0s`)
- **Visual:** Two-part centerpiece demonstration:
  - **Part A (`27.5s → 34.0s`):** Full-width emerald felt frame featuring real gameplay capture `04_gameplay_active_turn.png` (`Liam` playing against `Maya`, `+2` Red discard pile, `29s` timer bar, highlighted playable Red `8` & Blue `+2` cards) with crisp caption: `"Server-shuffled 108-card deck. Playable cards highlight on your turn."`
  - **Part B (`34.0s → 40.5s`):** Live animated table card sequence paired with `06_gameplay_turn_and_chat.png`: animated Red `8` plays onto discard pile → Wild `+4` triggers the 4-color `Choose a Color` selector (`Red / Blue / Green / Yellow` from `ColorPickerModal.tsx`) → `UNO!` button pulses in `#E63946`, while right panel shows verified turn transfer & open in-game `Chat`.
- **Audio:** `card-slide-1.ogg` (`32.70s`, beat-locked to `32.74s`), `click_002.ogg` (`35.42s`), `card-place-1.ogg` (`37.60s`), `bong_001.ogg` (`39.24s`).

### SCENE 06 — Real-World Applications (`40.5s → 47.5s`, `7.0s`)
- **Visual:** `"Built for Friend Nights, Remote Teams & Communities"` over 3 feature cards with authentic UI widgets:
  1. **WebRTC P2P Voice** — Live avatar with green speaking indicator ring + `Voice Active` pill (`VoiceControls.tsx` / `VoiceIndicator.tsx`).
  2. **Live Turn Timer** — Animated countdown bar (`TurnTimer.tsx`) transitioning `#2A9D8F → #E9C46A → #E63946` with auto-draw on expiry.
  3. **2–8 Seats Per Room** — Instant `/room/[code]` invite links in any modern browser.
- **Audio:** `switch_007.ogg` (`42.50s`, beat-locked to `42.56s`), `drop_002.ogg` (`44.70s`).

### SCENE 07 — Technical Differentiation (`47.5s → 54.0s`, `6.5s`)
- **Visual:** `"Server-Authoritative Architecture"` — Four clean engineering cards stacking sequentially on beats (`48.02s`, `49.11s`, `50.20s`, `51.29s`):
  1. `Next.js 14 + Zustand + Framer Motion` — `"Reactive UI & spring card physics"`
  2. `Express 5 + Socket.IO` — `"Per-player sanitized room state"`
  3. `UnoEngine (Node.js)` — `"108-card rules, Skip, Reverse, +2 / +4"`
  4. `Redis + MongoDB + WebRTC` — `"In-memory fallback, match history & P2P voice"`
- **Audio:** `click_003.ogg` (`48.00s`), `click_005.ogg` (`50.15s`), `impactSoft_medium_001.ogg` (`51.25s`, beat-locked to `51.29s`).

### SCENE 08 — Cinematic Closing (`54.0s → 60.0s`, `6.0s`)
- **Visual:** Fanned 4-color + Wild UNO cards flanking the centered `UNO MULTIPLAYER` lockup, `"2–8 players · Real-time multiplayer · No account needed"`, CTA `"Create a Room. Deal in Seconds."`, and subtle stack line `"Next.js 14 · Socket.IO · WebRTC"`.
- **Audio:** `impactBell_heavy_003.ogg` (`54.50s`); music fades smoothly (`57.5s → 60.0s`).
