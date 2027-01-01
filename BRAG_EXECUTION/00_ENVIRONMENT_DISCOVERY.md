# Phase 0 — Environment Discovery & Brag Skill Validation

## 1. Repository & Workspace Verification
- **Working Directory / Repository Root:** `c:\Users\LENOVO\Desktop\UNO`
- **Git Status:** `main...origin/main` (recent commits include `01722e3`, `a2796b8`, `c755755`, `f90da64`, `e7b219c`)
- **Project Identified:** `uno-multiplayer-frontend` (Next.js 14 frontend) paired with `backend/` (`backend` Express + Socket.IO server) for a real-time multiplayer UNO game with WebRTC voice chat.

## 2. Runtime & Tooling Inventory
| Tool / Runtime | Status | Version / Location |
|---|---|---|
| Operating System | Available | Windows (PowerShell 5.1) |
| Node.js | Available | `v24.13.1` |
| npm | Available | `11.8.0` |
| Python | Available | `Python 3.12.10` (`PIL` + `numpy` available; `playwright` Python pkg not installed) |
| `uv` | Available | `C:\Users\LENOVO\.local\bin\uv.exe` |
| FFmpeg | Available | `9.0.2-full_build-www.gyan.dev` |
| FFprobe | Available | `C:\Users\LENOVO\AppData\Local\Microsoft\WinGet\Packages\Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe\ffmpeg-9.0.2-full_build\bin\ffprobe.exe` |
| Hyperframes CLI | Cached Locally | `hyperframes v0.10.85` at `C:\Users\LENOVO\AppData\Local\npm-cache\_npx\b0f833fc354c39cf\node_modules\hyperframes\bin\hyperframes.mjs` |
| Hyperframes Headless Chrome | Cached Locally | `chrome-headless-shell` (`win64-158.0.8127.107`) at `C:\Users\LENOVO\.cache\hyperframes\chrome\...` |
| System Browsers | Available | Chrome (`C:\Program Files\Google\Chrome\Application\chrome.exe`) and Edge (`msedge.exe`) |
| MongoDB (127.0.0.1:27017) | Running | TCP port `27017` reachable |
| Redis (127.0.0.1:6379) | Not Running | TCP port `6379` closed; backend has built-in in-memory fallback |
| Docker | Installed, Daemon Stopped | Docker `29.2.1` installed; daemon not running |

## 3. Brag Skill Discovery & Documentation Audit
Two Brag-related skills are installed in the environment:
1. **`brag`** (`C:\Users\LENOVO\.gemini\config\skills\brag\SKILL.md`)
   - **Purpose:** Turns the current project into a short, polished, shareable launch video using **Hyperframes**.
   - **References Read:**
     - `references/step-1-inspect.md` (9-question rubric, color/font extraction, user flow extraction, secret-exclusion rules)
     - `references/step-2-plan.md` (`brag-plan.md` format, duration rules, reading-time floor, user-flow bias, beat sync)
     - `references/step-3-compose.md` (`composition-brief.md`, audio asset preparation, beat sync, grounding factual claims)
     - `references/step-4-deliver.md` (`npx hyperframes check` gate, `render`, poster extraction `brag.jpg`, frame-0 poster baking via FFmpeg, `share-copy.txt`)
     - `references/audio.md` (Bundled CC BY 4.0 Ende.app music tracks + precomputed `.music-cues.json`/`.md`, CC0 Kenney.nl SFX + `sfx-analysis.md`, `hyperframes beats` / `analyze_music_cues.py`)
     - `references/tones.md` (`default`, `polished`, `yc-parody`, `chaotic`, `deadpan`, `cinematic`, `app-store`)
   - **Bundled Assets Verified:**
     - 5 music tracks under `assets/music/` (`vol-1`, `vol-9`, `vol-10`, `vol-11`, `vol-12`) with precomputed cue files in `assets/music/cues/`
     - SFX libraries under `assets/sfx/` (`casino/`, `impact/`, `interface/`, `ui/`, `keyboard/`) + `sfx-analysis.md` / `sfx-analysis.json`
     - `scripts/analyze_music_cues.py` + `scripts/pyproject.toml`
2. **`brag-slim`** (`C:\Users\LENOVO\.gemini\config\skills\brag-slim\SKILL.md`)
   - Installed alongside `brag`; `brag` delegates to `brag-slim` only on specific models (`gpt-6.3-astra`, `opus-5.5`, `sonnet-5.5`, `fable-5.2`). Here, full `brag` + Hyperframes `0.10.85` is supported and will be used.

## 4. Hyperframes Execution Validation (`hyperframes doctor`)
Running `node "...\hyperframes.mjs" doctor` confirmed:
- Required checks **passed**: Node.js `v24.13.1`, FFmpeg `9.0.2`, FFprobe `9.0.2`, cached `chrome-headless-shell` `158.0.8127.107`, frames cache writable.
- Optional checks not met (not required for our workflow): `whisper-cpp`, local `kokoro-onnx` TTS (voiceover not requested), `MusicGen` (we use bundled Ende.app music tracks), Docker daemon (local Chrome+FFmpeg rendering is active).
- Inline Hyperframes documentation verified via `hyperframes docs`: `data-attributes`, `compositions`, `gsap`, `audio`, `rendering`, `troubleshooting`, `examples`, plus `check --help`, `render --help`, and `beats --help`.

## 5. Known Constraints & Execution Decisions
- **Sandbox Network Restriction:** `npx hyperframes` inside the sandbox cannot hit `registry.npmjs.org` (`403 Forbidden`), so we invoke the locally cached `hyperframes v0.10.85` CLI binary directly (`C:\Users\LENOVO\AppData\Local\npm-cache\_npx\b0f833fc354c39cf\node_modules\hyperframes\bin\hyperframes.mjs`) with `HYPERFRAMES_NO_TELEMETRY=1`.
- **Offline Composition Self-Containment:** Because rendering runs inside the sandboxed Chrome/Node environment without external network access, the Hyperframes composition will bundle or avoid external CDN failures gracefully (e.g., local fonts/CSS or fallback fonts, inline/local assets, no unresolvable remote requests).
- **Duration Reconciliation:** The Brag Skill enforces a strict **15–25s** default window unless `--duration` is explicitly passed; the master prompt suggests 60–120s "when the content supports it" while explicitly instructing: *"Follow the actual installed Brag Skill documentation... Adapt this structure if the Brag Skill uses a different documented output structure."* To honor both the Brag Skill's creative laws and the prompt's storytelling depth, we will check whether `--duration` (e.g., 45–60s) or Brag's tight 25s / extended duration works best in Hyperframes while preserving every required storyboard beat and authentic captured product footage/UI! (Wait: `brag` Step 2 explicitly permits explicit duration when specified, or 15-25s by default — we will target a crisp, punchy **24–30s** or **45s** cinematic cut where every second earns its place and stays strictly grounded in real footage/UI.)
- **Secrets Protection:** `.env.local` and `backend/.env` were never read and will never be exposed in artifacts, compositions, or renders.
