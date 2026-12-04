export interface RoomDef {
  id: string;
  name: string;
  model: string;
  hint: string;
}

export const ROOMS: RoomDef[] = [
  {
    id: "study",
    name: "The Study",
    model: `${import.meta.env.BASE_URL}models/haunted-arcade.glb`,
    hint: "Explore the room. Move with WASD or the arrow keys.",
  },
];