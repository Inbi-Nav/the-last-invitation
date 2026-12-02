# Design — Final Scene (Ballroom)

## Overview

After the player escapes Room 3 they enter a gothic corridor. The corridor is littered with
abandoned debris along its walls (non-blocking, purely visual). At the far end sits a closed
wooden door with warm light bleeding through its edges. Pressing **E** near the door triggers a
fade transition into the Ballroom — the game's final scene. The Ballroom holds every character
and enemy from the game in a non-hostile welcome assembly, followed by a cinematic title sequence
that returns the player to the lobby.

This document describes how the corridor debris, interactive door, the Ballroom scene component,
and the GameScreen integration will be built. It does **not** cover changes to rooms 1–3.

---

## Architecture

The final scene slots into the existing phase-switching architecture of `GameScreen.tsx`. No new
routing or state-management pattern is introduced.

```
GameScreen (phase state)
  │
  ├─ phase === "corridor"  →  <Corridor onThrough={enterBallroom} />
  │                              ├─ <CorridorDebris />  (visual rubble along walls)
  │                              └─ <CorridorDoor />    (E-key interaction → onThrough)
  │
  └─ phase === "ballroom"  →  <Ballroom onExit={exitToLobby} storm={storm} />
                                 ├─ <BallroomAssembly />  (all five character types)
                                 └─ cinematic state machine → title card + Return to Lobby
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
  onThrough?: () => void;   // new — fires once when player presses E at the door
}
```

`onThrough` is passed down to `<CorridorDoor>`. The corridor itself no longer owns a threshold
constant; `CorridorDoor` manages proximity and key handling.

---

### `CorridorDebris` — inline sub-component in `Corridor.tsx`

A small functional component (or plain JSX block) rendered inside `<Corridor>`. It places a
fixed set of box and cylinder primitives at hardcoded wall-side offsets along the corridor. The
pieces lean against the walls and do not occupy the walkable centre strip. No collision geometry
is added — `FpsControls` bounds already prevent the player from walking into the walls, so the
debris is purely visual.

Example placement pattern (positions are illustrative; final values tuned after first render):

```ts
const DEBRIS = [
  { pos: [-1.8,  0.15, -6 ], rot: [0, 0.3, 0.1], scale: [0.6, 0.3, 0.2] }, // plank L
  { pos: [ 1.9,  0.1,  -9 ], rot: [0, 0,   0.05], scale: [0.4, 0.2, 0.4] }, // rubble R
  { pos: [-1.9,  0.2,  -15], rot: [0, 1.2, 0],    scale: [0.3, 0.4, 0.3] }, // plank L
  { pos: [ 1.8,  0.1,  -22], rot: [0, 0,   0],    scale: [0.5, 0.15,0.5] }, // rubble R
  { pos: [-1.85, 0.1,  -30], rot: [0, 0.5, 0.05], scale: [0.7, 0.25,0.2] }, // plank L
  { pos: [ 1.9,  0.2,  -36], rot: [0, 0,   0.08], scale: [0.4, 0.4, 0.4] }, // rubble R
];
```

Each entry renders a `<mesh>` with `<boxGeometry>` (or `<cylinderGeometry>` for rubble piles)
and a plain `<meshStandardMaterial color="#3a2a1a" roughness={1} />` to suggest old wood/stone.

---

### `CorridorDoor.tsx` — new component

```ts
interface CorridorDoorProps {
  cameraRef: React.RefObject<THREE.Camera>;
  onThrough: () => void;
}
```

Placed inside the `<Corridor>` Canvas at z ≈ −41, 1 m from the back wall (`LENGTH = 44`, back
wall at z = −44, so door sits 3 m from the wall with ~1 m of walkable space in front).

**Geometry:**
- Outer frame: a tall narrow `<boxGeometry>` (w 2.2, h 3.5, d 0.15) in dark wood colour
  `#2a1a0a`.
- Door panel: a slightly smaller box inset within the frame, same colour.
- Warm point light: `<pointLight color="#ffb347" intensity={2} distance={6} />` placed
  0.3 m behind the door (z = −41.3) to simulate light bleeding through cracks.

**Interaction logic (runs in `useFrame`):**
1. Compute `dist = camera.position.distanceTo(DOOR_POSITION)`.
2. If `dist <= DOOR_PROMPT_DIST` (2 m), set `near` state to `true`; else `false`.
3. If `near` and **E** is currently held (`useRef` key-listener on `keydown`/`keyup`), call
   `onThrough()` once (guarded by a `triggered` ref reset when the component unmounts or
   `active` becomes false).

**Prompt:**
Rendered via `<Html center distanceFactor={8}>` from `@react-three/drei`, positioned 0.5 m above
the door centre. Only mounted when `near === true`. Shows `"Press E to enter"` in a `<span>`
styled with the design-token gold colour `#d9b26a`.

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
  onExit: () => void;
  storm: React.MutableRefObject<StormState>;  // passed down to GhostFigures
}
```

Internal cinematic state machine:

```ts
type CinematicState = "playing" | "welcome" | "fading" | "title";
const [cinematic, setCinematic] = useState<CinematicState>("playing");
```

State transitions (driven by `useEffect` + `setTimeout`):
- `"playing"` → `"welcome"` immediately on mount (scene is ready, start cinematic).
- `"welcome"` → `"fading"` after `WELCOME_DURATION` (3 000 ms).
- `"fading"` → `"title"` after the CSS fade-out transition completes (800 ms).
- `"title"` is terminal; "Return to Lobby" button calls `onExit`.

Scene structure:

```
<Ballroom>
  <color />  <fog />  <hemisphereLight />
  <Flashlight />
  <BallroomModel />         ← useGLTF + ballroomScene prep
  <BallroomAssembly storm={storm} />
  <FpsControls />
  [cinematic overlay]       ← CSS-module driven by cinematic state
```

---

### `BallroomAssembly.tsx` — new component

```ts
interface BallroomAssemblyProps {
  storm: React.MutableRefObject<StormState>;
}
```

Positions all five character types in a semicircle (radius ≈ 5 m) facing the player's spawn
point at `BALLROOM_SPAWN`.

| Slot | Character | Loader |
|------|-----------|--------|
| Centre-left | Clown | `loadClown()` (existing cache in `room1/loadClown.ts`) |
| Left | Ghost-clown | `useFBX("/characters/ghost-clown.fbx")` |
| Centre | Ghost figures | `<GhostFigures storm={storm} />` (existing component) |
| Right | Oliver | `useGLTF("/characters/Oliver.glb")` |
| Centre-right | Sophie | `useGLTF("/characters/Sophie.glb")` |

All characters are placed with no behaviour scripts — they stand in idle pose, non-hostile. No
HP reduction, no chase, no attack. The `GhostFigures` component requires the `storm` ref from
`GameScreen`; it is threaded: `GameScreen` → `Ballroom` → `BallroomAssembly` → `GhostFigures`.

Clown and Ghost-clown are loaded with `useFBX` / `loadClown()` and rendered as `<primitive
object={...} />`. Clipping and scale adjustments mirror the patterns already used in Room 1 and
Room 2.

---

### `Ballroom.module.css` — new file

| Class | Purpose |
|-------|---------|
| `.overlay` | Full-screen overlay, z-index 10, transitions opacity for fades |
| `.welcomeMsg` | Centred welcome message shown in `"welcome"` state, gold text |
| `.titleCard` | Centred title card shown in `"title"` state, z-index 11 |
| `.titleCard h2` | Ending headline "THE LAST INVITATION", Creepster font, gold `#d9b26a` |
| `.titleCard button` | "Return to Lobby" styled to match existing Gothic game buttons |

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

The existing `storm` ref already in `GameScreen` is passed through:
`<Ballroom storm={storm} ... />`.

---

## Data Models

No new persistent data is introduced. The `Progress` store and `Bag` interface are unchanged.
The Ballroom is a linear closing sequence; there is nothing to save or restore.

Constant values that parameterise the scene (adjustable after first in-engine measurement):

| Constant | Initial value | Purpose |
|----------|--------------|---------|
| `DOOR_Z` | `-41` | Door mesh z position |
| `DOOR_PROMPT_DIST` | `2` | Metres from door to show prompt and accept E |
| `BALLROOM_MODEL` | `"/models/ball-room.glb"` | Asset path |
| `BALLROOM_BOUNDS` | `{minX:-12, maxX:12, minZ:-16, maxZ:16}` | FPS nav limits |
| `BALLROOM_SPAWN` | `{x:0, z:14, lookAt:[0,1.6,0]}` | Player start position |
| `WELCOME_DURATION` | `3000` | Ms the welcome overlay is shown |

---

## Files Changed / Created

| File | Change |
|------|--------|
| `src/components/game/Corridor.tsx` | Add `onThrough` prop; add `CorridorDebris` inline sub-component; render `<CorridorDoor>` |
| `src/components/game/CorridorDoor.tsx` | **New** — interactive door with proximity prompt and E-key handler |
| `src/components/game/Ballroom.tsx` | **New** — ballroom scene with cinematic state machine |
| `src/components/game/Ballroom.module.css` | **New** — cinematic overlay and title card styles |
| `src/components/game/BallroomAssembly.tsx` | **New** — all five character types in semicircle |
| `src/components/shared/ballroomModel.ts` | **New** — model prep helper and preload |
| `src/components/game/GameScreen.tsx` | Add `"ballroom"` phase, `enterBallroom`, wiring, storm passthrough |

---

## Out of Scope

- Ballroom puzzle or interactive mechanic
- Custom ballroom music (audio asset not yet available)
- Credits sequence beyond the closing title card
- Any refactor of rooms 1–3 or the corridor geometry
