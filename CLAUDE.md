# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

«go_home» — a Russian-language alcohol counter PWA (React 18 + TypeScript, Create React App). It tracks drinks and computes blood alcohol concentration (‰) in real time, subtracting alcohol already neutralized by the body. Deployed to GitHub Pages at https://yahevin.github.io/go_home.

## Commands

- `yarn dev` — raise both at once: `dev.sh` (repo root) runs the backend (`uv run uvicorn app.main:app --port 8000 --reload` in `backend/`) and the CRA dev server (port 3000, proxies `/api` → 8000); Ctrl+C or one process dying stops both
- `yarn start` — dev server (CRA)
- `yarn build` — production build (`.env` sets `PUBLIC_URL` for GitHub Pages; deployment goes to the `build` branch)
- No test infrastructure. ESLint/Prettier configs exist but no lint script; run `npx eslint src --ext .ts,.tsx` if needed.

Prettier: single quotes, semicolons, 2-space indent, 120 print width, es5 trailing commas.

## Architecture

**No router.** Navigation is stage-based: `currentStage` in the zustand store switches screens inside `src/components/App/index.tsx` (`INITIAL` → `SELECT_LEVEL` → `PREPARE_TO_INPUT`; `INTOXICATION_INFO` and `GRAPH` reachable via SideMenu). Stages are defined in `src/constants/stages.ts`.

**State: `src/hooks/useStore.ts`** — a single zustand store. Slices that must survive reloads (level, weight, tips visibility, drinks) persist to localStorage via `store2` directly inside their setters, using keys from `src/constants/storeKeys.ts`. Input slices (volume/strength/time) and concentration are ephemeral. `currentStage` is ephemeral but **derived at load** by `initSession.ts` (runs before the store is created): no drinks, an expired session (wipe `drinks` + welcome) or a sober-but-recent one (welcome, history kept — «Приступим!» anchors the new wave) → `INITIAL`; an active session → straight to `PREPARE_TO_INPUT`. Expiry is `isSessionExpired` (`sessionExpiry.ts`): concentration reached 0 more than `SESSION_WINDOW` (8 h, `constants/common.ts`) ago — the sobering moment is computed from the residue at the last record ÷ neutralization speed. The same check re-runs on manual `addDrink` (a wiped session gets a fresh «начало» anchored at the new drink) and, because a resumed PWA/tab doesn't reload the page, on `visibilitychange` via `useSessionWatcher` → `recheckSession` (any sober user lands on `INITIAL`, wiping only when expired); within the 8 h window a sober gap > `SOBER_GAP` before the new drink instead starts a new wave with its own anchor (see the drink-record section above). Outside React, access state imperatively via `useStore.getState()` (see utils).

**One drink record type (`src/types/index.ts`):** `Drink = {id, timestamp, volume, strength, percentage, kind?}` — every entry lives in the store + LS key `drinks`, kept in append order («undo last input» drops the last element; a trailing wave anchor is dropped only when an earlier anchor exists); the on-page list displays a newest-first sorted copy. `percentage` is the share of the drink actually consumed (new entries default to 100). A record with `kind: 'start'` is a session anchor «начало» (zero volume/strength; in the list it renders date-only, edits time-only, no delete). There can be **several** — the protocol is split into drinking waves, each with its own anchor: created by «Приступим!» (`startSession.ts`) and, whenever the user was sober for more than `SOBER_GAP` (1 h, `constants/common.ts`) before the new drink, by `applyAnchor` (assistant input) and `addDrink` (manual input) via `isNewWaveNeeded`; an explicit «начал 20 минут назад» sets the stated time (clamped to the first logged drink) — as a new wave's anchor when sober > `SOBER_GAP` before it, otherwise it moves the current wave's anchor; the sobering moment itself is `getSoberingMoment` (`sessionExpiry.ts`). `migrateDrinks.ts` runs once at store init (now via `initSession`), merging legacy `drink_notes`/`current_drinks` keys into `drinks`; `initSession` also synthesizes a «начало» for legacy drink data lacking one. `Note` type is kept only for that migration.

**Domain logic lives in `src/utils/`:**
- `computeConcentration.ts` — the pure calculation core (works without the store; `getConcentration.ts` is a thin wrapper reading the store). Takes the drinks list (each contributing `volume × percentage / 100`), keeps the whole session when a «начало» record exists (`getActualNotes`; otherwise the last 8 hours), sorts by timestamp, then walks the timeline adding pure ethanol (`getAlcoholVolume`) and subtracting neutralized amounts (`getResurrection` = level speed × hours × weight). «Начало» anchors split the timeline into waves (a drink belongs to the latest anchor not after it); each wave's subtraction clock starts at its own anchor: the wave's pre-first-drink deficit is **not** floored at 0 and is absorbed by the wave's first drink (models drinking before the app was opened); after each drink the accumulator floors at 0. Returns `alcoholVolume` (g) and `concentration` (‰ = volume / weight).
- `addDrink.ts` / `removeDrink.ts` / `updateDrink.ts` — list mutations; all call `updateConcentration()` after `setDrinks`.
- `useUpdateCounter` (hook) — recomputes concentration every 3 s so the header counter ticks down as alcohol metabolizes.
- `inputScale.ts` — volume/strength sliders are non-linear; raw slider values map to real values via `strengthScale`/`volumeScale`, and back via `inverseStrengthScale`/`inverseVolumeScale` (used to seed the edit modal).

**Styling is dual and intentional:**
- Screen components use `styled-components` (each component folder has `index.tsx` + `styles.ts`)
- `src/shared/` primitives (Button, FormControl, …) use MUI's `materialStyled`
- MUI is wired to styled-components as its style engine via the `@mui/styled-engine` → `@mui/styled-engine-sc` alias (package.json `resolutions` **and** tsconfig `paths`) — don't remove either side of that pairing.

**Layout:** `src/components/<Screen>/` with nested children, `src/shared/` shared styled primitives, `src/constants/` (theme, colors, all UI strings in `text.ts`, level table, time presets), `src/utils/` domain logic. The main screen (`PrepareScreen`) is a single static input flow (volume/strength sliders + "time ago" radios) with the editable drink history list (`DrinksList`) below; editing an entry opens `EditDrinkModal` over the shared `Modal` (portals into `#overlay`).

## Conventions

- UI strings and code comments are in Russian; all user-facing text is centralized in `src/constants/text.ts` — add new strings there, not inline.
- App version lives in `APP_VERSION` (`src/constants/common.ts`), shown at the bottom of the info screen so the user can verify the PWA updated locally; bump it (and `package.json`'s `version` to match) on every release.
- Imports use the `src/*` path alias (configured in tsconfig `baseUrl`/`paths`).
- Resistance "levels" (a–d) map to neutralization speeds in `src/constants/levels.ts`; weight default is 80 kg.

## Assistant mode (backend/ + AssistantScreen)

Python backend in `backend/` (FastAPI + uvicorn, uv-managed, `crewai==0.148.0` pinned: 1.x pulls lancedb without macOS x86_64 wheels) parses natural-language phrases into drink records via a CrewAI pipeline: **intent agent** (phrase → structured drinks incl. `kind_hint`, dialog `{dialog}` context from `history`) → **MCP web search** `web_search_prime` (z.ai Coding Plan, double-JSON-decoded in `app/crew/zai_search.py`) → **searcher agent** (single LLM call extracting ABV from prefetched snippets; no agent tool loops) → **return module** (`app/crew/assembler.py`, pure Python: volume math, clamps, strength cascade specified→searched→fallback table→question, fuzzy name join). Off-topic/insulting phrases route to the **chat agent** (`CHAT_TASK`, temp 0.85): a deliberately rude Dionysus roast persona — off-topic gets sarcasm, wit/aggression gets punched back in kind (mama jokes included, per owner's spec); edit-requests still carry the manual-edit hint after a jab. Fallback table (`fallbacks.py`) is checked BEFORE web search. LLM = z.ai Coding Plan via OpenAI-compatible endpoint (env: `ZAI_API_KEY`, `ZAI_MODEL=glm-5.3-flash`, `ZAI_BASE_URL`). REST: `POST /api/assistant/parse` returns relative time (`minutes_ago`/`clock_time`); frontend (`AssistantScreen`, stage `ASSISTANT`, two exclusive collapsible panels: chat + DrinksList `isBare`) applies via `setDrinks`+`updateConcentration` (`applyAssistantDrinks.ts`), chat persists to LS `assistant_history`. Frontend→backend in dev: `src/setupProxy.js` (CRA ignores `.ts`!; http-proxy-middleware v4 needs `pathFilter`, express-mount strips `/api`). Tests: `uv run pytest` (backend), mock mode `REACT_APP_ASSISTANT_MOCK=1` (frontend). Docker → GHCR via `.github/workflows/backend.yml`.

