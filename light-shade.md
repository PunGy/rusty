# Lighting and shading: from wireframe to lit faces

The plan: keep your matrix pipeline as-is, but stop drawing edges and start drawing **filled faces**, each with a color computed from its **normal** and a **light direction**. By the end, your cube will look 3D not because of motion but because of shading.

## What a normal is

A **normal** is a unit-length direction perpendicular to a surface — the surface's "which way am I facing?" arrow.

```
                  n  ← normal (unit length, perpendicular to face)
                  ▲
                  │
        ──────────┼──────────  ← surface
                  │
                  │
```

For a flat face, every point on the face has the same normal. (For a curved surface, the normal varies — but you don't have curves yet.) For your cube, each of the six faces has one normal, axis-aligned:

```
   +x face: normal = ( 1,  0,  0)
   -x face: normal = (-1,  0,  0)
   +y face: normal = ( 0,  1,  0)   ← top
   -y face: normal = ( 0, -1,  0)   ← bottom
   +z face: normal = ( 0,  0,  1)   ← front (toward viewer)
   -z face: normal = ( 0,  0, -1)   ← back
```

Normals are **directions**, not points — that's the `w = 0` you saw in the homogeneous-coordinates conversation. They get rotated, but never translated. (A normal at the origin and a normal at the cube's corner point the same way — both are `+y` on the top face.)

## The lighting model: Lambertian (diffuse) shading

The simplest realistic shading: **a surface's brightness depends on how directly it faces the light.**

```
   light                             light
     │                                  ╲
     ▼                                   ╲
   ─────  surface fully facing       ─────  surface at an angle
   bright (dot = 1)                  dim (dot < 1)


   light
     ╲
      ╲                              light
   ─────  edge-on (dot = 0)        ╲╱─────  facing away (dot < 0)
   dark (no light reaches it)       ───── dark (clamped to 0)
```

The number that captures "how directly facing" is — once again — the **dot product**:

```
   intensity = max(0, dot(n, l))

   where:
     n = surface normal (unit vector)
     l = direction TO the light (unit vector)
```

`dot(n, l)` ranges from `-1` (pointing away) to `+1` (pointing right at the light). We clamp negatives to zero (a surface can't reflect "negative" light), and we use that as a brightness multiplier on the face's color.

This is **Lambert's cosine law** — the geometric content is "the apparent area a surface presents to the light shrinks with the cosine of the angle between them." Dot product of unit vectors *is* that cosine. Two ways of saying the same fact.

## A small but important subtlety

When you rotate the cube, the **normals rotate too** — a face that was facing `+y` and gets rotated 90° around `x` is now facing `+z`. So you must transform the normal by the same rotation as the vertex.

But normals are directions, so:
- Rotation: yes, applies (`w = 0` works fine).
- Translation: no, doesn't apply (and `w = 0` automatically zeroes the translation column — the math handles it for free).
- Projection: no, never project a normal. Normals stay in 3D world space and are used for shading there.

For your scene, normals only need the **rotation** part of the model transform. You can either apply your `R` matrix to the normal directly (treating it as `(n.x, n.y, n.z, 0)`), or just call `rotateY` on the `Vec3` normal. Either works.

## The drawing change: from `line` to `fill`

Right now `fs` is an array of edge loops you draw with `line()`. To draw filled faces, you need:

1. **Real face data** (4 vertices per face, listed in winding order).
2. A `polygon(points, color)` function using Canvas's `fill()`.
3. **Back-face culling** so faces pointing away from the camera aren't drawn (they'd cover the front faces in arbitrary order — the painter's-algorithm problem).

Back-face culling is also a dot product: a face is back-facing if its world-space normal points *away* from the camera, i.e. `dot(n, viewDir) > 0` where `viewDir` is "from camera toward the face." For a static camera at the origin looking down `-z`, "viewDir" simplifies to the face's position.

(This works for **convex** shapes like a cube. For non-convex meshes you'd also need a depth buffer, but the cube doesn't self-occlude after culling.)

## Concrete code

I'll show the pieces you need to add. The matrix pipeline stays exactly as you have it.

### 1. Replace `fs` (edges) with faces (vertex indices + a normal)

```ts
type Face = { indices: Vec3Indices; normal: Vec3 };
type Vec3Indices = number[];  // 4 for a quad

const faces: Face[] = [
  { indices: [0, 1, 2, 3], normal: [ 0,  0,  1] },  // +z front (your old vs[0..3] are the +z corners)
  { indices: [7, 6, 5, 4], normal: [ 0,  0, -1] },  // -z back  (reversed winding so it faces outward)
  { indices: [0, 3, 7, 4], normal: [ 1,  0,  0] },  // +x right
  { indices: [1, 5, 6, 2], normal: [-1,  0,  0] },  // -x left
  { indices: [0, 4, 5, 1], normal: [ 0,  1,  0] },  // +y top
  { indices: [3, 2, 6, 7], normal: [ 0, -1,  0] },  // -y bottom
];
```

Each face lists its 4 corners **in counter-clockwise order when viewed from outside** — same convention schooner uses. This matters for back-face culling.

(Your cube's `vs` indices: 0–3 are the front face corners, 4–7 are the back. I've reused those.)

### 2. A polygon drawer

```ts
function polygon(pts: Vec2[], fillColor: string) {
  ctx.fillStyle = fillColor;
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath();
  ctx.fill();
}
```

### 3. The light and a shader function

```ts
const lightDir: Vec3 = normalize([0.3, 1, 0.5]);   // direction TO the light
const baseColor: Vec3 = [1.0, 0.6, 0.2];           // your orange, as RGB in [0,1]
const ambient = 0.15;                              // never let shadows be pure black

function shade(normalWorld: Vec3): string {
  const ndotl = Math.max(0, dot(normalWorld, lightDir));
  const intensity = ambient + (1 - ambient) * ndotl;
  const r = Math.round(255 * baseColor[0] * intensity);
  const g = Math.round(255 * baseColor[1] * intensity);
  const b = Math.round(255 * baseColor[2] * intensity);
  return `rgb(${r}, ${g}, ${b})`;
}
```

Three things happen here:

- `dot(n, l)` — Lambert's cosine.
- `max(0, ...)` — surfaces facing away aren't lit (no negative light).
- `ambient + (1 - ambient) * ndotl` — keep a baseline so the dark side doesn't go pure black. This is the same trick `forward.wgsl` does with `ambient + diffuse`.

### 4. The render loop

```ts
const R = rotationY(angle);
const T = translation(0, 0, dz);
const V = lookAt(eye, target, upHint);
const P = perspective();
const M = compose(P, compose(V, compose(T, R)));

// Project all 8 vertices to screen-space, once.
const screenVerts: Vec2[] = vs.map(v => screen(project(mul(M, vec4(...v)))));

// For each face: rotate its normal into world space, cull if back-facing, then draw.
for (const f of faces) {
  const n = rotateVec3(f.normal, R);  // normals see only rotation

  // Back-face culling for a static camera at origin looking down -z.
  // A face is back-facing if its outward normal has a +z component
  // *after* the model+view transform. With your fixed camera, the
  // model+view rotation is just R (no separate camera yet), and
  // "outward toward camera" means n_view.z > 0.
  // Simplest correct version: compute the face's world-space center,
  // and dot(n, center - eye) tells you orientation.
  const center = faceCenter(f.indices, vs);          // average of the 4 corners
  const centerWorld = applyTRS(center, R, T);        // rotate then translate
  const toCamera = sub(eye, centerWorld);
  if (dot(n, toCamera) < 0) continue;                // facing away → skip

  const color = shade(n);
  const pts = f.indices.map(i => screenVerts[i]);
  polygon(pts, color);
}
```

(`rotateVec3`, `faceCenter`, `applyTRS`, `sub` are small helpers you write or inline.)

## What you'll see

A solid cube in 3D. The face most directly facing your light is bright orange; faces at glancing angles are dimmer; faces angled away show only the ambient term. As the cube spins, each face's brightness changes smoothly because `dot(n, l)` changes smoothly with rotation.

This is the **first moment your cube looks lit, not just drawn.** It's the same lighting your schooner shader does — minus the specular term (the shiny highlight), which we can add next as a one-line extension once flat shading is working.

## What this connects to

Look back at `forward.wgsl:75`:

```wgsl
let n_dot_l = max(dot(n, l), 0.0);
...
let diffuse = base * n_dot_l * light.color.rgb;
```

That's the exact code you're about to write, but in WGSL on the GPU running per *fragment* instead of per face. Once your playground does it per-face, the next leap (per-fragment, smooth shading across a face via interpolated normals) is a small structural change rather than a new concept.

Want to wire this up? If anything in the back-face culling or normal-rotation step is fuzzy, tell me which and I'll dig in before you write code.
