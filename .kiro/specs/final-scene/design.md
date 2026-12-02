# Design — Final Scene (Ballroom)

## Overview

After the player escapes Room 3 they enter a gothic corridor and walk to its far end, triggering a
transition into the Ballroom — the game's final scene. The Ballroom is a large atmospheric space
where reaching the dance-floor centre plays a closing sequence and returns the player to the lobby.

This document describes how the corridor end-trigger, the Ballroom scene component, and the
GameScreen integration will be built. It does **not** cover changes to rooms 1–3.

---

## Architecture

The final scene slots into the existing phase-switching architecture of `GameScreen.tsx`. No new
routing or state-management pattern is introduced.

```
GameScreen (phase state)
  │
  ├─ phase === "corridor"  →  <Corridor onThrough={enterBallroom} />
  │                              └─ THROUGH_Z threshold fires onThrough
  │
  └─ phase === "ballroom"  →  <Ballroom onExit={exitToLobby} />
                                 └─ CENTER proximity fires ending sequence
                                 └─ "Return to Lobby" button calls onExit
```

Asset preloading follows the same ahead-of-time pattern used by every earlier room:
`preloadBallroom()` is called in a `useEffect` when `phase === "corridor"`.

---

## Components and Interfaces

### `Corridor.tsx` — updated props

```ts
interface CorridorProps {
  active: boolean;
  flashlight: boolean;
  onReady: () => void;
  onThrough?: () => void;   // new — fires once when player reaches far end
}
```

Threshold constant added: `const THROUGH_Z = -40` (back wall sits at `−LENGTH + 2 = −42`).

A `triggered` ref (`useRef(false)`) is set to `true` on the first call to `onThrough` and reset
when `active` becomes `false`, so a retry works correctly.

---

### `src/components/shared/ballroomModel.ts` — new file

```ts
export const BALLROOM_MODEL = "/models/ball-room.glb";

// Sets castShadow / receiveShadow on every mesh in the loaded scene.
export function ballroomScene(scene: THREE.Group): void

// Calls useGLTF.preload(BALLROOM_MODEL).
export function preloadBallroom(): void
```

---

### `Ballroom.tsx` — new component

```ts
interface BallroomProps {
  active: boolean;
  flashlight: boolean;
  onReady: () => void;
  onExit: () => void;   // "Return to Lobby"
}
```

Internal state:

```ts
type EndState = "playing" | "fading" | "title";
const [end, setEnd] = useState<EndState>("playing");
```

Scene structure:

```
<Ballroom>
  <color />  <fog />  <hemisphereLight />
  <Flashlight />
  <BallroomModel />         ← useGLTF + ballroomScene prep
  <GhostFigures />          ← atmospheric, non-interactive
  <FpsControls />
  [overlay]                 ← CSS-module fade + title card driven by `end` state
```

---

### `Ballroom.module.css` — new file

| Class | Purpose |
|-------|---------|
| `.overlay` | Full-screen black fade, z-index 10, `pointer-events: none` while fading |
| `.titleCard` | Centred title card shown in `"title"` state, z-index 11 |
| `.titleCard h2` | Ending headline, Creepster font, gold colour |
| `.titleCard button` | "Return to Lobby" styled to match existing game buttons |

---

### `GameScreen.tsx` — additions

New phase value:

```ts
type Phase = ... | "corridor" | "ballroom";
```

`inside` expression covers `"ballroom"`. New callback:

```ts
const enterBallroom = useCallback(() => {
  setBagOpen(false);
  setRoomFade(true);
  roomTimers.current.forEach(id => window.clearTimeout(id));
  roomTimers.current = [
    window.setTimeout(() => setPhase("ballroom"), 700),
    window.setTimeout(() => setRoomFade(false), 3000),
  ];
}, []);
```

`useAmbience` gains a `"ballroom"` case. `SoundEngine` already silently ignores unregistered
ambience strings, so no engine change is needed until a music track is authored.

---

## Data Models

No new persistent data is introduced. The `Progress` store and `Bag` interface are unchanged.
The Ballroom is purely a linear closing sequence; there is nothing to save or restore.

Constant values that parameterise the scene (adjustable after first in-engine measurement):

| Constant | Initial value | Purpose |
|----------|--------------|---------|
| `THROUGH_Z` | `-40` | Corridor exit threshold |
| `BALLROOM_MODEL` | `"/models/ball-room.glb"` | Asset path |
| `BOUNDS` | `{minX:-12, maxX:12, minZ:-16, maxZ:16}` | FPS nav limits |
| `SPAWN` | `{x:0, z:14, lookAt:[0,1.6,0]}` | Player start |
| `CENTER` | `{x:0, z:0}` | Ending trigger point |
| `TRIGGER_RADIUS` | `2` | Proximity in metres to fire end sequence |

---

## Files Changed / Created

| File | Change |
|------|--------|
| `src/components/game/Corridor.tsx` | Add `onThrough` prop + threshold trigger |
| `src/components/game/Ballroom.tsx` | **New** — ballroom scene |
| `src/components/game/Ballroom.module.css` | **New** — ending overlay styles |
| `src/components/shared/ballroomModel.ts` | **New** — model prep helper + preload |
| `src/components/game/GameScreen.tsx` | Add `"ballroom"` phase, `enterBallroom`, wiring |

---

## Out of Scope

- Ballroom puzzle or interactive mechanic
- NPC / enemy in the ballroom
- Custom ballroom music (audio asset not yet available)
- Credits sequence beyond the closing title card
- Any refactor of rooms 1–3 or the corridor geometry
