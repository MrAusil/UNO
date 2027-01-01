# Hyperframes Composition Brief: UNO Multiplayer

## Objective
Create a polished 60-second launch and technical demonstration video for **UNO Multiplayer**.

## Output
- Composition directory: `BRAG_EXECUTION/brag-output/composition/`
- Rendered video: `BRAG_EXECUTION/brag-output/brag.mp4`
- Format: `landscape` — `1920x1080` at `30fps`
- Duration: `60s` (`1800` frames)

## Source Material
- Project root: `c:\Users\LENOVO\Desktop\UNO`
- Primary files read:
  - `src/app/page.tsx`, `src/app/layout.tsx`, `src/styles/globals.css`, `tailwind.config.ts`
  - `src/components/lobby/Lobby.tsx`, `src/components/game/GameBoard.tsx`, `src/components/game/GameTable.tsx`, `src/components/game/PlayerHand.tsx`, `src/components/cards/Card.tsx`, `src/components/cards/CardBack.tsx`, `src/components/game/ColorPickerModal.tsx`, `src/components/game/TurnTimer.tsx`, `src/components/game/UnoButton.tsx`, `src/components/VoiceControls.tsx`
  - `backend/src/game/unoEngine.js`, `backend/src/socket/socketEvents.js`, `backend/src/services/roomService.js`, `backend/src/socket/voiceHandlers.js`
- Product name: `UNO Multiplayer`
- Tagline / strongest claim: `"Play UNO online with friends"` / `"2–8 players · Real-time multiplayer · No account needed"`
- Key UI or visual moments to recreate / embed:
  - Real captured browser screenshots copied into `assets/screenshots/`:
    - `01_landing_home.png`
    - `02_create_room_form.png`
    - `03_lobby_multiplayer.png`
    - `04_gameplay_active_turn.png`
    - `06_gameplay_turn_and_chat.png`
  - Exact UNO card components (`.card-red`, `.card-blue`, `.card-green`, `.card-yellow`, `.card-wild`, tilted center oval, corner indices), `ColorPickerModal` 2×2 grid, `UNO!` pulsing button, and `TurnTimer` progress bar.
- Copy that must appear verbatim (grounded in project source):
  - `UNO`
  - `Play UNO online with friends`
  - `2–8 players · Real-time multiplayer · No account needed`
  - `Create Room` / `Join Room`
  - `Choose a Color`
  - `UNO!`

## Creative Direction
- Tone preset: `polished`
- Creative direction: crisp, high-contrast casino-dark tech product film
- Interpretation: Confident pacing with generous settled reading holds (`0.3s/word` floor), crisp `0.35–0.55s` GSAP entrances, staggered scene transitions (no muddy double exposures), and restrained audio accents.
- Angle: Put the viewer at the live emerald felt table using verified screenshots from a real two-player match (`Maya` 🦊 & `Liam` 🦁 in room `UUTN4S`) plus live animated UI cards and server-authoritative architecture proof.
- Hook: `"GAME NIGHT SHOULDN'T WAIT."` / `"No downloads. No accounts. Just deal."`
- Outro / punchline: `"UNO MULTIPLAYER"` — `"Create a Room. Deal in Seconds."`
- Avoid:
  - Generic SaaS language
  - Abstract filler visuals
  - Unimplemented feature claims (`stackDrawCards`, `forcePlay`, `gameSpeed` multiplier, multi-round series end)
  - Low-contrast gray text that fails WCAG AA

## Visual Identity
- Background: `#0D0D0D` (`bg-uno-dark`), emerald felt `radial-gradient(ellipse at center, #1a3a2a 0%, #0d1f16 70%, #080f0b 100%)`
- Surface cards: `#1A1A2E`, `#16213E`, `#0F3460`
- Text: `#FFFFFF` (primary), `#E2E8F0` / `#CBD5E1` (secondary — WCAG AA compliant)
- Accents: `#E63946` (Red), `#457B9D` (Blue), `#2A9D8F` (Green), `#E9C46A` (Yellow), `#6A0DAD` (Wild)
- Display font: `Georgia, 'Times New Roman', serif` for UNO hero emblem (matching rendered `page.tsx`), `'Impact', 'Arial Narrow', 'Segoe UI', sans-serif` / system display fallback
- Body font: `'Segoe UI', system-ui, -apple-system, sans-serif`; Mono: `'Consolas', 'Courier New', monospace` (offline-safe, zero CDN dependency)
- Visual references: `src/styles/globals.css`, `tailwind.config.ts`, `src/components/cards/Card.tsx`

## Storyboard
Use `BRAG_EXECUTION/brag-output/brag-plan.md` as the creative contract.

Scene summary:
1. Scene 1 — Cinematic Opening (`0.0s–5.5s`, `5.5s`) — Floating cards + `"GAME NIGHT SHOULDN'T WAIT."`
2. Scene 2 — The Problem (`5.5s–12.5s`, `7.0s`) — 3 staggered problem cards (`Account Walls`, `Client-Side Trust`, `Disconnected Voice`)
3. Scene 3 — Product Introduction (`12.5s–19.0s`, `6.5s`) — Hero `UNO` lockup + real `01_landing_home.png` screenshot
4. Scene 4 — Instant Lobby & Room Sync (`19.0s–27.5s`, `8.5s`) — Real `02_create_room_form.png` → `03_lobby_multiplayer.png` + 3 capability badges
5. Scene 5 — Live Table Gameplay (`27.5s–40.5s`, `13.0s`) — Real `04_gameplay_active_turn.png` + animated card play, `ColorPickerModal`, `UNO!` pulse + `06_gameplay_turn_and_chat.png`
6. Scene 6 — Real-World Applications (`40.5s–47.5s`, `7.0s`) — WebRTC P2P Voice indicator, Live Turn Timer bar, 2–8 Players Anywhere
7. Scene 7 — Technical Differentiation (`47.5s–54.0s`, `6.5s`) — 4-layer Server-Authoritative Architecture stack
8. Scene 8 — Cinematic Closing (`54.0s–60.0s`, `6.0s`) — Fanned UNO cards + `UNO MULTIPLAYER` CTA lockup

## Audio
- Audio role: steady clean bed (`0.32` volume) with motion-matched low-HF-risk SFX
- Audio arc: `1.0s` fade-in → crisp beat-locked hits across lobby/table/architecture → resonant closing bell → `2.5s` fade-out
- Music: `assets/music/happy-beats-business-moves-vol-12-by-ende-dot-app.mp3`
- Music cue guidance: `C:\Users\LENOVO\.gemini\config\skills\brag\assets\music\cues\happy-beats-business-moves-vol-12-by-ende-dot-app.music-cues.json` (`109.96 BPM`)
- Audio-reactive treatment: subtle; pre-extracted 30fps RMS/bass energy JSON (`assets/audio-envelope.json`) modulates ambient felt/crimson glow and active card shadow without strobing or waveform graphics.
- Audio-coupled moments:
  - `0.56s`: Opening beat hit (`impactSoft_medium_001.ogg`)
  - `6.56s / 7.64s / 8.74s`: Problem cards (`drop_001`, `drop_002`, `impactSoft_medium_004`)
  - `13.11s`: Product hero reveal (`impactBell_heavy_000.ogg`)
  - `20.75s / 22.93s / 25.11s`: Lobby transitions (`click_003`, `impactSoft_medium_002`, `drop_001`)
  - `32.74s / 35.47s / 37.65s / 39.29s`: Card slide, Wild click, card place, `UNO!` bong
  - `42.56s / 44.74s`: Voice switch & timer drop
  - `48.02s / 50.20s / 51.29s`: Architecture clicks & reveal thud
  - `54.57s`: Finale bell (`impactBell_heavy_003.ogg`)
- SFX analysis guidance: `C:\Users\LENOVO\.gemini\config\skills\brag\assets\sfx\sfx-analysis.md` (all selected SFX are `low` or `medium` HF risk)
- Audio files: copied locally into `BRAG_EXECUTION/brag-output/composition/assets/`
