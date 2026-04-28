import { mat, vec4, type Vec2, type Vec4 } from "./math";

export function project([x, y, _, w]: Vec4): Vec2 {
  return [x / w, y / w];
}

export function rotationY(delta: number) {
  const c = Math.cos(delta)
  const s = Math.sin(delta)

  return mat(
    vec4(c, 0, -s, 0),
    vec4(0, 1, 0, 0),
    vec4(s, 0, c, 0),
    vec4(0, 0, 0, 1),
  )
}
export function rotationX(delta: number) {
  const c = Math.cos(delta)
  const s = Math.sin(delta)

  return mat(
    vec4(0, 1, 0, 0),
    vec4(c, 0, -s, 0),
    vec4(s, 0, c, 0),
    vec4(0, 0, 0, 1),
  )
}

export function translation(dx: number, dy: number, dz: number) {
  return mat(
    vec4(1, 0, 0, dx),
    vec4(0, 1, 0, dy),
    vec4(0, 0, 1, dz),
    vec4(0, 0, 0, 1),
  )
}

export function perspective() {
  return mat(
    vec4(1, 0, 0, 0),
    vec4(0, 1, 0, 0),
    vec4(0, 0, 1, 0),
    vec4(0, 0, -1, 0),
  )
}
