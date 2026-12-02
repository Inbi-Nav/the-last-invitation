# Project Architecture

**The Last Invitation** is a first-person horror escape-room game built with React 19, TypeScript, Vite, Three.js 0.187 and React Three Fiber 9.

---

## High-level flow

```
Lobby → GameScreen → Exterior cinematic → Mansion interior
       → Room 1 (HauntedRoom) → Room 2 (chase) → Room 3 (maze)
       → Corridor → [Ballroom – final scene, to be built]
```

`GameScreen.tsx` owns the top-level `Phase` union and renders exactly one scene at a time. Transitions are driven by timed `setPhase` calls and black-screen fades (`zoneFade`).

---

## Directory layout

```
src/
  audio/           SoundEngine singleton, per-room audio helpers, useAmbience hook
  components/
    game/          3-D scene components (one per room / environment)
      room1/       Room 1 components & assets
      room2/       Room 2 components & assets
      room3/       Room 3 components & assets
    shared/        Reusable 3-D pieces (props, doors, bag HUD)
    ui/            2-D overlay widgets (Gothic buttons, icons)
    inventory/     Bag / inventory panel
    lobby/         Lobby screen
    start/         Start-screen / title
  game/
    room1/         Room 1 pure logic (store, loot, enemy sim)
    room2/         Room 2 pure logic (store, enemy sim, samples)
    room3/         Room 3 pure logic (store, maze, sim, puzzles)
    progress/      Shared progress store (HP, bag, claims)
  state/           React context (PlayerContext)
  utils/           Misc helpers (storm generator)
  data/            Static item definitions
```

---

## Key architectural patterns

### Phase / scene switching
`GameScreen` holds a `Phase` string in local state. Entering a new room calls `enterX()` which triggers `zoneFade`, waits ~600 ms, then sets the new phase.

### Stores
Per-room game state lives in plain-object stores with a subscribe/get API consumed via `useSyncExternalStore`. No Redux or Zustand. See `src/game/room3/store.ts` for the canonical pattern.

### 3-D scene components
Each room exports a default component that accepts `active`, `flashlight`, `onReady`, and an `onThrough`/transition callback. The corridor (`Corridor.tsx`) follows the same contract.

### FPS controls
`FpsControls` (`components/game/fpsControls.tsx`) handles pointer-lock, WASD/arrow movement, sprint, and gravity. Rooms pass `bounds`, `floorAt`, `spawn`, and an optional `onFrame` for custom collision.

### Flashlight
`<Flashlight>` lives in `HauntedRoom.tsx` and is re-used by every subsequent scene via import.

### Audio
`sound` singleton from `SoundEngine.ts`. Room-specific sample lists live in `src/game/<room>/samples.ts`.

### Assets
3-D models are `.glb`/`.fbx` under `public/`. Loaded with `useGLTF` / `useGLTF.preload`. Scene-preparation helpers (`mazeProps`, `hallDoor`, etc.) live in `components/shared/`.
