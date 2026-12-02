# Coding Conventions

## Language & tooling
- TypeScript strict mode. No `any` unless wrapping an untyped third-party boundary.
- Vite + `tsc -b` for build. `oxlint` for linting.
- React 19 with function components only. No class components.

## File naming
- React components: `PascalCase.tsx`
- Pure logic / helpers: `camelCase.ts`
- CSS modules: `ComponentName.module.css`
- Keep each file to one primary export. Co-locate tightly-coupled helpers in the same file until they need reuse.

## Component conventions
- 3-D scene components live under `src/components/game/`.
- Each room scene component signature:
  ```ts
  ({ active, flashlight, onReady, onThrough? }: Props)
  ```
  Call `onReady()` after the first few frames are rendered (or immediately for lightweight scenes like Corridor).
- Use `useRelock(active)` at the top of any scene that relies on pointer lock.
- Set `camera.fov = GAME_FOV` in a one-time `useEffect` and call `camera.updateProjectionMatrix()`.

## State management
- Shared mutable game state → custom store with `subscribe`/`get` consumed by `useSyncExternalStore`.
- Ephemeral 3-D animation state → `useRef` inside the component, mutated in `useFrame`.
- UI-only state → `useState`.

## Performance
- Avoid allocating objects inside `useFrame`. Reuse `useRef` vectors/quaternions.
- Clamp `delta` to 0.05 s max in physics loops: `const dt = Math.min(delta, 0.05)`.
- Preload next-room assets during the current room (call `preloadRoomN()` in a `useEffect` triggered by the preceding phase).

## Audio
- Play sounds through the `sound` singleton only. Never create `AudioContext` directly.
- Group room-specific clip names in a `ROOM_SAMPLES` array and pass to `sound.preload()`.

## CSS
- CSS Modules for component styles.
- Design token palette (dark purples/blacks, gold `#d9b26a`, cream `#f2e4c8`).
- Overlay z-indices: canvas → z0, game HUDs → z6, fades → z8/z9, modals → z10+.

## Git hygiene
- Small, focused commits. One logical change per commit.
- Do not check in `dist/` or generated files.
