# Requirements Document

## Introduction

After escaping the Maze of Madness the player walks through a gothic corridor, discovers a closed
wooden door at the far end, and enters the Ballroom — the game's climax and ending. This document
covers everything from the corridor's current state through the full Ballroom welcome sequence.

---

## Requirements

### 1. Corridor (updated state)

#### 1.1 Playable corridor preserved
The corridor is a fully navigable FPS scene. The player walks the length of the hallway, the
flashlight works, and no "To be continued" or any other placeholder overlay is shown.

**Acceptance criteria:**
- Phase `"corridor"` renders `<Corridor>` with FPS controls and flashlight active.
- No overlay or modal is rendered on top of the corridor scene while `phase === "corridor"`.

#### 1.2 Corridor atmosphere — debris and rubble
The corridor looks abandoned and dirty. Visual debris is scattered along the walls: broken planks,
rubble boxes, and scattered props. None of the debris blocks the player's movement path.

**Acceptance criteria:**
- At least several debris pieces (box and/or cylinder primitives, or prop meshes from
  `decor-props.glb` / `maze-props.glb`) are placed along the corridor walls.
- No debris occupies the walkable centre of the corridor; the player can traverse without obstruction.
- Debris is purely visual — it has no collision effect on `FpsControls`.

#### 1.3 Interactive door at corridor end
A closed wooden door with warm golden light bleeding through its edges is placed at the far end of
the corridor. The player must approach and press **E** to enter the Ballroom; the door does not
open automatically.

**Acceptance criteria:**
- A door mesh (box-geometry frame and panel) is visible at z ≈ −41, 1 m from the back wall.
- A warm point light (`#ffb347`) behind the door suggests light bleeding through the cracks.
- When the player is within 2 m of the door a "Press E to enter" prompt is displayed.
- Pressing **E** while within range calls `onThrough`, which starts the Ballroom transition.
- If the player walks away (> 2 m) the prompt disappears and pressing **E** has no effect.

---

### 2. Ballroom scene

#### 2.1 Scene component
A `Ballroom` component (`src/components/game/Ballroom.tsx`) renders the final scene.

**Acceptance criteria:**
- Accepts `{ active, flashlight, onReady, onExit, storm }` props.
- Calls `onReady()` once the scene is ready to display.
- Uses `useRelock(active)` and sets `camera.fov = GAME_FOV`.

#### 2.2 Environment
The Ballroom environment is visually distinct from the corridor — large open space, dim candlelight,
grand architecture consistent with the mansion aesthetic.

**Acceptance criteria:**
- The scene uses `ball-room.glb` from `public/models/`.
- Ambient lighting uses dark purple/warm-gold tones matching the game palette.
- Fog is present to mask draw-distance limits.

#### 2.3 FPS navigation
The player can walk freely within the Ballroom bounds.

**Acceptance criteria:**
- `FpsControls` is active when `active` is true.
- Movement is bounded to the ballroom floor area.
- The flashlight responds to the `flashlight` prop.

#### 2.4 Returning characters — welcome assembly
Every character and enemy the player encountered during the game is gathered in the Ballroom in a
non-hostile welcome assembly, arranged in a semicircle facing the player's spawn point.

**Acceptance criteria:**
- The Clown character (`/characters/clown.fbx`) is present, loaded via `loadClown()`.
- The Ghost-clown character (`/characters/ghost-clown.fbx`) is present.
- Ghost figures are present, rendered via the existing `GhostFigures` component
  (`/models/ghost-figures-1.glb`).
- Oliver (`/characters/Oliver.glb`) is present.
- Sophie (`/characters/Sophie.glb`) is present.
- All five character types are non-hostile. No damage, no chase behaviour, no combat.

#### 2.5 Welcome cinematic sequence
After the player enters the Ballroom a short cinematic welcome sequence plays automatically.

**Acceptance criteria:**
- A "Welcome" overlay message is displayed for approximately 3 seconds.
- After the welcome overlay the screen fades to black.
- After the fade the final title card "THE LAST INVITATION" is shown.
- A "Return to Lobby" button is visible on the title card.
- Pressing "Return to Lobby" calls `onExit`, returning the player to the lobby.

#### 2.6 Ambience audio
The Ballroom has its own audio ambience distinct from the corridor.

**Acceptance criteria:**
- `useAmbience("ballroom")` is called while the ballroom phase is active.
- `SoundEngine` recognises `"ballroom"` without throwing (a no-op fallback is acceptable until
  music is authored).

---

### 3. GameScreen integration

#### 3.1 Phase added
`"ballroom"` is added to the `Phase` union in `GameScreen.tsx`.

**Acceptance criteria:**
- `type Phase` includes `"ballroom"`.
- `inside` boolean covers `"ballroom"` so HUD elements remain consistent.

#### 3.2 Transition from corridor
`GameScreen` wires the corridor's `onThrough` to `enterBallroom()`.

**Acceptance criteria:**
- `Corridor` receives an `onThrough` prop wired to `enterBallroom`.
- `enterBallroom` follows the same timed-fade pattern as `enterCorridor`.

#### 3.3 Asset preload
Ballroom assets are preloaded while the corridor is active.

**Acceptance criteria:**
- A `preloadBallroom()` function is called in a `useEffect` that fires when `phase === "corridor"`.

---

### 4. No regressions

#### 4.1 Existing rooms unaffected
All prior rooms (1, 2, 3) and the corridor continue to function without change.

**Acceptance criteria:**
- `tsc -b` reports zero errors after all ballroom work is complete.
- Corridor, Room 1, Room 2, and Room 3 behave identically to their pre-ballroom state.
