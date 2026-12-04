# The Last Invitation

**A 3D escape room adventure that runs in the browser.**

An invitation brings you to a gothic mansion on a stormy night. Explore it in first person, survive its haunted rooms and find your way to the ballroom.

## Project Structure

```text
public/             Models, props, characters, audio and images
src/
  audio/            Sound engine and music
  components/       Screens, 3D scenes and HUDs
  data/             Characters and items
  game/             Game rules and state
  state/            React context# The Last Invitation

**A 3D cartoon horror escape room adventure that runs in the browser.**

An invitation brings you to a gothic mansion on a stormy night. Explore it in first person, survive its haunted rooms and find your way to the ballroom.

## Project Structure

```text
public/             Models, props, characters, audio and images
src/
  audio/            Sound engine and music
  components/       Screens, 3D scenes and HUDs
  data/             Characters and items
  game/             Game rules and state
  state/            React context
  utils/            3D and texture helpers
```

## Assets

The project is served under the `/the-last-invitation/` base path (see `vite.config.ts`). When you load a file from `public/`, build its URL with `import.meta.env.BASE_URL`:

```ts
const MODEL = `${import.meta.env.BASE_URL}models/mansion.glb`;
```

A path that starts with `/`, such as `/models/mansion.glb`, returns a 404 error.

## Tech Stack

- [React](https://react.dev/) and [TypeScript](https://www.typescriptlang.org/)
- [Vite](https://vite.dev/)
- [Three.js](https://threejs.org/), [React Three Fiber](https://r3f.docs.pmnd.rs/) and [Drei](https://drei.docs.pmnd.rs/)
- CSS Modules
- [Oxlint](https://oxc.rs/) for linting
- [Kiro](https://kiro.dev/), the AI development tool used to help build the project

## Getting Started

You need [Node.js](https://nodejs.org/) 22 (the version used for deployment) and npm.

```bash
git clone https://github.com/Inbi-Nav/the-last-invitation.git
cd the-last-invitation
npm ci
npm run dev
```

Then open http://localhost:5173/the-last-invitation/

The 3D models are large, so the first load can take a while.

### Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` | Type-check and build for production into `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm run lint` | Lint the project |

### Development shortcuts

These URL parameters work only in development mode:

| Parameter | Opens |
| --- | --- |
| `?screen=lobby` | Lobby |
| `?screen=player` | Player selection |
| `?screen=inventory` | Inventory |
| `?screen=game` | The game |
| `?screen=game&room=2` | The Midnight Drive |
| `?screen=game&room=3` | The Maze of Madness |

## Features

- First-person exploration with a flashlight
- Two playable characters: Oliver and Sophie
- Backpack with health potions, keys and notes
- Combat, driving and puzzle sections
- Storm, rain, ghosts and horror audio
- Lobby, player selection and inventory screens

### The Journey

1. **Arrival:** an opening cinematic leads you to the mansion and into its main hall.
2. **The Clown's Lair:** pop balloons, fight the clown, claim the treasure chest and solve its riddle.
3. **The Midnight Drive:** drive a haunted arena and survive three waves of hazards.
4. **The Maze of Madness:** find your way through the maze, face the Ghost Clown and solve three locks.
5. **The Corridor and the Ballroom:** walk through the last gothic door to the finale.

## Controls

The game is designed for keyboard and mouse. You can reopen the controls from the in-game settings menu.

### Exploring

| Key | Action |
| --- | --- |
| `W` `A` `S` `D` or arrow keys | Walk |
| Mouse | Look around |
| `Shift` | Run |
| `E` | Open, take, speak, break |
| `F` | Flashlight |
| `B` | Open the backpack |
| `Esc` | Free the cursor |

### Combat

| Key | Action |
| --- | --- |
| Left click | Pop balloons, or throw a soul orb in the maze |
| Right click or `Q` | Punch when the clown is close |
| `H` | Drink a saved health potion |

### Driving

| Key | Action |
| --- | --- |
| `W` `A` `S` `D` | Steer, accelerate and brake |
| `Space` | Brake hard |
| `C` | Change the camera |

## Deployment

**Live game:** https://inbi-nav.github.io/the-last-invitation/

Every push to `main` builds the project and publishes it to GitHub Pages through the workflow in `.github/workflows/deploy.yml`.

## Saved Data

The game uses only the browser's `localStorage`. It has no database or cloud service. Run progress is reset when you start a new game or return to the lobby.

  utils/            3D and texture helpers
```

## Assets

The project is served under the `/the-last-invitation/` base path (see `vite.config.ts`). When you load a file from `public/`, build its URL with `import.meta.env.BASE_URL`:

```ts
const MODEL = `${import.meta.env.BASE_URL}models/mansion.glb`;
```

A path that starts with `/`, such as `/models/mansion.glb`, returns a 404 error.

## Tech Stack

- [React](https://react.dev/) and [TypeScript](https://www.typescriptlang.org/)
- [Vite](https://vite.dev/)
- [Three.js](https://threejs.org/), [React Three Fiber](https://r3f.docs.pmnd.rs/) and [Drei](https://drei.docs.pmnd.rs/)
- CSS Modules
- [Oxlint](https://oxc.rs/) for linting
- [Kiro](https://kiro.dev/), the AI development tool used to help build the project

## Getting Started

You need [Node.js](https://nodejs.org/) 22 (the version used for deployment) and npm.

```bash
git clone https://github.com/Inbi-Nav/the-last-invitation.git
cd the-last-invitation
npm ci
npm run dev
```

Then open http://localhost:5173/the-last-invitation/

The 3D models are large, so the first load can take a while.

### Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` | Type-check and build for production into `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm run lint` | Lint the project |

### Development shortcuts

These URL parameters work only in development mode:

| Parameter | Opens |
| --- | --- |
| `?screen=lobby` | Lobby |
| `?screen=player` | Player selection |
| `?screen=inventory` | Inventory |
| `?screen=game` | The game |
| `?screen=game&room=2` | The Midnight Drive |
| `?screen=game&room=3` | The Maze of Madness |

## Features

- First-person exploration with a flashlight
- Two playable characters: Oliver and Sophie
- Backpack with health potions, keys and notes
- Combat, driving and puzzle sections
- Storm, rain, ghosts and horror audio
- Lobby, player selection and inventory screens

### The Journey

1. **Arrival:** an opening cinematic leads you to the mansion and into its main hall.
2. **The Clown's Lair:** pop balloons, fight the clown, claim the treasure chest and solve its riddle.
3. **The Midnight Drive:** drive a haunted arena and survive three waves of hazards.
4. **The Maze of Madness:** find your way through the maze, face the Ghost Clown and solve three locks.
5. **The Corridor and the Ballroom:** walk through the last gothic door to the finale.

## Controls

The game is designed for keyboard and mouse. You can reopen the controls from the in-game settings menu.

### Exploring

| Key | Action |
| --- | --- |
| `W` `A` `S` `D` or arrow keys | Walk |
| Mouse | Look around |
| `Shift` | Run |
| `E` | Open, take, speak, break |
| `F` | Flashlight |
| `B` | Open the backpack |
| `Esc` | Free the cursor |

### Combat

| Key | Action |
| --- | --- |
| Left click | Pop balloons, or throw a soul orb in the maze |
| Right click or `Q` | Punch when the clown is close |
| `H` | Drink a saved health potion |

### Driving

| Key | Action |
| --- | --- |
| `W` `A` `S` `D` | Steer, accelerate and brake |
| `Space` | Brake hard |
| `C` | Change the camera |

## Deployment

**Live game:** https://inbi-nav.github.io/the-last-invitation/

Every push to `main` builds the project and publishes it to GitHub Pages through the workflow in `.github/workflows/deploy.yml`.

## Saved Data

The game uses only the browser's `localStorage`. It has no database or cloud service. Run progress is reset when you start a new game or return to the lobby.
