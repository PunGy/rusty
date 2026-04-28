import type { Color } from "./color";
import type { Light } from "./objects";

export type Vec2 = [number, number];
export type Vec3 = [number, number, number];
export type Vec4 = [number, number, number, number];

export type Mat4 = [Vec4, Vec4, Vec4, Vec4];

export const vec3 = (x = 0, y = 0, z = 0): Vec3 => [x, y, z];
export const vec4 = (x = 0, y = 0, z = 0, w = 1): Vec4 => [x, y, z, w];
export const mat = (r1: Vec4, r2: Vec4, r3: Vec4, r4: Vec4): Mat4 => [r1, r2, r3, r4]

export function mul(mat: Mat4, v: Vec4): Vec4 {
  return mat.map((row) => {
    return v.reduce((acc, val, j) => acc + (row[j] * val), 0)
  }) as Vec4
}

export function compose(a: Mat4, b: Mat4): Mat4 {
  return a.map((row, i) =>
    row.map((_, j) =>
      row.reduce((acc, _, k) => acc + a[i][k] * b[k][j], 0)
    ) as Vec4
  ) as Mat4;
}

export function sub(a: Vec3, b: Vec3): Vec3 {
  return [
    a[0] - b[0],
    a[1] - b[1],
    a[2] - b[2],
  ]
}

export function cross(a: Vec3, b: Vec3): Vec3 {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ]
}

export function dot(a: Vec3, b: Vec3): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

export function normalize([x, y, z]: Vec3): Vec3 {
  const len = Math.hypot(x, y, z);
  return [x / len, y / len, z / len];
}

export function lookAt(eye: Vec3, target: Vec3, up: Vec3): Mat4 {
  const f = normalize(sub(target, eye));
  const r = normalize(cross(f, up));
  const u = cross(r, f)

  return mat(
    vec4( r[0],  r[1],  r[2], -dot(r, eye)),
    vec4( u[0],  u[1],  u[2], -dot(u, eye)),
    vec4(-f[0], -f[1], -f[2],  dot(f, eye)),
    vec4(    0,     0,     0,            1),
  )
}



export function shade(normal: Vec3, color: Color, light: Light): string {
  const ndotl = Math.max(0, dot(normal, light.spot))

  const intensity = light.ambient + (1 - light.ambient) * ndotl;
  const r = Math.round(color[0] * intensity);
  const g = Math.round(color[1] * intensity);
  const b = Math.round(color[2] * intensity);

  return `rgb(${r}, ${g}, ${b})`
}

export function faceCenter(indices: Vec4, vs: Vec3[]): Vec3 {
  let cx = 0, cy = 0, cz = 0;
  for (const i of indices) {
    cx += vs[i][0];
    cy += vs[i][1];
    cz += vs[i][2];
  }
  const n = indices.length;
  return [cx / n, cy / n, cz / n];
}

export function rand(min: number, max: number): number {
  const mc = Math.ceil(min);
  const mf = Math.floor(max)

  return Math.floor(Math.random() * (mf - mc) + mc);
}
