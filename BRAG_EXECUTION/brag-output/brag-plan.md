# Brag Plan: UNO Multiplayer

## Step 1 Rubric (9-Question Audit)
1. **What is the app?**
   A real-time multiplayer UNO web application for 2–8 players with server-authoritative card validation, live turn timers, room chat, and built-in WebRTC peer-to-peer voice chat.
2. **What is the funniest or most impressive claim?**
   "2–8 players · Real-time multiplayer · No account needed" — paired with a server-authoritative 108-card engine that hides opponent hands, catches missed `UNO!` calls with a `Challenge!` penalty, and streams live P2P voice right inside the table.
3. **What is the visual hook?**
   Floating color-coded UNO cards (`#E63946`, `#457B9D`, `#2A9D8F`, `#E9C46A`, `#6A0DAD`) over a `#0D0D0D` dark backdrop transitioning into the radial emerald felt (`#1a3a2a` → `#080f0b`) game table with glowing playable cards.
4. **What should be shown from the actual UI?**
   The real landing page (`Server connected`), the 16-emoji avatar Create Room modal, the live `UUTN4S` multiplayer lobby (`2/2 ready`, `Voice Active`, live chat), and the active emerald felt `GameBoard` with real dealt cards, `+2` discard pile, `29s` turn timer, `ColorPickerModal`, `UNO!` pulse button, and in-game `Chat`.
5. **What is the shortest satisfying video?**
   Per explicit duration guidance (`60.0s`), 8 tight scenes deliver the full problem → real-app flow → architecture → payoff arc without rushing readability.
6. **What tone fits best?**
   - Preset: `polished` (with restrained `cinematic` weight)
   - Creative direction: crisp, high-contrast casino-dark tech product film
7. **What should the audio feel like?**
   Steady, clean instrumental bed (`happy-beats-business-moves-vol-12-by-ende-dot-app.mp3` at `109.96 BPM`) at `0.32` volume, paired with warm low-HF-risk Kenney SFX (`impactSoft_medium_*`, `impactBell_heavy_*`, `interface/click_*`, `interface/drop_*`, `casino/card-slide-1`, `casino/card-place-1`) locked to beat/strong cues, plus subtle RMS/bass glow reactivity.
8. **What should the share caption say?**
   Built UNO Multiplayer with Next.js 14, Socket.IO, and WebRTC: instant 6-character rooms, a server-authoritative 108-card engine, and built-in P2P voice chat with zero account sign-up.
9. **What's the user flow worth showing?**
   Create Room (pick emoji avatar + name) → Share 6-character room code & Ready Up in live Lobby with voice/chat → Start Match on emerald felt table (play matching card / Wild Color Picker / `UNO!` call & turn transfer).

---

## What is this app?
UNO Multiplayer is a Next.js 14 + Node.js/Socket.IO real-time multiplayer UNO game for 2–8 players with zero-account rooms, server-authoritative rule enforcement, and peer-to-peer WebRTC voice chat.

## The angle
Don't just describe a card game — put the viewer at the live emerald felt table. Show real multi-browser captures from room creation through active turn-by-turn card play, proving server-side hand isolation, live timer pressure, and integrated voice chat.

## Hook (first 2-3 seconds)
Deep dark `#0D0D0D` stage with drifting UNO cards and crisp typography: `"GAME NIGHT SHOULDN'T WAIT."` / `"No downloads. No accounts. Just deal."`

## Key moments (the middle)
- Instant 6-character room (`UUTN4S`) with 16 emoji avatars, live `Voice Active` speaking indicator, and `2/2 ready` lobby sync.
- Active emerald felt `GameBoard` where the server deals 7 cards, applies a starting `+2` penalty, and lights up only legal playable cards.
- Live animated card play → 4-color `Choose a Color` Wild selector → pulsing `UNO!` button + open in-game `Chat`.
- 4-layer server-authoritative architecture stack (`Next.js 14` → `Socket.IO` → `UnoEngine` → `Redis/MongoDB/WebRTC`).

## Outro / punchline
Fanned 4-color + Wild UNO cards framing `"UNO MULTIPLAYER"` — `"2–8 players · Real-time multiplayer · No account needed"` — `"Create a Room. Deal in Seconds."`

## User flow worth showing
1. Entry: Landing page (`Server connected`) → Create Room with emoji avatar (`Maya` 🦊).
2. Key Action: Second player (`Liam` 🦁) joins room `UUTN4S`, chats `"Ready for UNO!"`, toggles `Ready Up` (`2/2 ready`), Host clicks `Start Game`.
3. Result: Live felt `GameBoard` with server-enforced `+2`, highlighted playable Red `8` & Blue `+2`, card play updating discard pile & transferring turn, plus Wild color modal and `UNO!` call.

## Tone
- Preset: `polished`
- Creative direction: crisp, high-contrast casino-dark tech product film
- Interpretation: Confident holds that satisfy reading-time floors (`≥0.3s/word`), snappy `0.35–0.55s` entrances, clean crossfades/slides with zero muddy overlaps, and restrained audio accents.

## Format: landscape — 1920x1080
## Duration: 60s (explicit `--duration 60` per project scope)

## Visual identity (from the project)
- Background: `#0D0D0D` (root), `radial-gradient(ellipse at center, #1a3a2a 0%, #0d1f16 70%, #080f0b 100%)` (felt table), `#1A1A2E` / `#16213E` (cards/surfaces)
- Accent: `#E63946` (Red), `#457B9D` (Blue), `#2A9D8F` (Green), `#E9C46A` (Yellow), `#6A0DAD` (Wild)
- Text: `#FFFFFF`, `#E2E8F0`, `#CBD5E1` (WCAG AA compliant contrast on dark surfaces)
- Display font: `'Bebas Neue', 'Impact', 'Arial Narrow', sans-serif` (or `'Georgia', serif` for UNO hero emblem as rendered in `src/app/page.tsx`)
- Body font: `'DM Sans', 'Segoe UI', system-ui, sans-serif`; Mono: `'JetBrains Mono', 'Consolas', monospace`
- Strongest visual element: Real `GameBoard` felt table (`04_gameplay_active_turn.png`), `Card.tsx` gradients/ovals, `ColorPickerModal.tsx`, `UnoButton.tsx`, and `Lobby.tsx`.

## Share copy (draft)
Built UNO Multiplayer with Next.js 14, Socket.IO, and WebRTC: instant 6-character rooms, a server-authoritative 108-card engine, and built-in P2P voice chat with zero account sign-up.

## Audio direction
- Role: steady, clean instrumental bed with motion-matched tactile UI/card SFX
- Music: `happy-beats-business-moves-vol-12-by-ende-dot-app.mp3`
- Music treatment: start at `0.0s`, volume `0.32`, `1.0s` fade-in, `2.5s` fade-out at `57.5s → 60.0s`
- Music cue guidance: Precomputed preset `happy-beats-business-moves-vol-12-by-ende-dot-app.music-cues.json` (`109.96 BPM`). Strong cues locked: `8.74s` (Problem card 3), `13.11s` (Product hero reveal), `22.93s` (Lobby reveal), `32.74s` (Card slide/play transition), `42.56s` (Real-world voice/timer feature), `51.29s` (Architecture finish). Beat grid (`0.56, 1.09, 1.64, ...`) used for sequential card/tier arrivals.
- Audio-reactive treatment: subtle; per-frame RMS/bass envelope gently modulates radial background glow and active card border halo (no waveform bars or strobing).
- SFX posture: moderate, low high-frequency risk (`impactSoft_medium_*`, `impactBell_heavy_*`, `interface/click_*`, `interface/drop_*`, `casino/card-slide-1`, `casino/card-place-1`).
- Restraint rule: never stack bright high-risk SFX on rapid consecutive beats; keep SFX at `0.55–0.75` volume under the `0.32` music bed.

## Storyboard

### Scene 1 — Cinematic Opening — 5.5s (0.0s–5.5s)
Floating translucent UNO cards (`7`, `+4`, `+2`, `↺`, `⊘`, `W`) over `#0D0D0D` crimson radial glow. Headline `"GAME NIGHT SHOULDN'T WAIT."` + `"No downloads. No accounts. Just deal."`
Sequential/interaction: none (gentle ambient card float)
Audio intent: clean warm intro swell
Audio-coupled idea: soft impact (`impactSoft_medium_001.ogg`) on first beat `0.56s`
Music: steady, clean (`vol-12`)
Transition mood: clean → Scene 2

### Scene 2 — The Problem — 7.0s (5.5s–12.5s)
Headline `"Most browser games break where it counts."` followed by 3 problem cards: `Account Walls`, `Client-Side Trust`, `Disconnected Voice`.
Sequential/interaction: yes — 3 cards stagger in at beats `6.56s`, `7.64s`, and `8.74s` (strong beat) with ~1.08s spacing for comfortable reading.
Audio intent: grounded problem cadence
Audio-coupled idea: soft drop / medium thud per card arrival (`drop_001`, `drop_002`, `impactSoft_medium_004`)
Transition mood: clean → Scene 3

### Scene 3 — Product Introduction — 6.5s (12.5s–19.0s)
Hero lockup (`● MULTIPLAYER`, `UNO`, `"Play UNO online with friends in real time."`, `"2–8 players · No account needed"`) alongside framed real landing capture `01_landing_home.png`.
Sequential/interaction: hero badge + title reveal locked to `13.11s` strong cue.
Audio intent: confident product arrival
Audio-coupled idea: `impactBell_heavy_000.ogg` at `13.05s`
Transition mood: slide → Scene 4

### Scene 4 — Core Capabilities: Instant Lobby — 8.5s (19.0s–27.5s)
Real app showcase stepping from `02_create_room_form.png` (16 emoji avatars, `Maya`) to `03_lobby_multiplayer.png` (`Room UUTN4S`, `2/2 ready`, `Voice Active`, `"Ready for UNO!"` chat). Three feature badges (`6-Char Room Code`, `16 Emoji Avatars`, `Live Chat & Ready Sync`).
Sequential/interaction: yes — screenshot swap + 3 badges arrive on beats `20.75s`, `22.93s`, `25.11s`.
Audio intent: tactile setup clicks
Audio-coupled idea: `click_003` (`20.70s`), `impactSoft_medium_002` (`22.88s`), `drop_001` (`25.05s`)
Transition mood: dramatic → Scene 5

### Scene 5 — Live Practical Demonstration: Table Gameplay — 13.0s (27.5s–40.5s)
Part A (`27.5s–34.0s`): Real gameplay capture `04_gameplay_active_turn.png` on emerald felt (`+2` Red discard, `29s` timer, playable Red `8` & Blue `+2`).
Part B (`34.0s–40.5s`): Live animated Red `8` card play → Wild `+4` triggers 4-color `Choose a Color` modal (`ColorPickerModal`) → pulsing `UNO!` pill alongside `06_gameplay_turn_and_chat.png`.
Sequential/interaction: yes — simulated card play, color modal pop, and `UNO!` pulse.
Audio intent: playful card-table rhythm
Audio-coupled idea: `card-slide-1` (`32.70s`), `click_002` (`35.42s`), `card-place-1` (`37.60s`), `bong_001` (`39.24s`)
Transition mood: clean → Scene 6

### Scene 6 — Real-World Applications & Social Experience — 7.0s (40.5s–47.5s)
`"Built for Friend Nights, Remote Teams & Communities"` over 3 live UI cards: `WebRTC P2P Voice` (avatar speaking ring + `Voice Active`), `Live Turn Timer` (animated countdown bar), `2–8 Players Anywhere`.
Sequential/interaction: yes — 3 cards arrive at `41.47s`, `42.56s` (strong beat), `44.74s`.
Audio intent: polished feature cadence
Audio-coupled idea: `switch_007` (`42.50s`), `drop_002` (`44.70s`)
Transition mood: clean → Scene 7

### Scene 7 — Technical Differentiation — 6.5s (47.5s–54.0s)
`"Server-Authoritative Architecture"` — 4 grounded stack cards: `Next.js 14 + Zustand + Framer Motion`, `Express 5 + Socket.IO`, `UnoEngine (Node.js)`, `Redis + MongoDB + WebRTC`.
Sequential/interaction: yes — 4 rows arrive on beats `48.02s`, `49.11s`, `50.20s`, `51.29s` (every beat with short 2–4 word titles, held together until `54.0s`).
Audio intent: crisp engineering precision
Audio-coupled idea: `click_003` (`48.00s`), `click_005` (`50.15s`), `impactSoft_medium_001` (`51.25s`)
Transition mood: soft → Scene 8

### Scene 8 — Cinematic Closing — 6.0s (54.0s–60.0s)
Fanned 4-color + Wild UNO cards around `UNO MULTIPLAYER`, `"2–8 players · Real-time multiplayer · No account needed"`, CTA `"Create a Room. Deal in Seconds."`
Sequential/interaction: cards fan symmetrically on entrance (`54.0s–54.6s`), full lockup holds `>4.5s`.
Audio intent: warm resolving finale
Audio-coupled idea: `impactBell_heavy_003.ogg` at `54.50s`, smooth music fade-out `57.5s–60.0s`.
Transition mood: final fade out

**Music mood for this video:** polished
**Audio summary:** A steady 110 BPM corporate-clean groove carries real card-table clicks, soft thuds, and resonant bell reveals while driving a subtle crimson-and-emerald ambient glow across the entire 60-second showcase.
