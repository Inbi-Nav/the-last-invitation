# Implementation Plan: Final Scene (Ballroom)

## Overview

Work is split into six phases. Phases 0 is complete (this session). Phases 1–4 deliver the
playable ballroom. Phase 5 calibrates bounds in-engine. Phase 6 is deferred polish.

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["0.1","0.2","0.3","0.4","0.5","0.6","0.7","0.8","0.9"] },
    { "id": 1, "tasks": ["1.1","1.2","1.3","1.4","1.5"] },
    { "id": 2, "tasks": ["2.1","2.2"] },
    { "id": 3, "tasks": ["3.1","3.2","3.3","3.4","3.5","3.6","3.7","3.8","3.9","3.10","3.11"] },
    { "id": 4, "tasks": ["4.1","4.2","4.3","4.4","4.5","4.6","4.7","4.8"] },
    { "id": 5, "tasks": ["5.1","5.2","5.3"] },
    { "id": 6, "tasks": ["6.1","6.2","6.3","6.4","6.5"] }
  ]
}
```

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

### Phase 1 — Corridor end-trigger

- [ ] 1.1 Add `onThrough?: () => void` to `Corridor` props interface
- [ ] 1.2 Add `THROUGH_Z = -40` constant and a `triggered` ref
- [ ] 1.3 Check `camera.position.z <= THROUGH_Z` in `useFrame`; call `onThrough` once
- [ ] 1.4 Reset `triggered` ref in a `useEffect` when `active` becomes false
- [ ] 1.5 Confirm `tsc -b` passes

### Phase 2 — Ballroom model helper

- [ ] 2.1 Create `src/components/shared/ballroomModel.ts`
- [ ] 2.2 Export `BALLROOM_MODEL`, `ballroomScene(scene)`, and `preloadBallroom()`

### Phase 3 — Ballroom scene component

- [ ] 3.1 Create `src/components/game/Ballroom.tsx` with props `{ active, flashlight, onReady, onExit }`
- [ ] 3.2 Set `camera.fov = GAME_FOV`, call `useRelock(active)`, call `onReady()` on mount
- [ ] 3.3 Load `ball-room.glb` via `useMemo` + `ballroomScene` prep
- [ ] 3.4 Add hemisphere light, `Flashlight`, and candle point lights
- [ ] 3.5 Add fog and background colour
- [ ] 3.6 Add `FpsControls` with placeholder `BOUNDS` and `SPAWN`
- [ ] 3.7 Place ghost figure mesh (non-interactive) from existing `ghost-figures.glb`
- [ ] 3.8 Implement proximity end-trigger (`CENTER`, `TRIGGER_RADIUS = 2`) in `useFrame`
- [ ] 3.9 Create `src/components/game/Ballroom.module.css` with `.overlay` and `.titleCard`
- [ ] 3.10 Render fade-to-black overlay and title card driven by `EndState` local state
- [ ] 3.11 Wire "Return to Lobby" button to `onExit` prop

### Phase 4 — GameScreen integration

- [ ] 4.1 Add `"ballroom"` to the `Phase` union type
- [ ] 4.2 Add `"ballroom"` to the `inside` boolean
- [ ] 4.3 Implement `enterBallroom` callback (timed fade → `setPhase("ballroom")`)
- [ ] 4.4 Pass `onThrough={enterBallroom}` to `<Corridor>`
- [ ] 4.5 Add `useEffect` to call `preloadBallroom()` when `phase === "corridor"`
- [ ] 4.6 Add `"ballroom"` case to `useAmbience` selector
- [ ] 4.7 Render `<Ballroom>` when `phase === "ballroom"`
- [ ] 4.8 Confirm `tsc -b` passes with zero errors

### Phase 5 — Bounds calibration (after first playtest)

- [ ] 5.1 Load game to ballroom phase in dev mode and walk the floor
- [ ] 5.2 Update `BOUNDS` and `SPAWN` in `Ballroom.tsx` with measured values
- [ ] 5.3 Adjust `CENTER` trigger position to match model geometry

### Phase 6 — Polish (deferred)

- [ ] 6.1 Author or source a ballroom ambient audio track and register it in `SoundEngine`
- [ ] 6.2 Add particle effects (dust motes, candle flicker)
- [ ] 6.3 Animate ghost figures (slow waltz drift)
- [ ] 6.4 Add final narrative voiceover or on-screen text before the title card
- [ ] 6.5 Add `?room=ballroom` dev shortcut in `GameScreen`

## Notes

- `BOUNDS`, `SPAWN`, and `CENTER` are placeholder values until Phase 5 calibration.
- `SoundEngine.setAmbience("ballroom")` is a no-op until a track is authored; this is intentional.
- The `GhostFigures` component requires a `storm` ref — pass the existing `storm` ref from
  `GameScreen` down through `Ballroom` props, or lift it into a shared context if that becomes
  unwieldy.
