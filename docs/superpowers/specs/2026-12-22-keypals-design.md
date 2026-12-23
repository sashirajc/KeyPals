# KeyPals — Technical Design Spec

**Date:** 2026-12-22  
**Status:** Approved  
**Target:** Toddler-first, offline-first browser game for learning letters `A–Z` and numbers `0–9` with a physical keyboard.

---

## 1. Intent, Goals & Non-Goals

### Goals
- Teach toddlers letter and digit recognition on a physical keyboard in a calm, high-contrast, distraction-free environment.
- Give parents five clear, unambiguous play modes (no invalid mode combinations).
- Work 100% offline with zero external image, audio, or font CDN dependencies.
- Build with clean separation of concerns (pure data, pure state machine, Web Audio synth, thin React UI) and automated unit/component tests.
- Produce a static bundle ready for **Amazon S3 + CloudFront** hosting.

### Non-Goals (for v1)
- No backend, user accounts, analytics, ads, or persistent progress dashboards.
- No auto-advance timer (child/parent controls pacing).
- No alternating `A → 1 → B → 2` mode.
- No custom hand-drawn inline SVGs in v1 (see Roadmap below).
- No AWS provisioning/CDK scripts in this phase (app architecture is kept S3/CloudFront-ready).

### Anti-Goals
- Never show red X marks, error text, or harsh sounds on wrong keypresses.
- Never reveal the answer automatically when the wrong key is pressed.
- Never trap toddlers in browser shortcuts, button focus loops, or audio spam from key-mashing.

---

## 2. Approaches Considered

| Approach | Trade-offs | Decision |
|---|---|---|
| **Vite + React + TypeScript + Tailwind CSS + Vitest** | Fast tooling, strict types for modes/state machine, clean testing story, outputs pure static `dist/`. | **Selected** |
| Vanilla TypeScript + Vite | Fewer dependencies, but more manual DOM wiring for accessible controls and UI tests. | Rejected |
| Next.js | Unnecessary server/routing complexity for a single-screen static game. | Rejected |

**Visual asset approach:**
- **Large system emojis (v1)** behind a dedicated `Illustration` component, keeping token/build cost low while still rendering crisp, joyful visuals offline.
- **Follow-up task (v2):** Swap emoji visuals in `Illustration` + `content.ts` to 36 custom flat inline SVGs for OS-identical rendering without touching game logic or tests.

---

## 3. Core Gameplay & Modes

Represented as a strict 5-member union so invalid combinations (like "Mixed + Sequential") cannot exist:

```ts
export type GameMode =
  | 'alphabet-seq'   // A → Z in order (default)
  | 'alphabet-rand'  // A–Z shuffled
  | 'numbers-seq'    // 0 → 9 in order
  | 'numbers-rand'   // 0–9 shuffled
  | 'mixed-rand';    // A–Z & 0–9 combined, always shuffled
```

- **Default mode:** `alphabet-seq`.
- **Mode & Sound persistence:** Saved in `localStorage` (wrapped in `try/catch` for restricted/private browsing).
- **Random cycle anti-repeat:** When a shuffled deck reaches the end, reshuffle using Fisher-Yates so the first item of the new cycle is never the same as the last item of the previous cycle.

---

## 4. State Machine & Keyboard Rules

The game uses a pure reducer in `src/game/state.ts` with two phases: `prompt` and `celebrating`.

```mermaid
stateDiagram-v2
    [*] --> prompt
    prompt --> celebrating: matching alphanumeric key (plays chime)
    prompt --> prompt: wrong alphanumeric key (plays soft boop if cooldown elapsed)
    prompt --> prompt: repeat / modifier / shortcut / Space / Enter / punctuation (ignore)
    celebrating --> prompt: Space / Enter / Next button (advance deck)
    celebrating --> celebrating: any other key or repeat (ignore)
    prompt --> prompt: change mode (rebuild deck, reset)
    celebrating --> prompt: change mode (rebuild deck, reset)
```

### Edge Cases
1. **Held keys (`event.repeat === true`):** Ignored completely in all phases.
2. **Shift vs. system shortcuts:** Standalone `Shift`, `Control`, `Alt`, `Meta`, `CapsLock`, `Tab`, `Escape`, arrows, and function keys are ignored. Key combos with `ctrlKey`, `metaKey`, or `altKey` are passed through so browser shortcuts (e.g., `Cmd+R`) keep working. `Shift` held while pressing a letter (e.g., `Shift+A` -> `'A'`) **still matches** `a` case-insensitively.
3. **Numpad support:** Match digits using `event.key` (`'0'`–`'9'`), with a fallback to `event.code` (`'Numpad0'`–`'Numpad9'`) so the numpad works even when NumLock is off.
4. **Wrong-key audio throttling:** Track `lastWrongSoundAt` (timestamp passed into the pure reducer/action so tests are deterministic with no real timers) and suppress the soft boop if fewer than `400ms` have passed since the last boop.
5. **Space & Enter behavior:**
   - In `prompt`: ignored silently (no boop, does not skip).
   - In `celebrating`: advances to the next item and calls `event.preventDefault()` to avoid page scrolling or re-activating focused buttons.
6. **Parent control focus trap:** Clicking any control button calls `event.currentTarget.blur()` immediately after updating state, preventing a toddler's next Space/Enter press from toggling Mute or switching modes.
7. **Same key pressed during celebration:** Silently ignored (never plays a wrong boop).
8. **Zero (`0`) presentation:** Instead of rendering an object emoji that could look like "1", render a clean empty dotted plate/basket container labeled `"Zero!"` / `"0 Apples"`.
9. **Counting (`1–9`) presentation:** Repeat the item's emoji exactly `N` times inside a centered, high-contrast countable grid (e.g., max 5 columns per row like a ten-frame) so toddlers can point and count.
10. **Web Audio autoplay policy:** Lazily create and `resume()` the `AudioContext` on the first user gesture (keypress or button click). Wrap audio calls defensively so browsers without Web Audio still run smoothly.
11. **Reduced motion:** Respect `prefers-reduced-motion: reduce` for celebration animations.

---

## 5. Audio Design (`src/audio/sound.ts`)

- **Cheerful chime (correct):** Synthesized gentle ascending C–E–G major triad using sine/triangle oscillators with smooth gain fade-out (no clicks/pops).
- **Soft boop (wrong):** Single low, muted sine blip (~220 Hz dropping slightly to ~190 Hz, ~160ms, low volume) so it informs without startling.
- **Mute toggle:** Checked before scheduling any audio nodes.

---

## 6. Static Deployment Design (Amazon S3 + CloudFront)

- **Zero backend / zero runtime secrets:** Pure client-side SPA built by `vite build` into `dist/`.
- **Zero external assets:** No Google Fonts CDN, no remote images, no MP3 files—minimizes latency, guarantees offline reliability, and stays compatible with a strict CloudFront `Content-Security-Policy` header.
- **Caching strategy:** Vite emits content-hashed JS/CSS in `dist/assets/*`, ideal for:
  - `/assets/*` → `Cache-Control: public, max-age=31536000, immutable`
  - `/index.html` → `Cache-Control: no-cache` (or short TTL)
- **Single-screen routing:** No URL sub-routes required; standard CloudFront Default Root Object (`index.html`) is sufficient.
- **Relative-safe build:** Standard Vite `base: '/'` with no hardcoded hostnames.

---

## 7. Architecture & File Layout

```text
KeyPals/
├── docs/superpowers/
│   ├── specs/2026-12-22-keypals-design.md
│   └── plans/                            # Created next after spec approval
├── src/
│   ├── data/
│   │   ├── content.ts        # A–Z (26) and 0–9 (10) items, words, emojis, themes
│   │   └── content.test.ts   # Verifies completeness & uniqueness of catalog
│   ├── audio/
│   │   └── sound.ts          # Web Audio API chime + soft boop (lazy init)
│   ├── game/
│   │   ├── state.ts          # Pure state machine, key classifier, deck builder
│   │   └── state.test.ts     # Vitest unit tests (no DOM needed)
│   ├── hooks/
│   │   └── useKeyPals.ts     # keydown listener, localStorage, sound bridge
│   ├── components/
│   │   ├── Stage.tsx         # Prompt letter/digit or celebration card
│   │   ├── Illustration.tsx  # System emoji (A–Z), countable grid (1–9), empty tray (0)
│   │   ├── NextButton.tsx    # Large accessible Next button ("Press Space or click")
│   │   └── ParentControls.tsx# Uncluttered corner controls (5 modes + Sound toggle)
│   ├── App.tsx
│   ├── App.test.tsx          # React Testing Library smoke/integration tests
│   ├── main.tsx
│   └── index.css             # Tailwind v4 + local rounded font stack + animations
├── index.html
├── package.json
└── vite.config.ts            # Vite + Vitest configuration
```

### Builder Decisions Made (for review)
- System rounded font stack (`"SF Pro Rounded", "Hiragino Maru Gothic ProN", "Nunito", ui-rounded, "Segoe UI Rounded", system-ui, sans-serif`) for zero external font requests while feeling soft and legible.
- Enter key and clicking the large **Next** button also advance from `celebrating` alongside Space, since toddlers/parents may click or press Enter naturally.
- Cooldown for wrong-key boop set to `400ms`.
- `localStorage` keys prefixed with `keypals:` (`keypals:mode`, `keypals:sound`).

---

## 8. Future Roadmap (Deferred from v1)
- [ ] Replace system emoji illustrations in `src/components/Illustration.tsx` and `src/data/content.ts` with 36 custom flat inline SVGs for identical cross-OS visuals.
- [ ] Optional: add privacy-friendly, cookieless analytics (e.g., Cloudflare Web Analytics, Plausible, or CloudFront logs) behind a thin `src/analytics/track.ts` adapter to understand countries, devices, and popular modes.
- [ ] Optional: add S3 + CloudFront deployment guide/script once v1 is tested locally.
