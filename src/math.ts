export type Vec2 = [number, number];
export type Vec3 = [number, number, number];
export type Vec4 = [number, number, number, number];

export type Mat4 = [Vec4, Vec4, Vec4, Vec4];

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
