# Requirements Document

## Introduction

After escaping the Maze of Madness the player walks through a gothic corridor and arrives at the
Ballroom — the game's climax and ending. This document covers everything from the corridor's
current state through the full Ballroom sequence.

---

## Requirements

### 1. Corridor (current state — playable)

#### 1.1 Playable corridor preserved
The corridor is a fully navigable FPS scene. The player walks the length of the hallway, the
flashlight works, and no "To be continued" or any other placeholder overlay is shown.

**Acceptance criteria:**
- Phase `"corridor"` renders `<Corridor>` with FPS controls and flashlight active.
- No overlay or modal is rendered on top of the corridor scene while `phase === "corridor"`.

#### 1.2 Corridor end trigger
When the player reaches the far end of the corridor a transition to the Ballroom begins.

**Acceptance criteria:**
- Crossing a threshold at the corridor's far end (around z ≤ −42) triggers `onThrough`.
- `GameScreen` calls `enterBallroom()` on `onThrough`, mirroring the existing `enterCorridor` pattern.

---

### 2. Ballroom scene

#### 2.1 Scene component
A `Ballroom` component (`src/components/game/Ballroom.tsx`) renders the final scene.

**Acceptance criteria:**
- Accepts `{ active, flashlight, onReady }` — same contract as other room components.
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

#### 2.4 Ghost figures
Atmospheric ghost figures populate the ballroom, consistent with the mansion's haunted tone.

**Acceptance criteria:**
- At least one ghost figure mesh (from existing `ghost-figures.glb` or `ghost-figures-1.glb`) is
  placed in the scene.
- Ghosts are non-interactive and purely atmospheric.

#### 2.5 Ending sequence
Reaching a designated spot (centre of the dance floor) triggers the game's closing sequence.

**Acceptance criteria:**
- Walking to within 2 m of the centre trigger point raises a full-screen fade-to-black.
- After the fade an ending title card is displayed.
- The title card includes a "Return to Lobby" button that calls `onExit` on `GameScreen`.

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
- `Corridor` receives an `onThrough` prop.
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
- `tsc -b` reports zero errors after ballroom work is complete.
- Corridor, Room 1, Room 2, and Room 3 behave identically to their pre-ballroom state.
