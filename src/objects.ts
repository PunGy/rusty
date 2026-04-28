import { type Color } from "./color";
import { vec3, type Vec3, type Vec4 } from "./math";

export interface Camera {
  eye: Vec3;
  target: Vec3;
  upHint: Vec3;
}

export interface Face {
  indices: Vec4,
  normal: Vec3,
}
export interface Light {
  spot: Vec3,
  ambient: number,
}

const cube_faces: Face[] = [
   { indices: [0, 1, 2, 3], normal: [ 0,  0,  1] },  // +z front (your old vs[0..3] are the +z corners)
   { indices: [7, 6, 5, 4], normal: [ 0,  0, -1] },  // -z back  (reversed winding so it faces outward)
   { indices: [0, 3, 7, 4], normal: [ 1,  0,  0] },  // +x right
   { indices: [1, 5, 6, 2], normal: [-1,  0,  0] },  // -x left
   { indices: [0, 4, 5, 1], normal: [ 0,  1,  0] },  // +y top
   { indices: [3, 2, 6, 7], normal: [ 0, -1,  0] },  // -y bottom
]
export class Entity {
  constructor(
    public verticies: Array<Vec3>,
    public faces: Face[],
    public color: Color,
    public rotation: Vec3 = vec3(),
  ) {}

  static cube([x, y, z]: Vec3, [width, height, depth]: Vec3, color: Color): Entity {
    const verticies: Array<Vec3> = [];

    // Forward
    verticies.push([x + width, y + height, z + depth]) // *    → *
    verticies.push([x - width, y + height, z + depth]) // ↑
    verticies.push([x - width, y - height, z + depth]) // ↓
    verticies.push([x + width, y - height, z + depth]) // *    → *

    // Backward
    verticies.push([x + width, y + height, z - depth]) // *    → *
    verticies.push([x - width, y + height, z - depth]) // ↑
    verticies.push([x - width, y - height, z - depth]) // ↓
    verticies.push([x + width, y - height, z - depth]) // *    → *

    return new Entity(verticies, structuredClone(cube_faces), color)
  }
}

export const camera: Camera = {
  eye: [0, 0.5, 1],
  target: [0, 0, 0],
  upHint: [0, 1, 0],
}

export const entities: Array<Entity> = []

export const scene = {
  camera,
  entities,
  light: { spot: [0, 0, 0], ambient: 0 } as Light,
}
