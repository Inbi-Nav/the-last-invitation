# Implementation Plan: Final Scene (Ballroom)

## Overview

Work is split into nine phases. Phase 0 is complete. Phases 1–7 deliver the playable ballroom
experience. Phase 8 calibrates bounds in-engine. Phase 9 is deferred polish.

## Tasks

### Phase 0 — Dev structure

- [x] 0.1 Inspect `GameScreen.tsx`, `Corridor.tsx`, and Room3→Corridor transition
- [x] 0.2 Remove the "The corridor waits / To be continued" placeholder overlay from `GameScreen.tsx`
- [x] 0.3 Remove the now-unused `.ending` CSS block from `GameScreen.module.css`
- [x] 0.4 Create `.kiro/steering/architecture.md`
- [x] 0.5 Create `.kiro/steering/conventions.md`
- [x] 0.6 Create `.kiro/specs/final-scene/requirements.md`
- [x] 0.7 Create `.kiro/specs/final-scene/design.md`
- [x] 0.8 Create `.kiro/specs/final-scene/tasks.md` (this file)
- [x] 0.9 Confirm `tsc -b` passes with zero errors after overlay removal

### Phase 1 — Corridor atmosphere

- [~] 1.1 Add a `CorridorDebris` inline sub-component (or plain JSX block) inside `Corridor.tsx`
  - Place box and cylinder primitives at hardcoded wall-side offsets (see `DEBRIS` array in design)
  - Use `meshStandardMaterial color="#3a2a1a" roughness={1}` for all pieces
  - Keep all pieces outside the walkable centre strip; no changes to `FpsControls` bounds
  - _Requirements: 1.2_

- [~] 1.2 Confirm debris is visible and non-blocking at runtime; adjust offsets if any piece clips into the walk path
  - Tune x/z offsets in the `DEBRIS` array until the corridor centre is clear
  - _Requirements: 1.2_

### Phase 2 — Interactive corridor door

- [~] 2.1 Create `src/components/game/CorridorDoor.tsx`
  - Props: `{ cameraRef: React.RefObject<THREE.Camera>; onThrough: () => void }`
  - Build door frame and panel geometry (`boxGeometry`) at `DOOR_Z = -41`
  - Add `<pointLight color="#ffb347" intensity={2} distance={6} />` 0.3 m behind the door
  - _Requirements: 1.3_

- [~] 2.2 Implement proximity detection and E-key interaction in `CorridorDoor.tsx`
  - Compute `dist` to door in `useFrame`; set `near` state when `dist <= DOOR_PROMPT_DIST` (2 m)
  - Attach `keydown`/`keyup` listeners via `useEffect` to track E-key held state in a ref
  - Call `onThrough()` once (guarded by `triggered` ref) when `near` and E is pressed
  - _Requirements: 1.3_

- [~] 2.3 Add `<Html>` proximity prompt in `CorridorDoor.tsx`
  - Import `Html` from `@react-three/drei`
  - Render `"Press E to enter"` in gold `#d9b26a` only when `near === true`
  - Position 0.5 m above door centre with `distanceFactor={8}`
  - _Requirements: 1.3_

- [~] 2.4 Add `onThrough?: () => void` prop to `Corridor.tsx` and render `<CorridorDoor>`
  - Thread `onThrough` from `Corridor` props down into `<CorridorDoor onThrough={onThrough ?? (() => {})} />`
  - Pass a camera ref obtained via `useThree` to `CorridorDoor`
  - _Requirements: 1.3_

- [~] 2.5 Confirm `tsc -b` passes with zero errors after door additions
  - _Requirements: 4.1_

### Phase 3 — Ballroom model helper

- [~] 3.1 Create `src/components/shared/ballroomModel.ts`
  - Export `BALLROOM_MODEL = "/models/ball-room.glb"`
  - Export `ballroomScene(scene: THREE.Group): void` — sets `castShadow`/`receiveShadow` on every mesh
  - Export `preloadBallroom(): void` — calls `useGLTF.preload(BALLROOM_MODEL)`
  - _Requirements: 2.2, 3.3_

### Phase 4 — Ballroom scene skeleton

- [~] 4.1 Create `src/components/game/Ballroom.tsx` with props `{ active, flashlight, onReady, onExit, storm }`
  - Call `useRelock(active)`, set `camera.fov = GAME_FOV` in a one-time `useEffect`, call `onReady()` on mount
  - Add `<color>`, `<fog>`, `<hemisphereLight>`, and `<Flashlight>`
  - Load `ball-room.glb` via `useGLTF` + `ballroomScene` prep; render as `<primitive>`
  - _Requirements: 2.1, 2.2, 2.3_

- [~] 4.2 Add `FpsControls` with placeholder `BALLROOM_BOUNDS` and `BALLROOM_SPAWN` constants
  - Define `BALLROOM_BOUNDS = {minX:-12, maxX:12, minZ:-16, maxZ:16}` and `BALLROOM_SPAWN = {x:0, z:14}`
  - Pass to `<FpsControls bounds={BALLROOM_BOUNDS} spawn={BALLROOM_SPAWN} />`
  - _Requirements: 2.3_

### Phase 5 — Returning characters

- [~] 5.1 Create `src/components/game/BallroomAssembly.tsx`
  - Props: `{ storm: React.MutableRefObject<StormState> }`
  - Load Ghost-clown with `useFBX("/characters/ghost-clown.fbx")`; render as `<primitive>` at semicircle slot
  - Load Oliver with `useGLTF("/characters/Oliver.glb")`; render as `<primitive>` at semicircle slot
  - Load Sophie with `useGLTF("/characters/Sophie.glb")`; render as `<primitive>` at semicircle slot
  - _Requirements: 2.4_

- [~] 5.2 Add Clown and GhostFigures to `BallroomAssembly.tsx`
  - Await `loadClown()` in a `useEffect`; store result in state; render as `<primitive>` at semicircle slot
  - Render `<GhostFigures storm={storm} />` at the centre semicircle slot
  - All five characters stand in idle pose — no behaviour, no hostility
  - _Requirements: 2.4_

- [~] 5.3 Import `BallroomAssembly` in `Ballroom.tsx` and pass `storm` prop
  - Add `<BallroomAssembly storm={storm} />` to the scene
  - _Requirements: 2.4_

### Phase 6 — Welcome cinematic

- [~] 6.1 Add cinematic state machine to `Ballroom.tsx`
  - Define `type CinematicState = "playing" | "welcome" | "fading" | "title"`
  - Drive transitions via `useEffect` + `setTimeout`: `"playing"` → `"welcome"` on mount, `"welcome"` → `"fading"` after `WELCOME_DURATION` (3 000 ms), `"fading"` → `"title"` after 800 ms fade
  - _Requirements: 2.5_

- [~] 6.2 Create `src/components/game/Ballroom.module.css`
  - Add `.overlay` (full-screen, z-index 10, opacity transition), `.welcomeMsg`, `.titleCard`, `.titleCard h2`, `.titleCard button`
  - Match existing game palette: dark background, gold `#d9b26a` text, Creepster font for headline
  - _Requirements: 2.5_

- [~] 6.3 Render cinematic overlay in `Ballroom.tsx`
  - Mount `.overlay` div during `"welcome"` and `"fading"` states; show `.welcomeMsg` text in `"welcome"`
  - Switch to `.titleCard` with `<h2>THE LAST INVITATION</h2>` and "Return to Lobby" `<button>` in `"title"` state
  - Wire button's `onClick` to `onExit` prop
  - _Requirements: 2.5_

### Phase 7 — GameScreen integration

- [~] 7.1 Add `"ballroom"` to the `Phase` union type in `GameScreen.tsx`
  - _Requirements: 3.1_

- [~] 7.2 Add `"ballroom"` to the `inside` boolean expression in `GameScreen.tsx`
  - _Requirements: 3.1_

- [~] 7.3 Implement `enterBallroom` callback in `GameScreen.tsx`
  - Pattern: `setRoomFade(true)` → 700 ms → `setPhase("ballroom")` → 3 000 ms → `setRoomFade(false)`
  - _Requirements: 3.2_

- [~] 7.4 Pass `onThrough={enterBallroom}` to `<Corridor>` in `GameScreen.tsx`
  - _Requirements: 3.2_

- [~] 7.5 Add `useEffect` to call `preloadBallroom()` when `phase === "corridor"` in `GameScreen.tsx`
  - _Requirements: 3.3_

- [~] 7.6 Add `"ballroom"` case to `useAmbience` selector in `GameScreen.tsx`
  - _Requirements: 2.6_

- [~] 7.7 Render `<Ballroom active={...} flashlight={flashlight} onReady={...} onExit={exitToLobby} storm={storm} />` when `phase === "ballroom"` in `GameScreen.tsx`
  - _Requirements: 2.1, 2.5_

- [~] 7.8 Confirm `tsc -b` passes with zero errors after full integration
  - _Requirements: 4.1_

### Phase 8 — Bounds calibration (after first playtest)

- [~] 8.1 Load game to ballroom phase in dev mode and walk the floor; measure actual navigable area
  - _Requirements: 2.3_

- [~] 8.2 Update `BALLROOM_BOUNDS` and `BALLROOM_SPAWN` in `Ballroom.tsx` with measured values
  - _Requirements: 2.3_

- [~] 8.3 Adjust `CorridorDebris` offsets in `Corridor.tsx` if any piece clips into the walk path after full scene render
  - _Requirements: 1.2_

### Phase 9 — Polish (deferred)

- [~] 9.1 Author or source a ballroom ambient audio track and register it in `SoundEngine`
  - _Requirements: 2.6_

- [~] 9.2 Add particle effects (dust motes, candle flicker) to the Ballroom
- [~] 9.3 Add idle animations to characters in `BallroomAssembly.tsx`
  - _Requirements: 2.4_

- [~] 9.4 Add final narrative voiceover or on-screen text before the title card
  - _Requirements: 2.5_

- [~] 9.5 Add `?room=ballroom` dev shortcut in `GameScreen.tsx`

## Notes

- `BALLROOM_BOUNDS` and `BALLROOM_SPAWN` are placeholder values until Phase 8 calibration.
- `SoundEngine.setAmbience("ballroom")` is a no-op until a track is authored; this is intentional.
- The `GhostFigures` component requires a `storm` ref — thread it `GameScreen` → `Ballroom` → `BallroomAssembly` → `GhostFigures`.
- Tasks marked with no `*` suffix are all required for a playable ballroom. Phase 9 tasks are deferred polish and can be skipped for MVP.

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["0.1","0.2","0.3","0.4","0.5","0.6","0.7","0.8","0.9"] },
    { "id": 1, "tasks": ["1.1"] },
    { "id": 2, "tasks": ["1.2"] },
    { "id": 3, "tasks": ["2.1"] },
    { "id": 4, "tasks": ["2.2","2.3"] },
    { "id": 5, "tasks": ["2.4"] },
    { "id": 6, "tasks": ["2.5","3.1"] },
    { "id": 7, "tasks": ["4.1"] },
    { "id": 8, "tasks": ["4.2"] },
    { "id": 9, "tasks": ["5.1"] },
    { "id": 10, "tasks": ["5.2"] },
    { "id": 11, "tasks": ["5.3"] },
    { "id": 12, "tasks": ["6.1"] },
    { "id": 13, "tasks": ["6.2"] },
    { "id": 14, "tasks": ["6.3"] },
    { "id": 15, "tasks": ["7.1","7.2"] },
    { "id": 16, "tasks": ["7.3"] },
    { "id": 17, "tasks": ["7.4","7.5","7.6"] },
    { "id": 18, "tasks": ["7.7"] },
    { "id": 19, "tasks": ["7.8"] },
    { "id": 20, "tasks": ["8.1"] },
    { "id": 21, "tasks": ["8.2","8.3"] },
    { "id": 22, "tasks": ["9.1","9.2","9.3","9.4","9.5"] }
  ]
}
```
