# Phase 3 — Application Execution & Real Functionality Validation

## 1. Execution Environment & Service Startup
- **Backend Server (`backend/src/server.js`):** Started on port `3001` (`development` mode).
  - Connected successfully to local MongoDB (`mongodb://localhost:27017/uno`).
  - Redis (`redis://localhost:6379`) was not running locally; backend logged `Failed to connect to Redis. Running without Redis adapter` and seamlessly activated its built-in in-memory `Map` fallback (`roomService.js`, `playerService.js`).
- **Frontend Server (`next start -p 3000`):** Served the compiled production Next.js 14 build (`npm run build`).
- **Browser Validation Driver:** Headless Chrome (`chrome-headless-shell` v158.0.8127.107) with two isolated incognito `BrowserContext` sessions (**Maya** 🦊 and **Liam** 🦁) and fake media stream flags (`--use-fake-ui-for-media-stream --use-fake-device-for-media-stream`) to validate WebRTC voice controls cleanly without permission hangs.

---

## 2. REST API Verification Results

| Endpoint | Method | Expected | Observed Result |
|---|---|---|---|
| `/api/health` | `GET` | `200 OK` | `200` — `{"status":"ok","timestamp":"2027-01-01T17:32:07.126Z"}` |
| `/api/auth/login` | `POST` | `200` with JWT + `playerId` | `200` — `hasToken: true`, `playerId: true` |
| `/api/room/create` | `POST` | `201` with 6-char room code | `201` — `roomCode: "R5694T"` |
| `/api/room/R5694T` | `GET` | `200` with room metadata | `200` — `exists: true`, `status: "Lobby"` |
| `/` (Next.js App) | `GET` | `200` HTML shell | `200` |

---

## 3. Verified Real-World UI & Socket.IO Workflows

### Workflow 1 — Landing Screen & WebSocket Handshake
- **Starting State:** Browser opens `http://127.0.0.1:3000` (`/`).
- **User Action:** Page loads and invokes `connectSocket()`.
- **Application Response:** Socket.IO connects to `localhost:3001`; status badge transitions to `Server connected` with floating animated UNO cards (`FloatingCards`).
- **Visible Result:** `01_landing_home.png` (`Create Room`, `Join Room`, live connection status).
- **Why It Matters:** Confirms zero-account instant connection and live backend readiness before users create or join matches.

### Workflow 2 — Room Creation & Multi-Player Join Sync
- **Starting State:** Landing screen on two separate browser sessions (Maya and Liam).
- **User Action:** Maya clicks `Create Room`, keeps 🦊 avatar, enters `"Maya"`, and submits (`02_create_room_form.png`). Liam clicks `Join Room`, selects 🦁 avatar, enters `"Liam"` and room code `UUTN4S`, and joins.
- **Application Response:** Backend generates room `UUTN4S`, registers Maya as Host (`isReady: true`), joins Liam into room + voice room (`UUTN4S_voice`), and emits personalized `player_joined` and `room_update` events.
- **Visible Result:** Maya's lobby updates live from `Players (1/8)` to `Players (2/8)` with Liam's card and `"Liam joined the room"` in Room Chat.
- **Why It Matters:** Demonstrates instant room provisioning, shareable invite links, and multi-tab Socket.IO state synchronization.

### Workflow 3 — Live Lobby Chat, Ready Toggle & WebRTC Voice Controls
- **Starting State:** Both players in Lobby `/room/UUTN4S`.
- **User Action:** Liam types `"Ready for UNO!"` in Room Chat and clicks `Ready Up`.
- **Application Response:** Backend broadcasts `chat_message`, updates Liam's `isReady` to `true`, emits `player_ready` + `room_update`, and both clients enable WebRTC microphone streams (`Voice Active`, animated green `VoiceIndicator` on Maya's avatar).
- **Visible Result:** `03_lobby_multiplayer.png` shows `2/2 ready`, live chat message, `Voice Active`, and Maya's enabled `Start Game` button.
- **Why It Matters:** Verifies real-time social coordination and gating (`Start Game` unlocks only when all joined players are ready).

### Workflow 4 — Game Start, Authoritative Dealing & Turn-Based Card Play
- **Starting State:** 2/2 players ready in Lobby.
- **User Action:** Maya clicks `Start Game`. Across 8 simulated turns, active players play matching `.card-playable` cards or click the Draw Pile.
- **Application Response:** `UnoEngine.initializeGame()` shuffles 108 cards, deals 7 cards each, places a colored starting card (`+2` Red — automatically penalizing Maya +2 cards to 9 cards and advancing turn 1 to Liam!), and emits `game_started` + `turn_changed` + `timer_update`. Across 8 turns, `2` cards were played (e.g., Red `8` onto Red `+2`) and `6` cards were drawn from the deck, updating discard pile, active color indicator, hand sizes, and turn ownership in real time.
- **Visible Result:** `04_gameplay_active_turn.png` (Liam's turn with highlighted playable Red `8` and Blue `+2`, `29s` TurnTimer) and `06_gameplay_turn_and_chat.png` (after Red `8` played, turn transferred to Maya with open in-game `Chat` drawer).
- **Why It Matters:** Proves server-authoritative rule validation, hand privacy (opponents see only card backs + count), live countdown timer, and responsive in-game chat.

### Console & Error Audit
- **Maya Browser Page Errors:** `0` (`[]`)
- **Liam Browser Page Errors:** `0` (`[]`)

### Limitations Observed During Validation
- `Wild` card `ColorPickerModal` and `WinScreen` confetti did not trigger randomly during the 8-turn automated match because the shuffled starting hands only produced non-wild playable matches in those turns; both components were audited in source (`ColorPickerModal.tsx`, `WinScreen.tsx`) and are verified in TypeScript/production build.
- Redis was offline in the environment; all room state operated cleanly via the backend's in-memory fallback.
