# Comprehensive Interview Preparation & Codebase Defense Report: Real-Time Multiplayer UNO

**Candidate**: Arpit (2nd-Year B.Tech CSE)  
**Target Roles**: Full-Stack Engineer / Backend Engineer / Software Engineer Intern  
**Project**: Real-Time Multiplayer UNO Game with WebRTC Voice Chat  
**Primary Stack**: Next.js 14 (App Router), TypeScript, Node.js, Express.js, Socket.IO, Redis, MongoDB, WebRTC, Web Audio API, Tailwind CSS, Framer Motion, Zustand

---

## 1. Pitch Scripts

### 1.1 30-Second Elevator Pitch
> "I built a real-time multiplayer UNO web application supporting 2 to 8 concurrent players per room. The core challenge was eliminating client-side trust in a competitive card game, so I designed a server-authoritative state engine where all deck shuffles, draw mechanics, turn orders, and card validity checks execute strictly on a Node.js backend. State transitions synchronize instantly across clients via Socket.IO, active room sessions are cached in Redis for sub-millisecond retrieval, and completed matches persist to MongoDB. On top of that, I engineered peer-to-peer WebRTC spatial voice chat with Web Audio API frequency analysis for real-time speaking detection directly in the browser."

---

### 1.2 2-Minute Walkthrough
> "Good afternoon. As a 2nd-year CSE student, I wanted to tackle a systems project that moved beyond standard CRUD apps and forced me to master asynchronous event-driven networking, distributed caching, and browser multimedia APIs. I chose to build a full-featured real-time multiplayer UNO game.
> 
> The application is split into a Next.js 14 frontend and a Node.js/Express/Socket.IO backend. In real-time games, client-side game state is vulnerable to memory tampering, packet spoofing, and desynchronization. To solve this, I implemented a strict server-authoritative model. When a user plays a card or draws from the pile, the browser emits an action intent over WebSockets. The backend verifies three invariant conditions: first, whether it is actually that player's turn; second, whether the player holds that exact card in their server-side hand; and third, whether the card matches the active discard pile top or declared wild color. If validated, the state machine mutates the deck, triggers special card effects like skips, reverses, or draw penalties, and broadcasts an incremental delta to all room participants.
> 
> For performance and session resilience, active room states and socket-to-player sessions are stored in Redis with automated TTL expirations, minimizing memory leakage. Completed games are asynchronously committed to MongoDB for match analytics. Furthermore, to elevate the social multiplayer experience, I integrated full-mesh WebRTC voice chat using Socket.IO for SDP offer/answer and ICE candidate exchange, combined with the Web Audio API's AnalyserNode to sample microphone input frequency and power a visual speaking indicator.
> 
> Through this project, I gained practical hands-on experience in concurrency management, event loop architecture, WebRTC signaling states, and distributed caching strategies."

---

### 1.3 5-Minute Technical Deep Dive
> "If we dive under the hood, the architecture is driven by four core pillars: the event-driven transport layer, the stateful game engine, the data tier, and the peer-to-peer media pipeline.
> 
> **First, the Transport and State Synchronization Layer**:
> HTTP is fundamentally request-response and pull-based, which introduces unacceptable polling latency for a turn-based card game. We use Socket.IO over persistent WebSockets. On connection, an auth middleware in `backend/src/socket/socketMiddleware.js` parses JWT tokens or issues guest UUIDs, binding socket instances to verified `playerId` identifiers. Whenever a client interacts with the UI, they emit strongly-typed events like `play_card`, `draw_card`, or `call_uno`. The server-side dispatcher in `socketEvents.js` coordinates with the `UnoEngine` class in `backend/src/game/unoEngine.js`. 
> 
> **Second, the Game Engine and Invariant Enforcement**:
> In `unoEngine.js`, the standard 108-card UNO deck is generated using cryptographic UUIDs and randomized via the Fisher-Yates shuffle algorithm in `backend/src/utils/shuffle.js`. The engine maintains a single source of truth: `discardPile`, `deck`, `currentPlayerIndex`, and `direction` (which is +1 for clockwise and -1 for counter-clockwise). When `playCard()` executes, it runs strict invariant checks:
> 1. It confirms `playerIndex === currentPlayerIndex`.
> 2. It checks card ownership via `player.hand.findIndex(c => c.id === cardToPlay.id)`.
> 3. It checks card legality in `cardValidator.js` matching color, value, or wild status.
> If valid, it splices the card from the server hand, updates discard piles, evaluates win conditions, and calculates direction/turn shifts. Notably, in two-player games, the engine conditionally treats Reverse cards as Skips, matching official international rules.
> 
> **Third, Caching, Session Management, and Persistence**:
> Every millisecond matters when players are waiting for turn changes. Active rooms are cached in Redis under the key pattern `room:{roomCode}` with a 2-hour TTL in `backend/src/services/roomService.js`. Player sessions map to `player:{playerId}` with a 24-hour TTL in `playerService.js`. This decoupling allows instantaneous state reads. When a match concludes, the engine asynchronously invokes `saveGameToDb()` in `gameService.js`, pushing winner metadata, total moves, and match duration into MongoDB collections via Mongoose. If Redis is unavailable, the backend seamlessly falls back to in-memory `Map` instances, guaranteeing resilience in local development. We also integrated `@socket.io/redis-adapter` in `socketServer.js` to ensure pub/sub message broadcast capability across horizontally clustered Node.js processes.
> 
> **Fourth, WebRTC Voice Pipeline and Web Audio API**:
> Rather than routing heavy audio streams through our server, we implement a peer-to-peer mesh WebRTC architecture. Socket.IO acts purely as the signaling server, passing SDP offers, answers, and ICE candidates between clients. In `src/hooks/useVoiceChat.ts`, each client initializes an `RTCPeerConnection` using Google's public STUN servers (`stun:stun.l.google.com:19302`). For voice activity detection, the microphone `MediaStream` is routed into the browser's `AudioContext`. We attach an `AnalyserNode` with an FFT size of 256. Every 100 milliseconds, an interval pulls `getByteFrequencyData()`, calculates the average amplitude, and toggles a speaking state when volume crosses a threshold of 15, illuminating an animated pulse border around the speaker's avatar.
> 
> This project gave me direct insight into system boundaries: what belongs in memory, what belongs in a cache, what belongs on disk, and how to safeguard server integrity against adversarial client input."

---

### 1.4 Why Did You Build This, and Why This Stack?
* **Why build this?**
  "Most student projects are CRUD dashboards or e-commerce clones. I wanted a project with complex business logic, strict distributed state management, low-latency requirements, and multimedia streaming. Turn-based card games like UNO are deceptively complex: you have race conditions, state desync, edge-case rules (like challenging missed UNO calls and 2-player reverse mechanics), turn timers, disconnect recovery, and voice communication."
* **Why Next.js 14?**
  "Next.js gave us TypeScript safety, modern component-driven UI architecture, and fast routing. By keeping pages client-rendered (`'use client'`) where real-time socket connections live, we avoided hydration mismatches while benefiting from React 18's fine-grained state reactivity."
* **Why Node.js + Express + Socket.IO?**
  "Node's single-threaded, non-blocking I/O event loop is purpose-built for high-concurrency WebSocket connections. Socket.IO provides battle-tested reconnection logic, automatic transport fallback (polling to WebSocket), and room abstractions out of the box."
* **Why Redis?**
  "Reading and writing JSON room states on every single card play or turn tick to MongoDB would introduce disk I/O bottlenecks and high database contention. Redis stores active games in RAM with sub-millisecond latency and native TTL expiration."
* **Why MongoDB?**
  "Game histories have variable formats (different player counts, variable moves, flexible match settings). A document store like MongoDB matches our JSON game result structures naturally without requiring rigid relational schemas."
* **Why WebRTC?**
  "Routing audio through a central server requires significant server bandwidth and introduces latency. Direct peer-to-peer WebRTC mesh transfers audio directly between browsers with minimal server load."

---

## 2. Project Overview

### 2.1 Problem Statement & Solution
* **Problem**: Traditional web applications rely on stateless HTTP polling, which is too slow and inefficient for competitive turn-based games. Furthermore, naive client-side game logic allows bad actors to manipulate browser memory or send forged payloads to cheat.
* **Solution**: A real-time, event-driven web application featuring:
  1. A **server-authoritative game engine** where the backend holds private cards, validates every move, runs turn clocks, and broadcasts only verified updates.
  2. A **dual-layer storage architecture** using Redis for fast active state mutations and MongoDB for cold game history.
  3. Built-in **P2P spatial voice chat** that connects players without extra third-party voice servers.

---

### 2.2 Features List
1. **Lobby & Room Management**:
   - Dynamic 6-character room code generation (`roomController.js` and `socketEvents.js`).
   - Host configuration controls: max players (2–8), turn timers (10–90s), game speed, and toggleable rules.
   - Ready/Unready status toggling and host player kick functionality.
   - One-click invite link clipboard copying.
2. **Core UNO Game Mechanics**:
   - 108-card official deck generation (Numbers 0–9, Skip, Reverse, Draw Two, Wild, Wild Draw Four).
   - Fisher-Yates shuffle algorithm for draw pile creation and discard pile recycling.
   - Turn management with configurable countdown timer (auto-draw penalty upon expiration).
   - Direction reversal (clockwise/counter-clockwise), with 2-player Reverse-as-Skip logic.
   - Penalty cards: Draw Two (+2) and Wild Draw Four (+4) with turn skipping.
   - Dynamic Color Picker modal for Wild card plays.
   - Interactive UNO button and UNO Challenge mechanism (penalizing players who forget to call UNO).
3. **Audio & Visual Immersion**:
   - P2P WebRTC Voice Chat with mute/unmute controls and permission handling.
   - Real-time speaking detection using Web Audio API frequency analysis.
   - Synthesized procedural sound effects (card slide, draw, turn start, error, uno call) generated via Web Audio API oscillators—zero external MP3 assets needed.
   - Full Framer Motion animations: card fanning, hover glow, dealing transitions, and confetti victory effects.
4. **Chat & Social**:
   - Real-time room text chat with auto-scrolling, unread badges, and system activity logs.

---

### 2.3 Detailed Game Rules Implemented
| Rule / Card | Implementation in Code | File Reference |
| :--- | :--- | :--- |
| **Number Cards (0-9)** | Playable if color matches current color OR number matches top card. | `backend/src/utils/cardValidator.js:12-15` |
| **Skip** | Skips the next player in turn order; sets `nextPlayerSkip = true`. | `backend/src/game/unoEngine.js:149-150` |
| **Reverse** | Multiplies `direction` by -1. In a 2-player game, acts as a Skip. | `backend/src/game/unoEngine.js:143-148` |
| **Draw Two (+2)** | Forces next player to draw 2 cards and forfeits their turn. | `backend/src/game/unoEngine.js:151-153` & `gameLogic.js:34-39` |
| **Wild** | Can be played on any card. Player chooses new active color. | `backend/src/utils/cardValidator.js:9` & `gameLogic.js:28-31` |
| **Wild Draw Four (+4)**| Can be played on any card. Next player draws 4 cards and loses turn. | `backend/src/game/unoEngine.js:154-157` & `gameLogic.js:34-39` |
| **Deck Depletion** | When draw pile reaches 0, top discard card is preserved; remaining discard cards are shuffled to form a new deck. | `backend/src/game/unoEngine.js:85-90` |
| **UNO Call** | When holding 2 cards, a player calls UNO before/as they play down to 1. | `backend/src/game/gameLogic.js:84-94` |
| **UNO Challenge** | If an opponent has 1 card and did not call UNO, challenging them imposes a 2-card draw penalty. | `backend/src/socket/socketEvents.js:385-408` & `unoEngine.js:167-170` |
| **Turn Timer** | 20-second timer per turn. On timeout, server automatically draws a card for the player and advances turn. | `backend/src/socket/socketEvents.js:10-50` |
| **Win Condition** | First player to empty their hand triggers `gameOver: true`, stops timers, and saves stats to DB. | `backend/src/game/unoEngine.js:132-137` & `gameLogic.js:60-63` |

---

### 2.4 Tech Stack Rationale & Alternatives

| Technology | Purpose in Project | Why Chosen? | Viable Alternative & Tradeoff |
| :--- | :--- | :--- | :--- |
| **Next.js 14 (App Router)** | Frontend framework & UI rendering | React 18 support, TypeScript integration, unified asset loading, fast file-based routing. | **Vite + React SPA**: Faster dev server, smaller bundle, but lacks built-in server tooling and unified full-stack roadmap. |
| **Node.js & Express.js** | Backend API & HTTP server | Event-driven, non-blocking I/O model handles high-volume simultaneous WebSocket connections efficiently. | **Go (Gin/Fiber)** or **FastAPI**: Faster raw compute and lower memory footprint, but loses universal TypeScript/JS code sharing across client and server. |
| **Socket.IO** | Bi-directional real-time transport | Automatic reconnection, transport fallback (polling $\leftrightarrow$ WebSocket), built-in room abstractions. | **Raw WebSockets (`ws`)**: Lower overhead and zero library lock-in, but requires manually implementing heartbeat, reconnect backoff, and rooms. |
| **Redis** | In-memory session and room state cache | Sub-millisecond read/write speeds, native key expiration (TTL) for room cleanup, and horizontal pub/sub adapter. | **Memcached**: Fast key-value storage, but lacks complex data structures and built-in pub/sub clustering. |
| **MongoDB (Mongoose)** | Long-term game history persistence | Flexible document schema fits variable match structures (player rosters, moves, timestamps) without migrations. | **PostgreSQL**: Strong ACID guarantees and relational integrity, but requires strict relational tables for dynamic game event logs. |
| **WebRTC** | Peer-to-peer real-time voice chat | Browser-native, ultra-low latency audio streaming without incurring server audio processing costs. | **LiveKit / Agora**: Enterprise-grade SFU infrastructure, but incurs third-party cloud costs and adds vendor lock-in. |
| **Web Audio API** | Frequency analysis & procedural sounds | Native browser DSP: computes audio levels via `AnalyserNode` and generates procedural sounds without loading audio files. | **Howler.js**: Excellent audio file wrapper, but adds an external dependency and does not generate real-time frequency data. |
| **Zustand** | Client-side global state management | Minimal boilerplate, unopinionated, operates outside React lifecycle, no Context Provider hell. | **Redux Toolkit**: Proven enterprise state architecture, but excessively verbose for rapid event-driven UI updates. |
| **Framer Motion** | UI card and modal animations | Declarative spring physics, layout animations (`layout`), and automatic enter/exit transitions (`AnimatePresence`). | **Tailwind CSS Transitions**: Zero JavaScript footprint, but incapable of complex gesture tracking and layout reordering. |

---

## 3. Folder Structure & Key Files

```
UNO/
├── .env.example                     # Client environment template
├── .env.local                       # Local client environment variables
├── docker-compose.yml               # Root Docker compose (Mongo 7 & Redis 7)
├── next.config.js                   # Next.js bundler configuration
├── package.json                     # Frontend dependencies & scripts
├── tailwind.config.ts               # Custom UNO color palette & font configuration
├── tsconfig.json                    # Frontend TypeScript compiler options
│
├── backend/                         # Express & Socket.IO backend service
│   ├── .env                         # Backend environment variables
│   ├── package.json                 # Backend dependencies (Express, Redis, Socket.IO, Mongoose)
│   ├── docker/
│   │   ├── Dockerfile               # Node 18 Alpine multi-stage container file
│   │   └── docker-compose.yml       # Full stack container configuration
│   └── src/
│       ├── server.js                # HTTP server bootstrap, DB/Redis connection, Socket init
│       ├── app.js                   # Express app config, Helmet, CORS, RateLimiter, routes
│       ├── config/
│       │   ├── db.js                # Mongoose connection with error handling
│       │   ├── env.js               # Environment variable consolidation with fallbacks
│       │   └── redis.js             # Redis client initialization with in-memory fallback
│       ├── controllers/
│       │   ├── authController.js    # Anonymous JWT token issuance
│       │   └── roomController.js    # REST endpoints for room creation, joining, and lookup
│       ├── game/
│       │   ├── gameLogic.js         # Bridge layer: coordinates Redis state & UnoEngine mutations
│       │   └── unoEngine.js         # Core UNO state machine: deck dealing, turns, card execution
│       ├── middleware/
│       │   ├── authMiddleware.js    # Express HTTP Bearer JWT validator
│       │   ├── errorHandler.js      # Global Express catch-all error responder
│       │   └── rateLimiter.js       # express-rate-limit definitions for API & room creation
│       ├── models/
│       │   ├── GameHistory.js       # Mongoose schema for completed match analytics
│       │   ├── Room.js              # Mongoose schema for persistent room records
│       │   └── User.js              # Mongoose schema for user profiles (registered stats)
│       ├── routes/
│       │   ├── authRoutes.js        # /api/auth endpoints
│       │   ├── healthRoutes.js      # /api/health endpoint
│       │   └── roomRoutes.js        # /api/room endpoints (create, join, get)
│       ├── services/
│       │   ├── gameService.js       # DB persistence logic for completed games
│       │   ├── playerService.js     # Redis session operations (`player:${playerId}`)
│       │   └── roomService.js       # Redis room operations (`room:${roomCode}`)
│       ├── socket/
│       │   ├── socketEvents.js      # Main game socket listeners (play_card, draw, uno, timers)
│       │   ├── socketMiddleware.js  # Socket handshake JWT verification & session binding
│       │   ├── socketServer.js      # Socket.IO instance setup & Redis Adapter mounting
│       │   └── voiceHandlers.js     # WebRTC signaling relay (offer, answer, ICE candidates)
│       └── utils/
│           ├── cardValidator.js     # Pure validator matching colors, values, and wild status
│           ├── deckGenerator.js     # Creates the standard 108-card deck with UUIDs
│           ├── logger.js            # Winston logger with JSON formatting and file rotation
│           └── shuffle.js           # In-place Fisher-Yates shuffle implementation
│
└── src/                             # Next.js 14 Frontend client source
    ├── app/
    │   ├── layout.tsx               # Root layout, HTML meta tags, global font loading
    │   ├── page.tsx                 # Home landing page: Name input, Avatar select, Create/Join
    │   └── room/
    │       └── [roomCode]/
    │           └── page.tsx         # Dynamic room page: State switcher (Lobby <-> GameBoard)
    ├── components/
    │   ├── VoiceControls.tsx        # Mic mute/unmute floating pill with permission error states
    │   ├── VoiceIndicator.tsx       # Pulsing green visual indicator on active speaking avatars
    │   ├── animations/
    │   │   └── FloatingCards.tsx    # Decorative background floating animated cards
    │   ├── cards/
    │   │   ├── Card.tsx             # Interactive UNO card with gradient themes & glow effects
    │   │   └── CardBack.tsx         # UNO card back face with deck pile thickness visualization
    │   ├── game/
    │   │   ├── Chat.tsx             # Room chat drawer with unread counter and system messages
    │   │   ├── ColorPickerModal.tsx # 4-color selection modal for Wild card actions
    │   │   ├── GameBoard.tsx        # Main game layout: Header, Opponents, Table, Hand, Controls
    │   │   ├── GameTable.tsx        # Center table: Direction arrow, Discard pile, Clickable deck
    │   │   ├── OpponentPlayer.tsx   # Opponent avatar card, turn indicator, card back spread
    │   │   ├── PlayerHand.tsx       # Bottom interactive hand fanner with spring animations
    │   │   ├── TurnTimer.tsx        # Color-coded progress bar (green -> yellow -> pulsing red)
    │   │   ├── UnoButton.tsx        # Animated UNO call button & opponent challenge button
    │   │   └── WinScreen.tsx        # Victory/defeat modal with confetti and score breakdown
    │   ├── lobby/
    │   │   ├── Lobby.tsx            # Pre-game lobby: player grid, invite links, ready status
    │   │   └── RoomSettingsPanel.tsx# Host settings panel (turn duration, max players, speeds)
    │   └── ui/                      # Reusable UI atoms (Avatar, Badge, Button, Input, Modal)
    ├── hooks/
    │   ├── useGameState.ts          # Computes playable cards, active turn flags, timer percentage
    │   ├── useRoom.ts               # Room actions (createRoom, joinRoom, startGame, kickPlayer)
    │   ├── useSocket.ts             # Socket connection manager & event listener binder
    │   └── useVoiceChat.ts          # WebRTC peer connection manager & Web Audio analyser
    ├── lib/
    │   ├── api.ts                   # Fetch wrapper for HTTP endpoints
    │   ├── constants.ts             # Card colors, hex codes, labels, socket event strings
    │   ├── normalizers.ts           # Adapts backend snake_case payloads into frontend types
    │   └── socket.ts                # Socket.IO client singleton factory and connection hook
    ├── store/
    │   ├── gameStore.ts             # Zustand store: Room metadata, GameState, Chat, Modals
    │   ├── playerStore.ts           # Zustand store: Local player, private hand, LocalStorage sync
    │   ├── socketStore.ts           # Zustand store: Socket connection status and latency ping
    │   └── voiceStore.ts            # Zustand store: Mic state, speaking map, toggle action
    ├── styles/
    │   └── globals.css              # Custom Tailwind classes, noise overlay, card styles
    ├── types/                       # TypeScript definitions for Game, Player, Room, Sockets
    └── utils/
        ├── animationUtils.ts        # Framer Motion transition variant objects
        ├── cardUtils.ts             # Client-side playable checks, color sorting, hex lookups
        └── soundManager.ts          # Procedural Web Audio API sound generator
```

---

### 3.1 Top 10 Files You MUST Know Inside Out

1. **`backend/src/game/unoEngine.js`**:
   * *Why*: This is the heart of the game. It controls card initialization, deck reshuffling, turn advancing, skip/reverse mechanics, draw penalties, and win checks.
2. **`backend/src/socket/socketEvents.js`**:
   * *Why*: The central real-time event dispatcher. Handles `play_card`, `draw_card`, `call_uno`, `challenge_uno`, turn timer timeouts, and disconnect timers.
3. **`backend/src/services/roomService.js`**:
   * *Why*: Directly defends Resume Claim 3. Demonstrates Redis key structuring (`room:${roomCode}`), 2-hour TTL caching, JSON serialization, and memory fallback.
4. **`backend/src/socket/socketMiddleware.js`**:
   * *Why*: Directly defends Resume Claim 4. Shows how incoming WebSocket connections are authenticated, assigned a verified identity, and bound to existing rooms.
5. **`backend/src/game/gameLogic.js`**:
   * *Why*: The coordinator layer connecting the stateless `UnoEngine` to the stateful Redis cache and triggering MongoDB persistence on game completion.
6. **`backend/src/socket/voiceHandlers.js`**:
   * *Why*: The backend signaling hub for WebRTC. Relays SDP offers, answers, and ICE candidates between browser peers in isolated `_voice` rooms.
7. **`src/hooks/useVoiceChat.ts`**:
   * *Why*: Directly defends Resume Claim 2. Implements WebRTC mesh peer creation, STUN servers, track additions, and Web Audio API frequency analysis for voice detection.
8. **`src/hooks/useSocket.ts`**:
   * *Why*: The frontend event bridge. Listens to all server events, runs normalizers, triggers procedural sounds, and mutates Zustand stores.
9. **`backend/src/utils/cardValidator.js`**:
   * *Why*: Explains server-side move verification logic in 20 clean lines. Proves card spoofing prevention.
10. **`src/lib/normalizers.ts`**:
    * *Why*: Shows architectural maturity. Sanitizes and normalizes raw backend socket payloads into strictly typed client-side models.

---

## 4. Architecture & System Design

### 4.1 Full System Architecture Diagram

```mermaid
flowchart TD
    subgraph Clients["Browser Clients (2 to 8 Players)"]
        ClientA["Player A (Next.js 14 / Zustand)"]
        ClientB["Player B (Next.js 14 / Zustand)"]
        ClientC["Player C (Next.js 14 / Zustand)"]
    end

    subgraph Edge["Network & Discovery"]
        STUN["Google STUN Servers<br/>(stun.l.google.com:19302)"]
    end

    subgraph BackendApp["Node.js / Express Server (:3001)"]
        HTTPRouter["Express REST Router<br/>/api/room, /api/auth, /api/health"]
        RateLimit["Rate Limiter<br/>express-rate-limit"]
        
        subgraph SocketLayer["Socket.IO Server Layer"]
            SockAuth["socketAuthMiddleware<br/>(JWT / UUID Verification)"]
            SockDisp["socketEvents.js<br/>(play_card, draw_card, call_uno)"]
            VoiceRelay["voiceHandlers.js<br/>(SDP / ICE Candidate Relay)"]
            TurnTimers["Turn Timer Map<br/>(20s Timeout Engine)"]
        end

        subgraph CoreGame["Game Execution Engine"]
            GameLogic["gameLogic.js"]
            UnoEng["UnoEngine Class<br/>(State Transitions & Rule Checks)"]
            CardVal["cardValidator.js"]
            DeckGen["deckGenerator.js / shuffle.js"]
        end

        subgraph ServiceLayer["Service Abstractions"]
            RoomSvc["roomService.js"]
            PlayerSvc["playerService.js"]
            GameSvc["gameService.js"]
        end
    end

    subgraph DataTier["Data Persistence Tier"]
        RedisCluster[("Redis 7 Cache<br/>room:CODE (TTL 2h)<br/>player:ID (TTL 24h)<br/>Socket.IO Pub/Sub Adapter")]
        MongoStore[("MongoDB 7 Database<br/>Collections: games, rooms, users")]
    end

    %% Client to Backend Signaling & REST
    ClientA -- "HTTP REST (Health, Create Room)" --> HTTPRouter
    HTTPRouter --> RateLimit
    ClientA <== "WebSocket (Socket.IO duplex)" ==> SockAuth
    ClientB <== "WebSocket (Socket.IO duplex)" ==> SockAuth
    ClientC <== "WebSocket (Socket.IO duplex)" ==> SockAuth

    SockAuth --> SockDisp
    SockAuth --> VoiceRelay
    SockDisp <--> TurnTimers
    SockDisp --> GameLogic
    GameLogic --> UnoEng
    UnoEng --> CardVal
    UnoEng --> DeckGen

    %% Services to Storage
    GameLogic --> RoomSvc
    GameLogic --> PlayerSvc
    GameLogic --> GameSvc

    RoomSvc <== "GET / SET / EXPIRE" ==> RedisCluster
    PlayerSvc <== "GET / SET / EXPIRE" ==> RedisCluster
    GameSvc -- "create() on Game Over" --> MongoStore
    SocketLayer <.. "Redis Adapter Pub/Sub" ..> RedisCluster

    %% WebRTC Signaling & P2P Media
    ClientA -. "1. ICE / SDP Signaling via Socket.IO" .- VoiceRelay
    ClientB -. "1. ICE / SDP Signaling via Socket.IO" .- VoiceRelay
    ClientA <-. "2. NAT Traversal Binding" .-> STUN
    ClientB <-. "2. NAT Traversal Binding" .-> STUN
    ClientA <=== "3. Direct P2P WebRTC Media (Mesh Audio)" ===> ClientB
    ClientB <=== "Direct P2P WebRTC Media (Mesh Audio)" ===> ClientC
    ClientA <=== "Direct P2P WebRTC Media (Mesh Audio)" ===> ClientC
```

---

### 4.2 REST vs. WebSockets: Communication Breakdown

In this project, we intentionally split network responsibilities between REST and WebSockets:

| Communication Type | Protocol | Endpoints / Events | Why this protocol was chosen? |
| :--- | :--- | :--- | :--- |
| **REST (HTTP/1.1)** | Request / Response | `POST /api/room/create`<br/>`POST /api/room/join`<br/>`GET /api/room/:code`<br/>`POST /api/auth/anonymous`<br/>`GET /api/health` | **Idempotent / Pre-connection tasks**: Checking server health, validating room existence before loading page bundles, and standard rate-limiting. Perfect for stateless discovery. |
| **Sockets (WebSocket)**| Full-Duplex Persistent TCP | `play_card`, `draw_card`, `call_uno`, `room_update`, `turn_changed`, `cards_drawn` | **Sub-50ms latency & Server Push**: Essential for interactive gaming. When Player A plays a card, the server must push state updates immediately to Players B, C, and D without them polling. |
| **WebRTC P2P (UDP)** | SRTP / DTLS | Audio Media Tracks | **Zero-hop latency & Zero server load**: Audio flows directly between browsers over UDP. Passing multi-party raw audio through Node.js would saturate server network bandwidth. |

---

### 4.3 Deployment Setup & Environment Variables

* **Local Environment**:
  - `docker-compose.yml` spins up `mongo:7` on port `27017` and `redis:7` on port `6379`.
  - Next.js runs on port `3000` via `npm run dev`.
  - Express/Socket.IO backend runs on port `3001` via `nodemon src/server.js`.
* **Containerized Deployment**:
  - `backend/docker/Dockerfile` provides a production-ready Node 18 Alpine image with `--production` dependencies.
  - `backend/docker/docker-compose.yml` networks the backend, MongoDB container, and Redis container on a shared Docker bridge network.

#### Critical Environment Variables
* **Frontend (`.env.local`)**:
  - `NEXT_PUBLIC_API_URL=http://localhost:3001` (Target backend REST API)
  - `NEXT_PUBLIC_SOCKET_URL=http://localhost:3001` (Target backend Socket.IO gateway)
* **Backend (`backend/.env`)**:
  - `PORT=3001`
  - `MONGO_URI=mongodb://localhost:27017/uno`
  - `REDIS_URL=redis://localhost:6379`
  - `JWT_SECRET=super_secret_jwt_key`
  - `CLIENT_URL=http://localhost:3000` (Enforced in CORS & Socket.IO config)
  - `NODE_ENV=development`

---

## 5. Game Engine and Server-Authoritative State (Defending Resume Claim 1)

### 5.1 Complete Game State Object
The entire room and game state is modeled as a unified JSON object defined in `backend/src/services/roomService.js` and mutated by `unoEngine.js`:

```typescript
interface ServerRoomState {
  roomCode: string;               // 6-character unique alphanumeric room ID
  hostId: string;                 // playerId of the room creator
  status: 'Lobby' | 'In Game' | 'Finished';
  maxPlayers: number;             // Maximum allowed players (default: 8)
  createdAt: number;              // Epoch timestamp in milliseconds
  settings: {
    maxPlayers: number;           // Configurable limit (2-8)
    turnTimer: number;            // Turn timeout in seconds (default: 30)
    maxRounds: number;            // Total rounds (default: 1)
    gameSpeed: 'slow' | 'normal' | 'fast';
    stackDrawCards: boolean;      // Feature flag for stacking +2/+4
    forcePlay: boolean;           // Feature flag to force play drawn card
  };
  players: Array<{
    playerId: string;             // UUID v4
    username: string;             // Display name
    avatar: string;               // Emoji avatar
    hand: Array<{                 // Server-held private card collection
      id: string;                 // UUID v4
      color: 'red' | 'blue' | 'green' | 'yellow' | 'wild';
      value: '0'..'9' | 'skip' | 'reverse' | 'draw_two' | 'wild' | 'wild_draw_four';
    }>;
    calledUNO: boolean;           // True if player pressed UNO button
    connected: boolean;           // True if socket is currently active
    isReady: boolean;             // Lobby readiness flag
  }>;
  gameState: {
    deck: Array<Card>;            // Draw pile cards remaining
    discardPile: Array<Card>;     // Played cards (last index is top of discard)
    currentPlayerIndex: number;   // Index into the players array
    direction: 1 | -1;            // 1 for clockwise, -1 for counter-clockwise
    currentColor: 'red' | 'blue' | 'green' | 'yellow' | null; // Active color
    startTime: number;            // Match start timestamp
    endTime: number | null;       // Match end timestamp
    winner: Player | null;        // Winning player object
    totalMoves: number;           // Move counter for analytics
  } | null;
}
```

---

### 5.2 Complete Socket.IO Event Reference Table

| Event Name | Direction | Payload Structure | Handler Location | Functional Description |
| :--- | :---: | :--- | :--- | :--- |
| `create_room` | $C \to S$ | `{ playerName, avatar, settings }` | `socketEvents.js:90` | Generates 6-char code, creates room in Redis, joins socket room. |
| `join_room` | $C \to S$ | `{ roomCode, playerName, avatar }` | `socketEvents.js:122` | Validates room status; adds player or marks reconnected; syncs state. |
| `leave_room` | $C \to S$ | `{ roomCode }` | `socketEvents.js:169` | Removes player from room, leaves socket room, broadcasts `player_left`. |
| `start_game` | $C \to S$ | `{ roomCode }` | `socketEvents.js:195` | Validates $\ge 2$ players, initializes deck, deals 7 cards, starts turn timer. |
| `play_card` | $C \to S$ | `{ roomCode, cardId, chosenColor }`| `socketEvents.js:224` | Validates turn, card presence, card match; mutates deck; checks win. |
| `draw_card` | $C \to S$ | `{ roomCode }` | `socketEvents.js:263` | Draws 1 card from deck, passes turn to next player, resets turn timer. |
| `call_uno` | $C \to S$ | `{ roomCode }` | `socketEvents.js:293` | Sets `calledUNO = true` on player holding $\le 2$ cards. |
| `challenge_uno`| $C \to S$ | `{ targetPlayerId }` | `socketEvents.js:385` | Catches player with 1 card who failed to call UNO; imposes 2-card penalty. |
| `set_ready` | $C \to S$ | `{ isReady }` | `socketEvents.js:327` | Toggles player readiness flag in lobby. |
| `update_settings`|$C \to S$| `settings` | `socketEvents.js:347` | Updates room configurations (Host only). |
| `kick_player` | $C \to S$ | `{ playerId }` | `socketEvents.js:366` | Ejects player from room and session (Host only). |
| `send_chat` | $C \to S$ | `{ roomCode, message }` | `socketEvents.js:310` | Relays chat message to room participants. |
| `join_voice` | $C \to S$ | `{ roomCode }` | `voiceHandlers.js:6` | Adds socket to WebRTC voice signaling room (`${code}_voice`). |
| `leave_voice` | $C \to S$ | `{ roomCode }` | `voiceHandlers.js:33` | Leaves voice signaling room; notifies peers. |
| `webrtc_offer` | $C \leftrightarrow S$| `{ targetSocketId, offer }` | `voiceHandlers.js:55` | Relays SDP offer to specific peer socket. |
| `webrtc_answer`| $C \leftrightarrow S$| `{ targetSocketId, answer }`| `voiceHandlers.js:66` | Relays SDP answer back to offer initiator. |
| `webrtc_ice_candidate`|$C \leftrightarrow S$| `{ targetSocketId, candidate }` | `voiceHandlers.js:77` | Relays ICE candidate for NAT traversal. |
| `room_update` | $S \to C$ | `{ roomState }` | Broadcast | Dispatches complete synchronized room state to all clients. |
| `turn_changed` | $S \to C$ | `{ currentPlayerId, timer, roomState }`| Broadcast | Notifies room of active player index and starts countdown. |
| `cards_drawn` | $S \to C$ | `{ playerId, numCards, drawnCards, roomState }`| Broadcast | Broadcasts card draw event to room. |
| `game_over` | $S \to C$ | `{ winner, roomState }` | Broadcast | Signals game termination and triggers victory modal. |

---

### 5.3 Step-by-Step Sequence Diagram: "Player Plays a Card"

```mermaid
sequenceDiagram
    autonumber
    actor Player as Player A (Browser)
    participant SocketClient as useSocket / useRoom (Client)
    participant Server as SocketServer (socketEvents.js)
    participant Logic as gameLogic.js
    participant Engine as UnoEngine (unoEngine.js)
    participant Redis as Redis Cache
    actor Opponent as Player B (Opponent)

    Player->>SocketClient: Clicks Card (e.g. Red 5)
    SocketClient->>Server: emit("play_card", { cardId: "uuid-123" })
    
    Server->>Redis: getRoomState(roomCode)
    Redis-->>Server: Return roomState JSON
    
    Server->>Logic: playCard(roomCode, playerId, card, chosenColor)
    Logic->>Engine: new UnoEngine(roomState)
    Logic->>Engine: engine.playCard(playerId, card)
    
    rect rgb(30, 40, 60)
        Note over Engine: Server Invariant Validation
        Engine->>Engine: Verify player.id === currentPlayer.id
        Engine->>Engine: Verify card is in player.hand
        Engine->>Engine: Verify isValidPlay(card, topCard, currentColor)
    end

    alt Card Invalid or Wrong Turn
        Engine-->>Server: throw Error("Not your turn" / "Invalid card")
        Server-->>SocketClient: callback({ error: "Invalid card played" })
        SocketClient->>Player: Trigger shake animation & error sound
    else Validation Passes
        Engine->>Engine: Spliced card from player.hand
        Engine->>Engine: Push card to discardPile
        Engine->>Engine: Apply effects (Skip, Reverse, +2, +4)
        Engine->>Engine: Calculate next player index
        Engine-->>Logic: Return { cardPlayed, gameOver: false }
        
        Logic->>Redis: updateRoomState(roomCode, updatedState)
        Redis-->>Logic: OK (TTL refreshed to 2h)
        
        Logic-->>Server: Return updated roomState
        
        par Broadcast State Delta
            Server->>SocketClient: emit("card_played", { card, roomState })
            Server->>Opponent: emit("card_played", { card, roomState })
        and Broadcast Turn Transition
            Server->>SocketClient: emit("turn_changed", { currentPlayerId, timer: 20 })
            Server->>Opponent: emit("turn_changed", { currentPlayerId, timer: 20 })
        end

        Server->>Server: Reset & restart 20s turn timer in memory
        SocketClient->>Player: Remove card from local hand & play sound
        Opponent->>Opponent: Animate card to discard pile & update card count
    end
```

---

## 6. Security and Validation (Defending Resume Claim 4)

### 6.1 Validation Checks on Every Move

Here is the exact code executing inside `backend/src/game/unoEngine.js` lines 104–124:

```javascript
// backend/src/game/unoEngine.js (Lines 104-124)
playCard(playerId, cardToPlay) {
    const playerIndex = this.roomState.gameState.currentPlayerIndex;
    const player = this.roomState.players[playerIndex];

    // Check 1: Turn Ownership Invariant
    if (player.playerId !== playerId) {
        throw new Error('Not your turn');
    }

    // Check 2: Card Ownership Invariant
    const cardIndex = player.hand.findIndex(c => c.id === cardToPlay.id);
    if (cardIndex === -1) {
        throw new Error('Card not in hand');
    }

    const topCard = this.roomState.gameState.discardPile[this.roomState.gameState.discardPile.length - 1];
    const currentColor = this.roomState.gameState.currentColor;

    // Check 3: Legal Move Rule Invariant
    if (!isValidPlay(cardToPlay, topCard, currentColor)) {
        throw new Error('Invalid card played');
    }
    // ... execution continues
```

And in `backend/src/utils/cardValidator.js`:

```javascript
// backend/src/utils/cardValidator.js (Lines 7-18)
const isValidPlay = (playedCard, topCard, currentColor) => {
    // Wild cards can always be played
    if (playedCard.color === 'wild') return true;

    // If colors match (or match the active declared color from a previous Wild)
    if (playedCard.color === currentColor) return true;

    // If values match (e.g., played a Red 5 on a Blue 5, or Red Skip on Blue Skip)
    if (playedCard.value === topCard.value) return true;

    return false;
};
```

---

### 6.2 Explaining Card Spoofing & Turn Hijacking to an Interviewer

* **Card Spoofing**:
  - *How an attacker exploits a naive system*: In a client-authoritative game, the browser tells the server: *"I just played a Wild Draw Four."* A user opens browser DevTools, edits the JavaScript memory or emits a WebSocket packet with an invented card object `{ id: 'fake-id', color: 'wild', value: 'wild_draw_four' }`. If the server simply accepts the client's payload, the player can empty their hand instantly.
  - *How our code stops it*: In `unoEngine.js:113`, the server searches the player's server-managed hand stored in Redis. If the card ID does not exist in the server's record of their hand, the move is rejected (`'Card not in hand'`). The client cannot manufacture cards out of thin air.
* **Turn Hijacking**:
  - *How an attacker exploits a naive system*: An attacker rapidly floods `play_card` events out of turn, or sends requests pretending to be another player by altering payload parameters (`{ playerId: 'victim-id' }`).
  - *How our code stops it*: In `socketMiddleware.js:15-16`, the user's `playerId` is cryptographically validated via JWT (or assigned by UUID upon socket connection) and stored directly on `socket.user`. When `play_card` is called, the server ignores any client-supplied player ID and uses `socket.user.playerId`. It then checks `player.playerId !== playerId` against `roomState.gameState.currentPlayerIndex`. If it is not their turn, it immediately throws `'Not your turn'`.

---

### 6.3 Hand Concealment Audit (Crucial Honest Interview Finding!)
* **The Reality in Code**:
  Look at `backend/src/socket/socketEvents.js:206-209`:
  ```javascript
  // Inform about custom states like hand contents individually if we don't want to broadcast everyone's hands.
  // However, typical lightweight implementation sends whole state, but frontend hides other hands.
  // Better API: send specific `cards_dealt` to each socket.
  ```
  When the server emits `room_update`, it sends the entire `roomState` object, which contains the `players` array, and **each player object contains their full `hand` array**!
  The frontend in `OpponentPlayer.tsx:78` only renders the card *back* based on `player.cardCount`, hiding the cards visually. However, anyone inspecting the WebSocket Frames in Chrome DevTools Network Tab can view every opponent's hand in the JSON payload!
* **How to answer this gracefully in an interview**:
  > *"While our engine strictly prevents card spoofing and turn hijacking, our current broadcast implementation exhibits a data leakage vulnerability: the server broadcasts the full roomState JSON, relying on the client UI to suppress opponent cards. A tech-savvy user inspecting WebSocket frames can see opponents' cards. In a production refactor, I would sanitize the state before broadcast—mapping opponent hands to an integer count (`cardCount: hand.length`) and emitting a private `hand_sync` event containing card objects solely to the individual socket owner."*

---

### 6.4 Security Vulnerability Ranking & Remediation

| Rank | Vulnerability | Severity | Impact | Concrete Code Fix |
| :---: | :--- | :---: | :--- | :--- |
| **1** | **Hand Exposure via State Broadcast** | **High** | Opponents' cards can be read via WebSocket frame inspection. | In `socketEvents.js`, create a `sanitizeRoomState(roomState, targetPlayerId)` function that masks other players' `hand` arrays to simple lengths before broadcasting. |
| **2** | **Socket Event Rate Limiting Missing** | **High** | Malicious users can flood `play_card` or `draw_card`, causing high CPU loops or Redis write contention. | Integrate `rate-limiter-flexible` with Redis on socket middleware level, throttling sockets to max 5 events per second. |
| **3** | **State Race Conditions / No Locks** | **Medium** | Simultaneous events (e.g. quick double-clicks) can trigger read-modify-write collisions in Redis. | Use Redis Lua scripts or Redlock/distributed locks (`redis-lock`) to make state reads and updates atomic per `roomCode`. |
| **4** | **Room Code Brute-Forcing** | **Medium** | 6-character room codes (`Math.random().toString(36)`) can be enumerated by automated scrapers. | Add brute-force IP throttling on `join_room` socket attempts, and use cryptographically secure random strings (`crypto.randomBytes`). |
| **5** | **Anonymous JWT Secret Default** | **Low** | `env.js` defaults `JWT_SECRET` to a fallback string if missing from `.env`. | Enforce fatal process exit (`process.exit(1)`) on startup if `JWT_SECRET` is not explicitly set in production. |

---

## 7. Redis and MongoDB (Defending Resume Claim 3)

### 7.1 Redis Key Patterns & Data Structures

| Key Pattern | Data Structure | TTL | Purpose | Lifecycle Trigger |
| :--- | :---: | :---: | :--- | :--- |
| `room:${roomCode}` | Stringified JSON | 7200s (2 Hours) | Stores the active game and room state (`roomState`). | Created in `roomService.createRoom()`, updated on every move/join/leave, deleted when game finishes or expires. |
| `player:${playerId}`| Stringified JSON | 86400s (24 Hours)| Stores `{ socketId, roomCode }` for session reattachment. | Set on room join/create in `playerService.savePlayerSession()`, removed on voluntary room leave. |
| `socket.io#/#*` | Redis Pub/Sub channels | None (Managed by adapter) | Cluster IPC channels for Socket.IO event broadcasting. | Automatically maintained by `@socket.io/redis-adapter` when initialized in `socketServer.js`. |

---

### 7.2 MongoDB Schemas & Indexes

The project defines three Mongoose models in `backend/src/models/`:

#### 1. `GameHistory` (`models/GameHistory.js`)
```javascript
const gameHistorySchema = new mongoose.Schema({
    roomCode: { type: String, required: true },
    players:  [{ type: String }],               // Array of player usernames
    winner:   { type: String },                 // Winning player username
    duration: { type: Number },                 // Match duration in seconds
    moves:    { type: Number }                  // Total cards played/drawn
}, { timestamps: true });
```
*Indexes*: Automatically indexes `_id`. In production, we should add `{ roomCode: 1, createdAt: -1 }`.

#### 2. `Room` (`models/Room.js`)
```javascript
const roomSchema = new mongoose.Schema({
    roomCode: { type: String, required: true, unique: true },
    host:     { type: String, required: true },
    players:  [{ type: String }],
    status:   { type: String, enum: ['Lobby', 'In Game', 'Finished'], default: 'Lobby' }
}, { timestamps: true });
```
*Indexes*: Unique index on `roomCode`.

#### 3. `User` (`models/User.js`)
```javascript
const userSchema = new mongoose.Schema({
    username:    { type: String, required: true, unique: true },
    avatar:      { type: String, default: 'default-avatar.png' },
    gamesPlayed: { type: Number, default: 0 },
    gamesWon:    { type: Number, default: 0 }
}, { timestamps: true });
```
*Audit Note*: `User.js` is currently an orphaned schema—users participate as guests via UUIDs without writing to this collection.

---

### 7.3 Data Flow Between Redis and MongoDB

```mermaid
flowchart LR
    subgraph RAM["In-Memory / Fast Cache (Redis)"]
        ActiveRoom["Active Room State<br/>room:CODE<br/>(Reads/Writes on every move)"]
        PlayerSess["Player Session<br/>player:ID<br/>(Socket mappings)"]
    end

    subgraph Cold["Persistent Disk (MongoDB)"]
        MatchRecord["GameHistory Collection<br/>(Analytics, Winner, Moves)"]
        RoomRecord["Room Collection<br/>(Archival status)"]
    end

    ActiveRoom -- "Game Over Triggered<br/>(unoEngine:136 -> gameLogic:61)" --> MatchRecord
    ActiveRoom -- "findOneAndUpdate({ roomCode })" --> RoomRecord
```

1. **During Play**: 100% of state transactions execute against Redis (`roomService.js`). MongoDB is never touched during card plays to avoid disk latency and write locks.
2. **On Game Completion**: When `result.gameOver === true` in `backend/src/game/gameLogic.js:60-62`, `saveGameToDb(engine.roomState)` is called asynchronously in `backend/src/services/gameService.js`.
3. **Failure Handling**: The DB write is wrapped in a `try/catch` block. If MongoDB is temporarily unreachable, the error is logged to Winston (`logger.error`), but the socket response is not blocked, ensuring the user's victory screen still renders smoothly.

---

### 7.4 Server Restarts & Session Recovery
* **If the Server Restarts**:
  - Because state resides in Redis (assuming a standard Redis instance with RDB/AOF persistence enabled), the active room state survives a Node.js process restart!
  - When clients reconnect, the socket connection sends the JWT token in `socket.handshake.auth.token`.
  - `socketMiddleware.js:19-22` executes `playerService.getPlayerSession(decoded.playerId)`. If found, it recovers `socket.roomCode = session.roomCode`.
  - When the client emits `join_room`, `socketEvents.js:151` recognizes the existing player ID and calls `gameLogic.handleReconnect()`, switching `player.connected = true` and broadcasting the restored room state without losing progress!

---

### 7.5 Horizontal Scaling: Is the Redis Adapter Implemented?
* **Answer**: **Yes, partially!**
* Look at `backend/src/socket/socketServer.js:18-26`:
  ```javascript
  if (redisConfig.redisClient) {
      const subClient = redisConfig.redisClient.duplicate();
      Promise.all([subClient.connect()]).then(() => {
          io.adapter(createAdapter(redisConfig.redisClient, subClient));
          logger.info('Socket.IO Redis adapter initialized');
      }).catch(err => {
          logger.warn('Failed to initialize Socket.IO Redis adapter', err);
      });
  }
  ```
* **Explanation**: The `@socket.io/redis-adapter` is initialized with a duplicate Redis sub-client. This allows multiple Node.js server processes to run behind a load balancer (like NGINX). When Server 1 emits to `io.to(roomCode)`, the Redis adapter publishes the event across the Redis cluster so that Server 2 delivers the event to sockets connected to it.
* **Caveat**: To achieve true horizontal scaling in production, NGINX must be configured with **sticky sessions** (IP hashing or cookie routing) during the WebSocket HTTP handshake phase; otherwise, polling handshakes will fail across different server nodes.

---

## 8. WebRTC Voice Chat & Audio Analysis (Defending Resume Claim 2)

### 8.1 WebRTC Core Concepts (10 Lines)
1. **WebRTC (Web Real-Time Communication)**: A browser standard for direct peer-to-peer audio, video, and data exchange.
2. **Signaling**: The out-of-band discovery phase where peers exchange network and media metadata via an intermediary (we use Socket.IO).
3. **SDP (Session Description Protocol)**: A text-based format describing codecs, encryption keys, and media formats.
4. **Offer / Answer**: Peer A creates an SDP "Offer"; Peer B receives it, sets its remote description, and returns an SDP "Answer".
5. **ICE (Interactive Connectivity Establishment)**: The framework used to discover the best network path between two devices.
6. **ICE Candidates**: Potential network endpoints (IP addresses, ports, protocols) discovered by the browser.
7. **NAT (Network Address Translation)**: Routers masking private internal IPs behind a single public router IP.
8. **STUN Server**: A lightweight public server that returns your device's external public IP and port.
9. **TURN Server**: A relay server that forwards encrypted audio traffic when direct P2P connections are blocked by strict firewalls.
10. **Full Mesh Topology**: Every client establishes an independent bidirectional connection to every other client.

---

### 8.2 WebRTC Signaling Sequence Diagram via Socket.IO

```mermaid
sequenceDiagram
    autonumber
    actor PeerA as Player A (Joining Voice)
    participant Relay as Backend (voiceHandlers.js)
    actor PeerB as Player B (Existing in Voice)

    PeerA->>Relay: emit("join_voice", { roomCode })
    Note over Relay: Socket joins room "${roomCode}_voice"
    Relay-->>PeerB: emit("voice_user_joined", { playerId: A, socketId: A })

    Note over PeerB: createPeerConnection(socketIdA, initiator = true)
    PeerB->>PeerB: new RTCPeerConnection(ICE_SERVERS)
    PeerB->>PeerB: peer.addTrack(micTrack)
    PeerB->>PeerB: offer = await peer.createOffer()
    PeerB->>PeerB: peer.setLocalDescription(offer)
    PeerB->>Relay: emit("webrtc_offer", { targetSocketId: A, offer })
    Relay-->>PeerA: emit("webrtc_offer", { senderId: B, senderSocketId: B, offer })

    Note over PeerA: createPeerConnection(socketIdB, initiator = false)
    PeerA->>PeerA: peer.setRemoteDescription(offer)
    PeerA->>PeerA: peer.addTrack(micTrack)
    PeerA->>PeerA: answer = await peer.createAnswer()
    PeerA->>PeerA: peer.setLocalDescription(answer)
    PeerA->>Relay: emit("webrtc_answer", { targetSocketId: B, answer })
    Relay-->>PeerB: emit("webrtc_answer", { senderId: A, answer })
    PeerB->>PeerB: peer.setRemoteDescription(answer)

    par ICE Candidate Exchange
        PeerB->>Relay: emit("webrtc_ice_candidate", { targetSocketId: A, candidate })
        Relay-->>PeerA: emit("webrtc_ice_candidate", { candidate })
        PeerA->>PeerA: peer.addIceCandidate(candidate)
    and
        PeerA->>Relay: emit("webrtc_ice_candidate", { targetSocketId: B, candidate })
        Relay-->>PeerB: emit("webrtc_ice_candidate", { candidate })
        PeerB->>PeerB: peer.addIceCandidate(candidate)
    end

    Note over PeerA,PeerB: Direct P2P Media Connection Established (SRTP Audio Flowing)
```

---

### 8.3 Mesh Topology Limitations
* In our implementation (`src/hooks/useVoiceChat.ts`), we use **Full Mesh Topology**:
  - For $N$ players, the total number of peer connections in the room is:
    $$\frac{N(N - 1)}{2}$$
  - In a 4-player game: $\frac{4 \times 3}{2} = 6$ connections (each client uploads 3 audio streams and downloads 3 audio streams).
  - In an 8-player game: $\frac{8 \times 7}{2} = 28$ connections (each client uploads 7 audio streams and downloads 7 audio streams).
* **Limitation**: At 6 to 8 players, browser CPU and client upstream bandwidth degrade sharply on residential connections.
* **Production Solution**: Switch from Mesh to an **SFU (Selective Forwarding Unit)** like Mediasoup or LiveKit, where each client sends only 1 upstream audio track to the server, and the server duplicates and forwards it downstream.

---

### 8.4 Web Audio API Frequency Analysis for Speaking Detection

Here is the exact code in `src/hooks/useVoiceChat.ts:185-217`:

```typescript
// src/hooks/useVoiceChat.ts (Lines 185-217)
const monitorSpeaking = (playerId: string, stream: MediaStream) => {
  if (!audioContextRef.current) return;
  try {
    const source = audioContextRef.current.createMediaStreamSource(stream);
    const analyser = audioContextRef.current.createAnalyser();
    analyser.fftSize = 256; // 128 frequency bins
    source.connect(analyser);
    analyserNodesRef.current[playerId] = analyser;
  } catch (e) {
    console.warn("Could not create analyser for stream", e);
  }
};

useEffect(() => {
  if (!audioContextRef.current) return;

  speakingIntervalRef.current = setInterval(() => {
    const newSpeakingState: Record<string, boolean> = {};
    
    Object.entries(analyserNodesRef.current).forEach(([playerId, analyser]) => {
      const dataArray = new Uint8Array(analyser.frequencyBinCount);
      analyser.getByteFrequencyData(dataArray);
      
      const sum = dataArray.reduce((a, b) => a + b, 0);
      const average = sum / dataArray.length;
      
      // Threshold for speaking detection
      newSpeakingState[playerId] = average > 15;
    });

    setSpeakingPlayers(newSpeakingState);
  }, 100); // Sampled every 100ms
  // ...
```

#### Line-by-Line Breakdown:
1. `createMediaStreamSource(stream)`: Converts the raw WebRTC audio stream into a modular Web Audio API audio node.
2. `createAnalyser()`: Creates a DSP node that exposes time and frequency data without altering the audio output.
3. `analyser.fftSize = 256`: Sets the Fast Fourier Transform window. The number of frequency bins is half the FFT size ($256 / 2 = 128$ bins).
4. `analyser.getByteFrequencyData(dataArray)`: Fills a `Uint8Array` of size 128 with frequency amplitude values ranging from 0 to 255.
5. `const average = sum / dataArray.length`: Computes the arithmetic mean of all frequency amplitudes across the vocal spectrum.
6. `average > 15`: Compares against an empirical threshold. Values under 15 represent background room noise; values over 15 indicate active human speech.
7. `setSpeakingPlayers(newSpeakingState)`: Updates the Zustand `useVoiceStore`, which triggers `VoiceIndicator.tsx` to render an animated green pulse border around the speaker's avatar.

---

### 8.5 NAT Traversal Reality Check: Will it Work Behind Strict NATs?
* **Brutally Honest Answer**: **No, not in all network conditions.**
* **Why**:
  Look at `src/hooks/useVoiceChat.ts:34-39`:
  ```typescript
  const ICE_SERVERS = {
    iceServers: [
      { urls: 'stun:stun.l.google.com:19302' },
      { urls: 'stun:stun1.l.google.com:19302' },
    ],
  };
  ```
  We only configure public Google **STUN** servers.
  - STUN works for: Open networks, Full Cone NAT, and Restricted Cone NAT.
  - STUN **fails** for: **Symmetric NATs** (common on 4G/5G mobile carriers, university Wi-Fi, and corporate firewalls). In Symmetric NAT, the router assigns a unique external port for every different remote destination IP, making direct P2P hole-punching mathematically impossible.
* **How to Defend This in an Interview**:
  > *"Currently, our application relies exclusively on public STUN servers for NAT binding. In real-world cellular or campus networks with Symmetric NATs, direct peer traversal will fail with an `iceConnectionState === 'failed'` error. To make this production-grade, I would deploy an open-source Coturn TURN relay server or integrate a managed service like Twilio Network Traversal, passing dynamic time-limited TURN credentials into the `iceServers` array to relay traffic when direct P2P fails."*

---

## 9. Frontend Architecture (Next.js 14)

### 9.1 Routing & Rendering Strategy (App Router)
* **Directory**: `src/app/`
  - `layout.tsx`: Root Server Component that injects fonts, viewport settings, and global metadata.
  - `page.tsx`: Client Component (`'use client'`) serving as the Landing Page (Avatar picker, Name form, Create/Join buttons).
  - `room/[roomCode]/page.tsx`: Client Component (`'use client'`) serving as the dynamic game room container.
* **Why Client Components?**:
  In a real-time game, the client maintains persistent WebSocket connections (`socket.io-client`), WebRTC peer connections, dynamic audio contexts, and responsive animation loops. These capabilities require browser-only APIs (`window`, `navigator.mediaDevices`, `AudioContext`, `localStorage`). Attempting to render them as React Server Components (RSC) would fail.

---

### 9.2 State Management with Zustand
We opted for **Zustand** across four decoupled micro-stores:
1. **`useGameStore` (`src/store/gameStore.ts`)**:
   - Manages room metadata, `gameState` (deckCount, discardPile, currentColor, direction), chat messages, unread counts, and modal states (`showColorPicker`, `showWinScreen`).
2. **`usePlayerStore` (`src/store/playerStore.ts`)**:
   - Manages `localPlayer` profile and private `hand: Card[]`. Uses Zustand's `persist` middleware to cache player name and avatar across browser refreshes in `localStorage`.
3. **`useSocketStore` (`src/store/socketStore.ts`)**:
   - Tracks socket connection flags: `isConnected`, `isConnecting`, `socketId`, `error`.
4. **`useVoiceStore` (`src/store/voiceStore.ts`)**:
   - Tracks microphone states: `isMicEnabled`, `micPermissionDenied`, `speakingPlayers` dictionary, and the `toggleMicAction` reference.

---

### 9.3 Socket Lifecycle & Custom Hooks
* **Socket Singleton Factory (`src/lib/socket.ts`)**:
  Guarantees that only **one single Socket.IO client instance** is instantiated across all component renders:
  ```typescript
  let socket: GameSocket | null = null;
  export function getSocket(): GameSocket {
    if (!socket) {
      socket = io(process.env.NEXT_PUBLIC_SOCKET_URL || 'http://localhost:3001', {
        autoConnect: false,
        reconnection: true,
        reconnectionAttempts: 5,
        transports: ['websocket', 'polling'],
      });
    }
    return socket;
  }
  ```
* **Event Dispatch Hook (`src/hooks/useSocket.ts`)**:
  Mounts on the room page. Sets up listeners for 15+ backend events. When `room_update` arrives, it invokes `normalizeRoomState()` in `normalizers.ts` and syncs the stores simultaneously.
* **Game Action Hook (`src/hooks/useGameState.ts`)**:
  Calculates derived UI states using `useMemo`:
  - `isMyTurn`: Checks `gameState.currentPlayerId === localPlayer?.id`.
  - `playableCardIds`: Compares hand against discard top card using `cardUtils.ts`.
  - `timerPercent`: Computes $(turnTimer / maxTurnTime) \times 100$.

---

### 9.4 Procedural Sound Synthesizer (`src/utils/soundManager.ts`)
Rather than shipping large audio asset files (MP3/WAV) over HTTP, the client implements a procedural sound synthesizer using the Web Audio API:
- `card_play`: Sine wave arpeggio (440Hz $\to$ 550Hz).
- `card_draw`: Triangle wave (300Hz, 120ms).
- `uno_call`: Square wave triad (880Hz $\to$ 1100Hz $\to$ 1320Hz).
- `game_win`: Major chord arpeggio (C5 $\to$ E5 $\to$ G5 $\to$ C6).
- `error`: Low sawtooth wave (200Hz, 200ms).

---

## 10. Resume vs. Reality Audit

| Resume Claim | Real Implementation Status | Concrete Evidence in Code | Honest / Safer Phrasing for Interview |
| :--- | :---: | :--- | :--- |
| **1. Developed a real-time multiplayer UNO game with server-authoritative state via Socket.IO.** | **Fully Implemented** | `backend/src/game/unoEngine.js`<br/>`backend/src/socket/socketEvents.js` | *"Engineered a server-authoritative turn-based card engine using Socket.IO where moves, turns, penalties, and deck reshuffling are strictly evaluated on the server before broadcasting updates."* |
| **2. Integrated WebRTC peer-to-peer voice chat with Web Audio API frequency analysis.** | **Fully Implemented** | `src/hooks/useVoiceChat.ts`<br/>`backend/src/socket/voiceHandlers.js` | *"Built a peer-to-peer mesh WebRTC voice chat system using Socket.IO signaling, integrated with Web Audio API AnalyserNodes to compute real-time human voice activity detection."* |
| **3. Engineered Redis-backed session caching with MongoDB persistence for game history.** | **Partially Implemented** | `backend/src/services/roomService.js`<br/>`backend/src/services/gameService.js` | *"Utilized Redis as an in-memory cache with 2-hour TTLs for active room states and session routing, coupled with MongoDB for cold archival of completed match histories."* |
| **4. Implemented server-side validation preventing card spoofing and turn-hijacking exploits.** | **Partially Implemented** | `backend/src/game/unoEngine.js:104`<br/>`backend/src/utils/cardValidator.js` | *"Implemented server-side validation ensuring moves are rejected if the player does not hold the card or acts out of turn; identified full-hand broadcast as an area for improvement."* |

---

### Unused or Over-Hyped Technologies in Codebase
1. **`User.js` Mongoose Model (`backend/src/models/User.js`)**:
   - The model exists with fields `username`, `avatar`, `gamesPlayed`, `gamesWon`. However, the app runs entirely in **guest mode** (JWT with UUIDs in `authController.js`). Users are never registered or saved to MongoDB's `users` collection.
2. **`@socket.io/redis-adapter` Cluster Mode**:
   - The code connects the adapter if Redis is present, but the application is currently deployed and executed as a single Node.js instance. Multi-container clustering with sticky sessions has not been tested in production.
3. **`backend/src/middleware/authMiddleware.js`**:
   - This HTTP Bearer middleware exists, but the primary game endpoints run over WebSockets using `socketMiddleware.js`. The REST routes `/api/room/create` and `/api/room/join` do not enforce `authMiddleware`.

---

## 11. Weaknesses, Bugs, and Tech Debt

### 11.1 Concrete Code Smells & Bugs in Current Code
1. **Hand Information Leakage**:
   - As noted in Section 6.3, `room_update` serializes every player's private hand across the wire. Any player inspecting WebSocket traffic can see all cards held by opponents.
2. **Absence of Distributed Locking (Race Conditions)**:
   - In `backend/src/game/gameLogic.js:23-58`, `getRoomState()` fetches JSON from Redis, deserializes it, mutates it in memory via `UnoEngine`, and saves it back via `updateRoomState()`. If two socket events arrive simultaneously for the same room, one write will overwrite the other (classic lost update problem).
3. **In-Memory Timer Leakage on Disconnect**:
   - In `socketEvents.js:8`, turn timers are stored in a JavaScript `Map`: `const timers = new Map();`. If a server crashes or restarts, active in-memory timers vanish, halting turn progression.
4. **Hardcoded Turn Timers & Duplication**:
   - In `socketEvents.js:47`, the server turn timer is hardcoded to `20000` ms (20 seconds), whereas the default settings panel in `src/types/room.ts:24` sets `turnTimer: 30` seconds. The server ignores the custom room setting for turn timeouts.
5. **No Database Indexing Strategy**:
   - `GameHistory.js` lacks compound indexes on `{ roomCode: 1, createdAt: -1 }`, which will cause collection scans as game records grow.

---

### 11.2 What Breaks at 10x and 100x Scale?

```
At 10x (100 Concurrent Players / ~20 Rooms):
- Current setup will run smoothly on a single 1GB VPS.
- WebRTC mesh audio is acceptable for 4-player rooms.

At 100x (1,000 Concurrent Players / ~200 Rooms):
- In-memory Node.js turn timers and Redis connection pools will hit bottlenecks.
- WebRTC mesh bandwidth saturation: An 8-player room produces 56 peer streams; 
  clients on mobile or slow connections will experience audio drops.
- Network I/O spikes due to broadcasting full roomState JSON payloads (5KB each) 
  on every card play instead of lightweight diffs/deltas.

At 1,000x (10,000 Concurrent Players / ~2,000 Rooms):
- Single Node.js server crashes due to event loop blocking.
- MUST scale horizontally: Spin up multiple Node.js workers behind an NGINX load balancer 
  with sticky sessions, backed by the Redis Adapter.
- MUST replace WebRTC Full Mesh with an SFU (Selective Forwarding Unit like LiveKit).
- MUST replace stringified JSON Redis keys with Redis Hashes (`HSET`/`HGET`) or Lua scripts.
```

---

### 11.3 "If I Had One More Week, I Would..." (Your Honest Answer)
1. **Sanitize Socket Broadcasts**: Separate private player hands from public room state to eliminate card snooping in WebSocket network frames.
2. **Implement Redis Atomic Transactions**: Replace the read-modify-write pattern with Redis Lua scripts or Redlock distributed locking to eliminate race conditions during simultaneous actions.
3. **Deploy a TURN Server**: Deploy an open-source Coturn server so that WebRTC audio connects reliably across restricted cellular networks and symmetric NAT firewalls.
4. **Synchronize Turn Timer Configuration**: Connect the room's custom `settings.turnTimer` to the server's `setTimeout` duration instead of relying on the hardcoded 20-second timeout.
5. **Migrate WebRTC from Mesh to SFU**: Replace the $O(N^2)$ full-mesh WebRTC topology with a lightweight SFU (such as Mediasoup) to comfortably support 8-player voice chat on low-bandwidth devices.

---

## 12. Core Concepts You Must Understand

### 1. WebSocket vs. HTTP
* **3-Line Explanation**: HTTP is a stateless, unidirectional request-response protocol over TCP where clients pull data. WebSockets provide a persistent, full-duplex TCP connection initiated via an HTTP handshake. This allows bidirectional, zero-overhead message exchange between client and server without polling.
* **Analogy**: HTTP is sending letters back and forth via postal mail; WebSockets is an open telephone call where either person can speak whenever they want.
* **Where it appears**: `backend/src/server.js:18` (creating the Socket.IO server on top of HTTP) and `src/lib/socket.ts:8` (establishing the client connection).

### 2. Server-Authoritative Architecture
* **3-Line Explanation**: A network architecture where the central server maintains the single source of truth and executes all game logic. Clients are thin display terminals that only render state and submit action requests. The server validates every action before mutating state and broadcasting the result.
* **Analogy**: A bank teller counter: you don't walk behind the vault and take cash yourself; you ask the teller, the teller verifies your account balance, withdraws the funds, and hands you the cash.
* **Where it appears**: `backend/src/game/unoEngine.js:104` (`playCard()` checks if it's your turn, if you hold the card, and if the card matches the discard pile).

### 3. Redis In-Memory Caching & TTL (Time-To-Live)
* **3-Line Explanation**: Redis stores data in server RAM as key-value pairs, delivering read/write latency under one millisecond. TTL assigns an automatic countdown timer to keys, causing Redis to automatically evict expired records without manual database cleanup scripts.
* **Analogy**: A whiteboard in an office: you scribble active meeting notes on it for instant visibility, but erase it at the end of the day when the meeting ends.
* **Where it appears**: `backend/src/services/roomService.js:28` (`await redisClient.expire(key, 7200)` sets a 2-hour expiration on rooms).

### 4. WebRTC Signaling, SDP, and ICE
* **3-Line Explanation**: WebRTC enables direct browser-to-browser media streaming, but browsers cannot connect without knowing each other's network addresses and audio capabilities. Signaling uses an external channel (Socket.IO) to swap Session Description Protocol (SDP) configurations and ICE network candidates.
* **Analogy**: Two people in different buildings using walkie-talkies (WebSockets) to agree on a physical meeting spot and secret code before talking face-to-face (WebRTC).
* **Where it appears**: `src/hooks/useVoiceChat.ts:139-178` and `backend/src/socket/voiceHandlers.js:55-86`.

### 5. Web Audio API & DSP (Digital Signal Processing)
* **3-Line Explanation**: A native browser audio subsystem that routes audio through modular audio processing nodes. An `AnalyserNode` uses a Fast Fourier Transform (FFT) to convert raw audio waves into frequency bin arrays, allowing real-time volume and pitch calculations.
* **Analogy**: A sound equalizer display on a stereo that bounces up and down to show music volume levels.
* **Where it appears**: `src/hooks/useVoiceChat.ts:189-210` (`analyser.getByteFrequencyData()`) and `src/utils/soundManager.ts:48` (oscillator tone generation).

### 6. Race Conditions & Idempotency
* **3-Line Explanation**: A race condition occurs when concurrent processes read and modify shared state simultaneously, resulting in unpredictable corrupted data. Idempotency guarantees that executing the same operation multiple times produces the exact same outcome without duplicate side effects.
* **Analogy**: Two people trying to withdraw the last \$100 from an ATM at the exact same second using the same bank account.
* **Where it appears**: `backend/src/game/gameLogic.js:23` (potential race condition during concurrent `playCard` requests without database locks).

---

## 13. Comprehensive Interview Q&A Bank (50 Questions)

### Group A: Basic Questions (15)

#### Q1: What happens under the hood when a client creates a room?
* **Spoken Model Answer**: "When the user clicks 'Create Room', the browser emits a `create_room` socket event with their username and avatar. The backend handler in `socketEvents.js:90` generates a random 6-character alphanumeric code, initializes an empty room state, and caches it in Redis under `room:${roomCode}` with a 2-hour TTL via `roomService.createRoom()`. The socket joins that room channel, binds the player's session in Redis, and emits `room_update` to sync the state back to the client, redirecting them to `/room/[roomCode]`."
* **Go Deeper**: "We also have a fallback REST endpoint in `roomController.js:4`, but the primary in-app creation flow runs directly over WebSockets to establish the session socket ID immediately."

#### Q2: What is the Fisher-Yates shuffle and why did you use it?
* **Spoken Model Answer**: "The Fisher-Yates algorithm shuffles an array in $O(N)$ time by iterating backward from the last element to the first, swapping each element with a randomly chosen element from the unvisited prefix. We use it in `backend/src/utils/shuffle.js` because standard `array.sort(() => Math.random() - 0.5)` produces non-uniform, mathematically biased permutations."
* **Go Deeper**: "In competitive card games, uniform randomness is essential. Fisher-Yates guarantees that every possible deck arrangement has an equal probability of $\frac{1}{N!}$."

#### Q3: How do you handle special cards like Skip, Reverse, and Draw Two?
* **Spoken Model Answer**: "In `unoEngine.js:143-165`, when a card is played, the engine checks its `value`. A Skip sets `nextPlayerSkip = true`, advancing the turn index twice. A Reverse multiplies the `direction` scalar by -1, reversing the turn loop. A Draw Two triggers an action payload that forces the next player to draw 2 cards and skips their turn. In a two-player game, our engine conditionally converts a Reverse into a Skip to match official UNO rules."
* **Go Deeper**: "Draw Four Wilds combine both mechanics: they update the declared color, force a 4-card draw on the victim, and skip that victim's turn via `gameLogic.js:34`."

#### Q4: How is a room code generated?
* **Spoken Model Answer**: "In `roomController.js:12` and `socketEvents.js:92`, we generate codes using `Math.random().toString(36).substring(2, 8).toUpperCase()`. This produces a 6-character alphanumeric string like `A7X9K2`."
* **Go Deeper**: "In production, I would replace `Math.random()` with Node's `crypto.randomBytes(3).toString('hex')` to avoid pseudo-random predictability."

#### Q5: What is the purpose of the 2-hour TTL in Redis?
* **Spoken Model Answer**: "In `roomService.js:28`, every room creation and state update executes `redisClient.expire(key, 7200)`. This guarantees that abandoned rooms where players close their tabs without clicking 'Leave' are automatically purged from Redis memory after two hours, preventing memory leaks."
* **Go Deeper**: "Active games reset this 2-hour countdown on every card play, ensuring ongoing matches never expire prematurely."

#### Q6: What does the Turn Timer do when it reaches zero?
* **Spoken Model Answer**: "In `socketEvents.js:16-47`, the server initiates a 20-second `setTimeout`. If the active player does not play or draw before it fires, the callback automatically invokes `gameLogic.drawCard()`, forces a 1-card draw penalty onto that player, advances the turn to the next player, and broadcasts `turn_timer_expired` and `turn_changed`."
* **Go Deeper**: "This prevents a game from stalling indefinitely if a player walks away or suffers a network disconnect."

#### Q7: What is the difference between client-authoritative and server-authoritative?
* **Spoken Model Answer**: "In client-authoritative architectures, the client executes game rules and informs the server of results, making it trivially vulnerable to cheat engines and memory tampering. In server-authoritative architectures, like our UNO backend, the server owns all cards, validates moves, and updates state, treating client input strictly as untrusted requests."
* **Go Deeper**: "Our client cannot even choose which card to draw; the server pops the card from its private deck and returns it."

#### Q8: How does the client know which cards are playable?
* **Spoken Model Answer**: "The client hook `useGameState.ts:23-26` runs `getPlayableCards(hand, topCard, currentColor)` from `cardUtils.ts`. It iterates through the player's local hand and checks if each card's color matches `currentColor`, its value matches `topCard.value`, or its color is `'wild'`. Matching card IDs receive hover glow animations and click handlers."
* **Go Deeper**: "Even if a player hacks the UI to force-click an unplayable card, the server rejects it in `unoEngine.js:122`."

#### Q9: What happens when a player clicks the UNO button?
* **Spoken Model Answer**: "The client emits `call_uno`. In `gameLogic.js:84-94`, the server validates that the player has 2 or fewer cards in hand, then sets `player.calledUNO = true` and broadcasts `uno_called` to the room so all opponents see the UNO badge."
* **Go Deeper**: "If a player has more than 2 cards, the server throws an error: `'Cannot call UNO yet'`."

#### Q10: How does the UNO challenge mechanism work?
* **Spoken Model Answer**: "If a player reaches 1 card without having called UNO, opponents see an active 'Challenge!' button via `UnoButton.tsx:61`. Clicking it emits `challenge_uno`. In `socketEvents.js:394`, the server checks `targetPlayer.hand.length === 1 && !targetPlayer.calledUNO`. If true, it invokes `engine.applyPenalty()`, forcing the target to draw 2 penalty cards."
* **Go Deeper**: "This mirrors real-world competitive UNO rules, turning attention and reflexes into gameplay elements."

#### Q11: How do you handle anonymous players vs. registered users?
* **Spoken Model Answer**: "In `socketMiddleware.js:8-12`, when a socket connects without an existing JWT auth token, we automatically assign a random guest identity using `uuidv4()` and a username like `Guest_482`. If an authenticated JWT exists, it decodes their verified `playerId`."
* **Go Deeper**: "This minimizes onboarding friction: players can join a game instantly from a shared link without filling out a sign-up form."

#### Q12: Why did you use Zustand over Redux or React Context?
* **Spoken Model Answer**: "React Context causes unnecessary re-renders of the entire tree on high-frequency state updates like timer ticks and card animations. Redux requires extensive action/reducer boilerplate. Zustand provides lightweight, hook-based stores that let components subscribe only to specific state slices outside the React render lifecycle."
* **Go Deeper**: "For example, `useGameState.ts` subscribes to `state.gameState.currentPlayerId` without re-rendering when chat messages arrive."

#### Q13: What happens when the draw pile runs out of cards?
* **Spoken Model Answer**: "In `unoEngine.js:85-90`, during `drawCard()`, if `deck.length === 0`, the engine pops the top card from the `discardPile` to preserve it, passes the rest of the discard pile through `shuffle()`, assigns the shuffled cards as the new `deck`, and leaves only the top card in the discard pile."
* **Go Deeper**: "This ensures the game never crashes or deadlocks when many cards are drawn."

#### Q14: How does a player win, and what cleanup occurs?
* **Spoken Model Answer**: "In `unoEngine.js:132-136`, after playing a card, if `player.hand.length === 0`, the engine sets `roomState.status = 'Finished'` and assigns `roomState.gameState.winner = player`. `gameLogic.js:61` triggers `saveGameToDb()`, stops the turn timer, emits `game_over`, and displays the confetti victory screen."
* **Go Deeper**: "The room in Redis will naturally expire via its TTL, or players can click 'Play Again' to reset."

#### Q15: How does the app generate game sounds without audio files?
* **Spoken Model Answer**: "In `src/utils/soundManager.ts`, we use the browser's Web Audio API. When an event fires, `playTone()` instantiates an `OscillatorNode` and a `GainNode`, setting the frequency (e.g. 440Hz for card plays) and applying an exponential decay envelope. This produces clean procedural sound effects with zero bandwidth overhead."
* **Go Deeper**: "Users can mute sounds via a toggle stored in `localStorage` under `uno_sound_enabled`."

---

### Group B: Intermediate Questions (Code-Specific) (15)

#### Q16: Walk me through `backend/src/socket/socketMiddleware.js`.
* **Spoken Model Answer**: "This is our Socket.IO authentication middleware. Every incoming connection passes through it before the connection event fires. It inspects `socket.handshake.auth.token`. If missing, it generates a guest UUID and username. If present, it verifies the token with `jwt.verify(token, JWT_SECRET)`. It then queries Redis via `playerService.getPlayerSession()` to check if this player was already in an active room, restoring `socket.roomCode` so they seamlessly rejoin their game."
* **Go Deeper**: "If JWT verification throws an expired error, it catches it gracefully, falls back to guest generation, and allows the socket connection to proceed rather than crashing."

#### Q17: Walk me through `backend/src/game/unoEngine.js:initializeGame()`.
* **Spoken Model Answer**: "In `unoEngine.js:28-62`, `initializeGame()` generates a 108-card deck and shuffles it. It loops through `this.roomState.players`, dealing 7 cards each using `deck.splice(0, 7)`. It pops a starting card for the discard pile, re-shuffling if the first card is a Wild Draw Four. Finally, it sets initial direction, evaluates whether the opening card is a Skip or Reverse, and sets the starting player index."
* **Go Deeper**: "Notice lines 52-57: if the first card dealt is a Reverse, it flips `direction = -1` immediately before turn 1 begins."

#### Q18: What is the exact data structure stored in Redis under `player:${playerId}`?
* **Spoken Model Answer**: "In `playerService.js:6-14`, it stores a stringified JSON object containing `{ socketId, roomCode }` with a 24-hour expiration (`24 * 60 * 60`). When a player's socket reconnects with a new socket ID, this record allows the server to look up which room they were playing in and update their socket binding."
* **Go Deeper**: "When a player leaves the room voluntarily via `leave_room`, `removePlayerSession()` calls `redisClient.del()` to clean up."

#### Q19: How does `useVoiceChat.ts` establish a WebRTC connection between two peers?
* **Spoken Model Answer**: "When Player A joins voice, they emit `join_voice`. The server broadcasts `voice_user_joined` with their `socketId`. Existing Player B receives this and runs `createPeerConnection(socketId, initiator = true)`. Player B adds their microphone audio track, creates an SDP offer, sets their local description, and emits `webrtc_offer`. Player A receives it, sets remote description, generates an SDP answer, and emits `webrtc_answer`. Once descriptions match, ICE candidates are exchanged over Socket.IO until direct P2P audio flows."
* **Go Deeper**: "Lines 149-160 attach the `ontrack` event, which automatically mounts the incoming audio stream into a hidden `<audio>` DOM element with `autoplay = true`."

#### Q20: How does the Speaking Indicator work in `src/components/VoiceIndicator.tsx`?
* **Spoken Model Answer**: "In `useVoiceChat.ts:202-216`, an interval runs every 100ms. For each connected audio stream, it queries its `AnalyserNode` using `getByteFrequencyData()`. It averages the 128 frequency bins, and if the average exceeds 15, marks `speakingPlayers[playerId] = true` in `useVoiceStore`. `VoiceIndicator.tsx` reads this store and conditionally renders an animated green pulsing circle on that player's avatar."
* **Go Deeper**: "Because this is stored as a map of player IDs to booleans, multiple players speaking at the same time light up simultaneously."

#### Q21: Explain how `src/lib/normalizers.ts` works and why it is necessary.
* **Spoken Model Answer**: "The backend uses Express/Socket.IO conventions with snake_case fields (e.g. `playerId`, `calledUNO`, `hand`). The frontend React components expect clean TypeScript interfaces (e.g. `id`, `hasCalledUno`, `cardCount`). `normalizeRoomState()` maps backend room states into frontend `Room`, `GameState`, and `Player[]` models, calculating `isHost` by comparing `playerId === hostId` and reversing the discard pile array so index 0 is always the top card."
* **Go Deeper**: "This creates an architectural anti-corruption layer: backend data schema changes don't break frontend UI components."

#### Q22: What happens if a player disconnects mid-game?
* **Spoken Model Answer**: "In `socketEvents.js:61-88`, the socket `disconnect` event triggers `gameLogic.handleDisconnect()`, which sets `player.connected = false` and broadcasts `player_disconnected`. The server then starts a 60-second grace timer. If the player does not reconnect within 60 seconds, the server removes them from `roomState.players`, purges their session, and emits `player_left`."
* **Go Deeper**: "If the player reconnects within that 60-second window, `handleReconnect()` marks `connected = true` and cancels the eviction."

#### Q23: How does the client handle playing a Wild card?
* **Spoken Model Answer**: "In `PlayerHand.tsx:27-31`, clicking a card checks `isWildCard(card)`. If true, instead of immediately emitting `play_card`, it sets `pendingWildCardId` and opens `ColorPickerModal.tsx`. When the user selects Red, Blue, Green, or Yellow, `handleColorSelect()` in `ColorPickerModal.tsx:19-27` emits `play_card` with `{ cardId, chosenColor }`, which the backend applies to `roomState.gameState.currentColor`."
* **Go Deeper**: "This ensures wild cards are never placed on the discard pile without an explicitly declared target color."

#### Q24: How does `backend/src/services/roomService.js` handle a Redis failure?
* **Spoken Model Answer**: "Look at lines 4-5 and 25-31: `roomService.js` maintains a fallback in-memory map: `const inMemoryRooms = new Map();`. In every method (`createRoom`, `getRoomState`, `updateRoomState`), it checks `if (redisConfig.redisClient)`. If Redis failed to connect during startup, it seamlessly executes against `inMemoryRooms`. This allows developers to run the backend locally without Docker or Redis installed."
* **Go Deeper**: "In `config/redis.js`, `connectRedis()` uses `Promise.race()` with a 2.5-second timeout, so a missing Redis instance never hangs the server boot sequence."

#### Q25: Walk me through the database write in `backend/src/services/gameService.js`.
* **Spoken Model Answer**: "When `saveGameToDb(roomState)` is called on game over, it extracts `roomCode`, `players`, `gameState`, and `status`. It calls `GameHistory.create()` to record the winner, player usernames, match duration in seconds (`endTime - startTime`), and total moves. Then it calls `Room.findOneAndUpdate({ roomCode }, { status, players, host }, { upsert: true })` to record the final room status."
* **Go Deeper**: "Both operations run inside a `try/catch` with Winston logging, ensuring database errors don't crash the server process."

#### Q26: How does `UnoEngine.js` handle reverse cards with only 2 players?
* **Spoken Model Answer**: "In standard 3+ player games, Reverse switches turn order direction between clockwise (+1) and counter-clockwise (-1). In a 2-player game, reversing direction would simply point back to the player who played it! In `unoEngine.js:145-148`, the engine specifically checks: `if (this.roomState.players.length === 2) { nextPlayerSkip = true; }`. This makes Reverse behave as a Skip, giving the player another turn."
* **Go Deeper**: "This strictly adheres to the official Mattel UNO competition rules."

#### Q27: How does `useGameState.ts` prevent cheating or clicking when it's not the user's turn?
* **Spoken Model Answer**: "In `useGameState.ts:13-26`, `isMyTurn` is derived from `gameState.currentPlayerId === localPlayer?.id`. If `isMyTurn` is false, `playableCardIds` returns an empty array `[]`. In `PlayerHand.tsx:24`, `handleCardClick` explicitly guards: `if (!isMyTurn || !playableCardIds.includes(card.id)) return;`. The cards are styled with `card-not-playable` (reduced opacity and disabled cursor)."
* **Go Deeper**: "And even if a user manually triggers the socket event via console, the server's `unoEngine.js:109` throws `'Not your turn'`."

#### Q28: How does the chat system work?
* **Spoken Model Answer**: "The client in `Chat.tsx` emits `send_chat` with `{ message }`. In `socketEvents.js:310-325`, the server formats a message object with the sender's verified `playerId`, `playerName`, a timestamp, and a unique message ID, broadcasting `chat_message` to the room. The frontend `useSocket.ts` hook receives it, triggers a chime sound, and appends it to Zustand's `chatMessages` array."
* **Go Deeper**: "If the chat drawer is closed, `useGameStore` increments `unreadCount`, rendering an alert badge on the floating chat button."

#### Q29: What happens when the host kicks a player?
* **Spoken Model Answer**: "In `socketEvents.js:366-383`, the host emits `kick_player` with `{ playerId: targetId }`. The server verifies `roomState.hostId === socket.user.playerId`. If true, it removes the player from `roomState.players`, deletes their session from Redis, emits `player_kicked` to the room, and broadcasts the updated `roomState`. The kicked player's client receives `player_kicked`, disconnects their socket, and redirects them to the home page."
* **Go Deeper**: "Non-host players attempting to kick receive an error: `'Only the host can kick players'`."

#### Q30: Why is `Card.tsx` wrapped in `React.memo`?
* **Spoken Model Answer**: "A player's hand frequently holds 7 to 15 cards. During turn timer countdowns (which update every second), parent components re-render. Wrapping `Card` in `memo` ensures individual cards only re-render if their specific properties (`isPlayable`, `isSelected`, `size`) change, preventing dropped frames during animations."
* **Go Deeper**: "We also extract static style objects and size configurations outside the render scope to keep memory allocations stable."

---

### Group C: Advanced Questions (Architecture & Scaling) (10)

#### Q31: How would you prevent race conditions if two players play cards simultaneously?
* **Spoken Model Answer**: "Right now, `gameLogic.js` reads state from Redis, mutates it in memory, and writes it back. Under high concurrency, simultaneous requests cause lost updates. To fix this, I would implement **distributed locking** using Redis Redlock or a Lua script. A Lua script executes atomically on the single-threaded Redis engine, verifying turn ownership and applying the move in a single atomic operation without intermediate read-modify-write hazards."
* **Go Deeper**: "Alternatively, we could route all actions for a specific `roomCode` through a single in-process FIFO queue using BullMQ or an actor-pattern queue."

#### Q32: How does the `@socket.io/redis-adapter` enable multi-server clustering?
* **Spoken Model Answer**: "By default, Socket.IO stores room memberships in local process memory. If Client A is connected to Server 1 and Client B is connected to Server 2, Server 1 cannot emit to Client B. The Redis Adapter uses Redis Pub/Sub channels. When Server 1 emits `io.to('ROOM123').emit()`, the adapter publishes the packet to Redis; Server 2 receives it on its subscriber channel and delivers it to Client B's local socket connection."
* **Go Deeper**: "This decouples socket routing from physical server instances, enabling horizontal autoscaling behind a reverse proxy."

#### Q33: How would you scale the WebRTC voice chat from 4 players to 50 players?
* **Spoken Model Answer**: "Our current full-mesh topology requires $N(N-1)/2$ connections, which collapses at scale due to client bandwidth and CPU limits. I would replace Mesh with an **SFU (Selective Forwarding Unit)** like Mediasoup, Janus, or LiveKit. In an SFU architecture, each client uploads exactly one audio stream to the SFU server, and the server selectively forwards the incoming packets to other participants, reducing client upload bandwidth to $O(1)$."
* **Go Deeper**: "The SFU can also perform server-side audio mixing and active speaker switching, sending only the top 3 loudest speakers to clients."

#### Q34: What is the risk of storing full game states in Redis as serialized JSON strings?
* **Spoken Model Answer**: "Using `JSON.stringify()` and `JSON.parse()` on entire room objects means that even if you only want to change a player's `isReady` flag, you must read the entire 5KB state, deserialize it, mutate one boolean, serialize it, and write the full 5KB back. At high request volumes, this increases garbage collection pressure and network saturation between Node.js and Redis."
* **Go Deeper**: "A better design would use **Redis Hashes** (`HSET`/`HGET`) or RedisJSON with JSONPath queries to mutate nested fields in-place on the Redis server."

#### Q35: How would you secure this app against Denial of Service (DoS) attacks on WebSocket events?
* **Spoken Model Answer**: "Currently, rate limiting is only enforced on HTTP endpoints via `express-rate-limit`. A malicious client could flood 1,000 `draw_card` or `play_card` events per second over an established WebSocket. I would add socket-level middleware using `rate-limiter-flexible` backed by Redis, maintaining an event counter per `socket.id`. If a socket exceeds 10 events per second, we drop the packet and temporarily throttle or disconnect the socket."
* **Go Deeper**: "We should also enforce strict payload size limits (`maxPayload: 1e5`) in the `Server` configuration options in `socketServer.js`."

#### Q36: If Redis crashes completely mid-game, what happens, and how would you build resilience?
* **Spoken Model Answer**: "Right now, if Redis crashes without a replica, `roomService.js` throws connection errors and active rooms in memory are lost. To make this fault-tolerant, we should run a **Redis Sentinel** or **Redis Cluster** setup with primary-replica failover. For mission-critical game preservation, we could write periodic state snapshots (checkpoints) to MongoDB every 5 moves."
* **Go Deeper**: "Redis itself should be configured with `appendonly yes` (AOF) with `appendfsync everysec` so that at most 1 second of moves could ever be lost on power loss."

#### Q37: Why did you choose WebSockets over Server-Sent Events (SSE) or HTTP Long Polling?
* **Spoken Model Answer**: "Long polling requires continuous HTTP request renegotiation and header overhead, making sub-100ms turn games sluggish. SSE (Server-Sent Events) is unidirectional (server-to-client only), meaning clients would still have to emit game actions via separate HTTP POST requests. WebSockets provide a single, persistent, bidirectional TCP connection with a tiny 2-byte framing overhead, delivering the lowest latency for bidirectional gaming."
* **Go Deeper**: "Socket.IO actually uses HTTP long-polling as a fallback handshake mechanism before upgrading to pure WebSockets."

#### Q38: How would you implement matchmaking instead of manual room codes?
* **Spoken Model Answer**: "I would introduce a Redis **Sorted Set (ZSET)** acting as a matchmaking queue. When a user clicks 'Find Match', their player ID is added to `matchmaking_queue` with a score equal to their matchmaking rating (MMR) or join timestamp. A background worker periodically pulls batches of 4 players using `ZRANGEBYSCORE`, creates a room automatically via `roomService.createRoom()`, and emits a `match_found` event containing the room code to all 4 sockets."
* **Go Deeper**: "This decouples room creation from individual user requests and guarantees fair player matching."

#### Q39: What indexes would you add to MongoDB to support a production leaderboard?
* **Spoken Model Answer**: "In `GameHistory.js`, I would create a compound index on `{ winner: 1, createdAt: -1 }` to quickly calculate win counts per user over time. If we activate the `User.js` model, I would add a descending index on `{ gamesWon: -1 }` to allow `User.find().sort({ gamesWon: -1 }).limit(10)` to execute in $O(\log N)$ index scan time rather than a full collection scan."
* **Go Deeper**: "For global top-100 leaderboards, maintaining a Redis Sorted Set (`ZREVRANGE`) is even faster, returning leaderboard rankings in sub-millisecond RAM latency."

#### Q40: How would you implement card dealing animations without desyncing the game?
* **Spoken Model Answer**: "We decouple visual presentation from state resolution. When the server emits `game_started` with dealt hands, the client's `PlayerHand.tsx` uses Framer Motion's `staggerChildren` and `layout` properties. Cards animate sequentially from deck coordinates into the player's hand tray using CSS spring physics. The UI disables card click handlers until the animation completes, ensuring players cannot act on cards before they visually land in hand."
* **Go Deeper**: "Because state is already registered in Zustand, any premature interaction attempt is safely blocked by the client's playable check and the server's invariant validator."

---

### Group D: Gotcha Questions (Exposing "Vibe-Coding") (10)

#### Q41: "Walk me through line 143 of `backend/src/game/unoEngine.js`."
* **Spoken Model Answer**: "Line 143 is: `if (cardToPlay.value === 'reverse') { this.roomState.gameState.direction *= -1; }`. It handles the Reverse card logic. The game state maintains `direction`, which is initialized to `1` for clockwise play. Multiplying `direction` by `-1` flips it to `-1` (counter-clockwise), so subsequent calls to `nextTurn()` decrement the current player index instead of incrementing it."
* **Go Deeper**: "Lines 146-148 immediately follow: if `players.length === 2`, it sets `nextPlayerSkip = true`, implementing the 2-player Reverse-as-Skip rule."

#### Q42: "Why do you have `next.config.js` and Express in the same repository? Are they running in the same process?"
* **Spoken Model Answer**: "No, they are completely separate processes. Next.js runs the frontend web server (default port 3000) configured by `next.config.js`. Express and Socket.IO run the backend API and WebSocket server (port 3001) booted from `backend/src/server.js`. They communicate over network boundaries via HTTP and WebSockets. They share a repository as a monorepo workspace for development convenience."
* **Go Deeper**: "In production, the Next.js frontend can be built and deployed to Vercel or an AWS S3/CloudFront bucket, while the Express/Socket.IO backend runs in a Docker container on an AWS ECS or EC2 instance."

#### Q43: "What happens if a player calls UNO when they have 5 cards?"
* **Spoken Model Answer**: "In `backend/src/game/gameLogic.js:89`, the server explicitly guards: `if (player.hand.length > 2) throw new Error('Cannot call UNO yet');`. The socket handler catches this error, does not change `calledUNO`, and returns `{ error: 'Cannot call UNO yet' }` to the client. The button is also hidden in the UI via `shouldShowUno` in `useGameState.ts:28-31`, which checks `hand.length === 1`."
* **Go Deeper**: "We allow calling UNO at 2 cards because standard rules allow players to call UNO right as they play their penultimate card."

#### Q44: "In `backend/src/config/redis.js`, what does `client.on('error', () => { })` on line 16 do?"
* **Spoken Model Answer**: "Line 16 is an empty error event handler attached right before `client.connect()`. In Node's `redis` v4/v5 library, unhandled `error` events on an EventEmitter throw uncaught exceptions that crash the entire Node process. We register that no-op listener during startup so that if local Redis is down, the connection timeout rejects cleanly, allowing `connectRedis()` to log a warning and fall back to our in-memory `Map` rather than terminating the process."
* **Go Deeper**: "Once connected, line 21 registers a proper logging handler: `client.on('error', (err) => logger.error('Redis Client Error', err))`."

#### Q45: "Why did you use `useCallback` on `createPeerConnection` in `useVoiceChat.ts`?"
* **Spoken Model Answer**: "In `useVoiceChat.ts:127`, `createPeerConnection` is passed as a dependency into the `useEffect` on line 223 that binds socket listeners (`voice_user_joined`, `webrtc_offer`). If it weren't wrapped in `useCallback`, every component re-render would generate a new function reference, causing the effect to unbind and re-bind socket listeners, destroying existing peer connections mid-conversation."
* **Go Deeper**: "Its dependency array includes `[emit, roomCode, cleanupAudioForPlayer, localPlayer]`, keeping the reference stable throughout an active match."

#### Q46: "I looked at your code and noticed players can see other players' hands. Where is that leak?"
* **Spoken Model Answer**: "That leak occurs in `socketEvents.js:203-205` and `socketEvents.js:243`. When emitting `room_update`, the backend sends the complete `roomState` object, which contains `players` and their full `hand` arrays. While `OpponentPlayer.tsx` only renders card backs, the raw card data is present in the WebSocket JSON frame. I noted this in line 206 of the code, and my planned fix is to sanitize the payload before broadcast, stripping hands down to `hand.length` for all opponents."
* **Go Deeper**: "Acknowledging this upfront shows that I understand network security and payload inspection rather than blindly trusting UI masking."

#### Q47: "What is the difference between `socket.emit`, `io.to().emit`, and `socket.to().emit` in your code?"
* **Spoken Model Answer**: 
  - "`socket.emit()` sends a message only to the specific client connected to that socket instance.
  - `io.to(roomCode).emit()` broadcasts the message to **all** sockets currently in that room channel, including the sender.
  - `socket.to(roomCode).emit()` broadcasts to everyone in that room **except** the sender.
  In `voiceHandlers.js:21`, we use `socket.to(voiceRoom).emit('voice_user_joined')` because you don't need to notify yourself that you joined voice."
* **Go Deeper**: "In contrast, for `card_played` in `socketEvents.js:237`, we use `io.to()` because all clients, including the card player, must synchronize to the new authoritative state."

#### Q48: "In `src/utils/shuffle.js`, why is the loop running backward instead of forward?"
* **Spoken Model Answer**: "That is the textbook Fisher-Yates (Knuth) shuffle algorithm:
  ```javascript
  for (let i = newArray.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [newArray[i], newArray[j]] = [newArray[j], newArray[i]];
  }
  ```
  Iterating backward allows selecting a random index $j$ between $0$ and $i$ inclusive. Swapping elements in place guarantees that each permutation has an exactly equal $\frac{1}{N!}$ probability and prevents re-shuffling already randomized positions."
* **Go Deeper**: "Running a forward loop naively without adjusting bounds produces non-uniform probability distributions."

#### Q49: "Why does `backend/package.json` list both `pino` and `winston`?"
* **Spoken Model Answer**: "That is technical debt from experimentation during setup. In `backend/src/utils/logger.js`, the production logger is built entirely using **Winston** with JSON formatting and file rotation transports (`logs/error.log` and `logs/combined.log`). `pino` was installed initially when benchmarking logging throughput but was superseded by Winston. In a code cleanup pass, I should run `npm uninstall pino pino-pretty` to remove the dead dependency."
* **Go Deeper**: "Being able to identify and explain unused dependencies demonstrates real ownership over package management."

#### Q50: "What happens if a user opens the game in two tabs with the same account?"
* **Spoken Model Answer**: "In `socketMiddleware.js:19`, both tabs verify the same token or UUID. The second tab's socket ID overwrites the `socketId` in Redis under `player:${playerId}`. However, both sockets will be in the same Socket.IO room channel and receive the same game updates. If Tab 1 plays a card, Tab 2's UI will reflect the move. However, WebRTC voice will experience audio feedback loop issues because both tabs will attempt to access the same microphone."
* **Go Deeper**: "In production, we should detect duplicate active connections for the same `playerId` and force-disconnect the older socket with an alert: `'You opened this game in another tab'`."

---

### Group E: Behavioral Questions (5)

#### Q51: "What was the hardest bug you encountered in this project, and how did you debug it?"
* **Spoken Model Answer**: "The most challenging bug was an audio feedback and connection failure loop in WebRTC when a third player joined the room. Players A and B connected fine, but when Player C joined, existing audio broke. By logging ICE connection states (`peer.oniceconnectionstatechange`), I realized that Player C was firing offers to everyone, but existing players were also firing offers back to Player C simultaneously—a classic WebRTC 'glare' collision. I resolved it in `voiceHandlers.js` and `useVoiceChat.ts:226-230` by establishing a strict asymmetric role convention: only existing room participants act as offer initiators when receiving `voice_user_joined`, while the newly joined user strictly acts as the receiver/answerer."
* **Go Deeper**: "This eliminated offer collisions and solidified my understanding of state synchronization in peer-to-peer topologies."

#### Q52: "How did you use AI tools in this project, and what did you verify yourself?"
* **Spoken Model Answer**: "I used AI tools as an architectural sounding board and code generator for boilerplate—specifically generating initial Tailwind card gradients, regex patterns, and Framer Motion spring physics variants. However, I personally audited and verified the distributed state integrity: I designed the server-authoritative state flow in `unoEngine.js`, fixed the two-player reverse card edge cases, manually wrote the Web Audio frequency threshold analysis in `useVoiceChat.ts`, and verified Redis TTL expiration behaviors using `redis-cli monitor`. I treated AI like a junior pair programmer: fast at drafting, but requiring thorough architectural review on security, concurrency, and game invariants."
* **Go Deeper**: "This report itself is proof: I know every file path, line number, edge case, and architectural tradeoff in this codebase."

#### Q53: "Why did you build this as a solo project instead of joining a group?"
* **Spoken Model Answer**: "In my 2nd year, group projects often divide work along shallow lines—one person makes a static UI, another writes simple CRUD routes. I specifically wanted to master full-stack distributed systems end-to-end. By building it myself, I was forced to understand how frontend state in Zustand binds to WebSocket packets, how Redis caches JSON sessions, how Node's event loop handles turn timers, and how browser WebRTC interacts with STUN servers. It gave me complete architectural clarity across the entire stack."
* **Go Deeper**: "Now that I've mastered these fundamentals, I can collaborate much more effectively in engineering teams because I understand the challenges on both sides of the network boundary."

#### Q54: "If you were to start this project again from scratch today, what would you do differently?"
* **Spoken Model Answer**: "I would make three architectural pivots from day one:
  1. I would design the network protocol around **state deltas** rather than broadcasting the full `roomState` JSON, reducing WebSocket bandwidth by 80%.
  2. I would sanitize opponent hands at the socket layer to prevent card snooping.
  3. I would implement an SFU media server (like LiveKit) instead of full-mesh WebRTC to comfortably scale voice rooms up to 8 players without taxing client devices."
* **Go Deeper**: "Experiencing these scaling boundaries firsthand taught me how initial architectural choices dictate system performance limits."

#### Q55: "How did you test this game with multiple players during development?"
* **Spoken Model Answer**: "I tested locally by opening four separate browser profiles: Chrome standard, Chrome Incognito, Brave, and Edge. This gave each tab a unique localStorage session and independent socket connection. I used Chrome DevTools' Network throttling to simulate 3G network latency, testing whether turn timers and disconnect-recovery grace periods functioned properly under adverse network conditions. I also monitored Redis keys using `redis-cli MONITOR` to verify that TTL expirations and state updates fired at the exact millisecond cards were played."
* **Go Deeper**: "For WebRTC, I used Chrome's internal diagnostic tool `chrome://webrtc-internals` to inspect packet loss, audio jitter, and ICE candidate pair states in real time."

---

## 14. Live Demo Script & Recovery Guide

### 14.1 Step-by-Step 3-Minute Demo Script

| Time | Action | What to Say | What to Point Out in Code |
| :---: | :--- | :--- | :--- |
| **0:00 - 0:30** | Open `http://localhost:3000`. Enter name "Arpit", select 🦊 avatar, click **Create Room**. | *"Here is the landing page. Notice the real-time server indicator showing our active Socket.IO connection. Clicking 'Create Room' emits `create_room` and generates a 6-letter room code in Redis."* | Show `roomService.js:26` (`redisClient.set(room:CODE)` with 2h TTL). |
| **0:30 - 1:00** | Open second browser in Incognito. Paste room URL. Enter name "Interviewer", select 🦁 avatar. | *"In this second incognito window, the user joins via the room code. The server immediately registers the new socket, adds them to the Redis room state, and dispatches `player_joined` to both screens."* | Show `socketEvents.js:122` (`socket.join(roomCode)` and `player_joined` broadcast). |
| **1:00 - 1:45** | Both players click **Ready**. Host clicks **Start Game**. | *"Now both players are ready. The host clicks Start Game. The server's `UnoEngine` deals 7 cards to each player using the Fisher-Yates shuffle algorithm and starts a 20-second turn countdown."* | Point out `unoEngine.js:28` (`initializeGame()`) and `TurnTimer.tsx`. |
| **1:45 - 2:30** | Play matching cards. Demonstrate turn indicator, sound synthesis, and Wild color picker. | *"Watch the turn validation: when Player 1 plays a card, Player 2's cards are disabled. When Player 1 plays a Wild card, the color picker modal appears. The move is validated on the backend before the discard pile updates."* | Show `cardValidator.js:7` and `ColorPickerModal.tsx`. |
| **2:30 - 3:00** | Click the Mic icon on both tabs and speak. Show speaking pulse. | *"Here is the WebRTC voice chat. Notice the green pulse border around the avatar when I speak. That's powered by real-time Web Audio API frequency analysis sampled every 100ms."* | Show `useVoiceChat.ts:202` (`analyser.getByteFrequencyData()`) and `VoiceIndicator.tsx`. |

---

### 14.2 The 3 Most Likely Things to Break & How to Recover

1. **Microphone Permission Denied or Echo Feedback**:
   - *Symptom*: Red "Mic Denied" badge appears, or piercing audio feedback occurs when testing two browser windows on the same computer.
   - *Fix*: Mute one tab's microphone immediately! Explain to the interviewer: *"Because both browser tabs are running on the same physical machine with one microphone and speakers, acoustic feedback occurs. In real usage, players are on separate physical devices."*
2. **Redis Connection Refused**:
   - *Symptom*: Backend logs display `Failed to connect to Redis. Running without Redis adapter`.
   - *Fix*: Don't panic! The backend has an automatic fallback to `inMemoryRooms = new Map()` in `roomService.js:30`. Say: *"Notice how our resilient architecture detected that the Redis service was unavailable and gracefully downgraded to in-memory state management without interrupting gameplay."*
3. **Port 3001 Already in Use**:
   - *Symptom*: Backend fails to start with `EADDRINUSE: 3001`.
   - *Fix*: Open PowerShell and run: `Stop-Process -Id (Get-NetTCPConnection -LocalPort 3001).OwningProcess -Force`, then restart `npm run dev`.

---

## 15. Handling the "Did You Use AI?" Question

### Spoken Response (Say This Verbatim with Confidence):
> *"Yes, I actively used modern AI tools like Claude and ChatGPT as architectural assistants and pair programmers while building this project—just as senior engineers use AI in modern software teams.
> 
> Specifically, I used AI to rapidly scaffold boilerplate UI components—like configuring Framer Motion spring transition variants, drafting Tailwind color gradients, and setting up initial TypeScript interfaces.
> 
> However, every core engineering decision, distributed state invariant, and system boundary was designed, debugged, and validated by me. When AI generated naive game logic that trusted client payloads, I refactored it into a strict server-authoritative model in `UnoEngine.js`. When WebRTC connections collapsed during three-player mesh signaling, I debugged the SDP glare condition myself and implemented asymmetric offer-initiator roles. I wrote the Web Audio frequency sampling thresholds, configured the Redis TTL caching strategy, and verified all state mutations against the official UNO rulebook.
> 
> Using AI allowed me to build a project of this scale and complexity in a fraction of the time, but I understand every single line of code, every file path, and every architectural tradeoff in this repository."*

---

## 16. Last-Minute Cheat Sheet (1-Page Summary)

### Stack in One Line
**Next.js 14 (App Router) + TypeScript + Node.js/Express + Socket.IO + Redis + MongoDB + WebRTC + Web Audio API + Zustand + Framer Motion**

### Architecture in 5 Lines
1. **Frontend**: Client-rendered Next.js 14 SPA using Zustand stores and Framer Motion spring physics.
2. **Transport**: Socket.IO persistent WebSockets with JWT/UUID handshake authentication.
3. **Game Engine**: Server-authoritative `UnoEngine` class validating moves, managing turn loops, and shuffling decks.
4. **Data Tier**: Redis caches active room and player sessions with 2-hour TTLs; MongoDB persists cold match histories.
5. **Voice Pipeline**: Peer-to-peer WebRTC mesh audio with Web Audio API FFT frequency analysis for speaking detection.

### Top 10 Facts & Numbers to Mention
1. **108 Cards**: Standard UNO deck generated with crypto UUIDs.
2. **7 Cards**: Initial deal count per player.
3. **20 Seconds**: Server-enforced turn timer timeout before auto-draw.
4. **6 Characters**: Room code length generated via base-36 string slicing.
5. **2 Hours**: Redis TTL expiration on active room state (`room:${roomCode}`).
6. **24 Hours**: Redis TTL expiration on player session records (`player:${playerId}`).
7. **256 FFT Size**: Fast Fourier Transform window on `AnalyserNode` yielding 128 frequency bins.
8. **15 Amplitude Threshold**: Cutoff value separating ambient room noise from active human speech.
9. **100 Milliseconds**: Polling interval for Web Audio API frequency sampling.
10. **$O(N^2)$ Mesh Scaling**: WebRTC connection formula: $\frac{N(N-1)}{2}$ connections per room.

### 5 Strengths to Emphasize
1. **True Server Authority**: Client cannot fake cards or play out of turn.
2. **Multi-Tier Storage Architecture**: In-memory Redis speed + durable MongoDB historical persistence.
3. **Zero Audio Asset Overhead**: All sound effects and speaking detection are procedurally synthesized via Web Audio API.
4. **Graceful Degradation**: Backend automatically falls back to in-memory maps if Redis is offline.
5. **Full Rule Compliance**: Supports skips, reverses (including 2-player reverse-as-skip), wild color declarations, UNO calls, and missed-UNO challenges.

### 5 Weaknesses with Honest Answers
1. **Hand Snooping**: Full `roomState` broadcast sends opponent hands over the wire $\to$ *Fix: Mask hands to integer counts before broadcast.*
2. **No Redis Locking**: Rapid concurrent moves can cause lost update race conditions $\to$ *Fix: Implement Redis Lua scripts or Redlock.*
3. **STUN-Only WebRTC**: Fails behind Symmetric NAT firewalls $\to$ *Fix: Add a TURN relay server (Coturn).*
4. **Mesh Voice Limits**: Fails at 8 players $\to$ *Fix: Migrate to a Selective Forwarding Unit (SFU).*
5. **No Socket Rate Limiting**: Malicious clients can flood actions $\to$ *Fix: Add `rate-limiter-flexible` to socket middleware.*

### 5 Things NOT to Claim
1. **Do NOT claim user accounts/auth is fully implemented in MongoDB**: The `User.js` model is currently unused; players join as anonymous guests via UUIDs.
2. **Do NOT claim this handles 10,000 players right now**: Full-mesh WebRTC and single-node Node.js limits safe concurrency to ~100-200 players.
3. **Do NOT claim voice chat works on every corporate/mobile network**: Without TURN servers, symmetric NATs block direct P2P audio.
4. **Do NOT claim game state survives a database wipe**: Games in progress live in Redis, not MongoDB.
5. **Do NOT claim opponent hands are encrypted on the wire**: The JSON payload contains all card objects; the client UI simply hides them.

---

## 17. Self-Test: 15 Quick-Fire Questions

*Test yourself before the interview! Answer each question in your head, then check your answers against the key below.*

1. Which file contains the core UNO state machine and rule execution?
2. What algorithm is used to shuffle the card deck, and what is its time complexity?
3. What is the Redis key pattern and TTL for an active room?
4. In a 2-player game, how does a Reverse card behave?
5. Which browser API is used to calculate whether a player is currently speaking?
6. What FFT size is configured on the `AnalyserNode` in `useVoiceChat.ts`?
7. What happens if a player fails to call UNO and an opponent challenges them?
8. Where are player JWT tokens verified during the WebSocket connection phase?
9. When is data written to MongoDB?
10. What does `@socket.io/redis-adapter` do?
11. Why does the client use `React.memo` on the `Card` component?
12. What public STUN server is configured in `useVoiceChat.ts`?
13. If Redis is not running locally, does the backend crash on startup?
14. What are the three invariant checks run in `unoEngine.js:playCard()`?
15. Why does the application use Zustand instead of React Context?

---

### Answer Key
1. `backend/src/game/unoEngine.js`.
2. Fisher-Yates (Knuth) shuffle algorithm; $O(N)$ time complexity.
3. `room:${roomCode}`; 2-hour TTL (7,200 seconds).
4. It acts as a **Skip** card, giving the player another turn immediately.
5. Web Audio API (`AnalyserNode` with `getByteFrequencyData()`).
6. FFT size of `256` (producing 128 frequency bins).
7. The server enforces a 2-card draw penalty on the player holding 1 card.
8. In `backend/src/socket/socketMiddleware.js:15` via `jwt.verify()`.
9. Only when a match concludes (`result.gameOver === true`) inside `gameService.saveGameToDb()`.
10. It coordinates Socket.IO event broadcasts across multiple clustered Node.js server instances using Redis Pub/Sub.
11. To prevent unnecessary re-renders of all hand cards during frequent timer tick events.
12. `stun:stun.l.google.com:19302` and `stun:stun1.l.google.com:19302`.
13. No; it catches the timeout error and falls back to in-memory `Map` instances (`inMemoryRooms`).
14. 1) Player turn ownership, 2) Card ownership in server hand, 3) Card play legality against discard top card/color.
15. To prevent cascading re-renders across the component tree and allow components to subscribe to granular state slices outside React component life-cycles.

---
*Report generated and cross-verified against the UNO workspace codebase.*

