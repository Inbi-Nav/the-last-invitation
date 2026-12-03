import { describe, expect, it } from "vitest";
import { BALLROOM, DOOR, ballroomFloor, canOpenDoor, createEnding, stepEnding } from "./rules";
describe("Final invitation rules", () => {
  it("spawns the player on the upper platform, 4.2 metres above the crowd", () => {
    expect(ballroomFloor(0, 15)).toBe(4.2);
    expect(ballroomFloor(0, -3)).toBe(0);
  });
  it("matches all 28 visible stair treads without an unsafe step", () => {
    let previous = 0;
    for (let i = 1; i <= 28; i++) {
      const z = -2 + ((i - 0.5) * 10) / 28;
      const height = ballroomFloor(0, z);
      expect(height).toBeCloseTo(i * 0.15, 7);
      expect(height - previous).toBeLessThan(0.55);
      previous = height;
    }
    expect(previous).toBe(BALLROOM.platformHeight);
  });
  it("requires approaching and facing the gothic door, and rejects repeat openings", () => {
    const near = { x: 0, y: 1.6, z: DOOR.z + 2 };
    expect(canOpenDoor(near, { x: 0, z: -1 }, true, false)).toBe(true);
    expect(canOpenDoor(near, { x: 0, z: 1 }, true, false)).toBe(false);
    expect(canOpenDoor({ ...near, z: 0 }, { x: 0, z: -1 }, true, false)).toBe(false);
    expect(canOpenDoor(near, { x: 0, z: -1 }, true, true)).toBe(false);
    expect(canOpenDoor(near, { x: 0, z: -1 }, false, false)).toBe(false);
  });
  it("does not celebrate from the entrance or halfway down the staircase", () => {
    const state = createEnding();
    stepEnding(state, { x: 0, y: 5.8, z: 15 }, 30, true);
    stepEnding(state, { x: 0, y: 3.7, z: 3 }, 30, true);
    expect(state.phase).toBe("waiting");
    expect(state.triggers).toBe(0);
  });
  it("celebrates exactly once after the player physically reaches the lower floor", () => {
    const state = createEnding();
    const bottom = { x: 0, y: 1.6, z: -2.1 };
    stepEnding(state, bottom, 0.05, true);
    expect(state.phase).toBe("celebrating");
    expect(state.descended).toBe(true);
    for (let i = 0; i < 100; i++) stepEnding(state, bottom, 0.05, true);
    expect(state.triggers).toBe(1);
  });
  it("allows 18 seconds of celebration then fades for 3.5 seconds before the final message", () => {
    const state = createEnding();
    const bottom = { x: 0, y: 1.6, z: -3 };
    stepEnding(state, bottom, 0, true);
    stepEnding(state, bottom, 17, true);
    expect(state.phase).toBe("celebrating");
    stepEnding(state, bottom, 1, true);
    expect(state.phase).toBe("fading");
    stepEnding(state, bottom, 3, true);
    expect(state.phase).toBe("fading");
    stepEnding(state, bottom, 0.5, true);
    expect(state.phase).toBe("title");
  });
  it("pauses the sequence while settings are open", () => {
    const state = createEnding();
    stepEnding(state, { x: 0, y: 1.6, z: -3 }, 30, false);
    expect(state.phase).toBe("waiting");
    expect(state.elapsed).toBe(0);
  });
});
