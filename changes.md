# What changed

A walk through the new render loop, top to bottom:

```ts
const screenVs: Vec2[] = vs.map(v => screen(project(mul(M, vec4(...v)))))
```

Project all 8 cube vertices to pixel coordinates **once**. Faces will index into this array — no point re-projecting the same vertex when 3 faces share it.

```ts
faces.forEach(f => {
  const center = faceCenter(f.indices, vs);
  const toCamera = sub(eye, center);
  if (dot(f.normal, toCamera) < 0) return;
```

**Back-face culling.** For each face, ask "is this face pointing toward or away from the camera?" The vector `toCamera = eye − center` points from the face's center to the eye. Then:

- `dot(normal, toCamera) > 0` — normal and toCamera roughly aligned, face is **facing the camera**, draw it.
- `dot(normal, toCamera) < 0` — normal points opposite to toCamera, face is **facing away**, skip it.

Without this, the back faces of the cube would also be drawn — sometimes on top of the front faces, depending on draw order — and the cube would look glitched.

Notice this is the **same dot-product trick** as Lambertian shading, just used to ask a different "alignment" question: "facing the light?" vs "facing the camera?" The dot product is the universal "are these aligned?" probe.

```ts
  const pts = f.indices.map(i => screenVs[i]);
  polygon(pts, shade(f.normal));
})
```

Look up the 4 screen-space corners and fill the polygon with the shaded color. `shade` does the Lambertian math you already wrote.

## What got removed

- `dz`, `mode`, the bounce logic — gone. The cube sits at the origin; the camera orbits.
- The model rotation `R` and translation `T` — gone for the same reason. The cube doesn't move.
- The wireframe `fs.forEach` loop — replaced by `faces.forEach`.

## What you'll see when you run it

A solid 3D cube. The face most aligned with `lightDir = (0.3, 1, 0.5)` (i.e. the top-front-right face) is brightly orange. Faces angled away dim toward the ambient floor. As the camera circles the cube, faces rotate in and out of view (culling drops the ones behind), and the shading on each visible face stays **constant** — because the cube isn't rotating, only the camera is, and the lighting depends on the cube's orientation in world space, not on the viewer.

That last fact is worth pausing on: **camera motion alone doesn't change shading.** Shading is a property of the geometry and the light. The camera only changes which faces you can see, not how they're lit. If you wanted the shading to change as the cube rotates, you'd add a model rotation back in and apply it to the normals too.

## What this is, in graphics terms

You now have:
- **Vertex transform** (model × view × projection)
- **Perspective divide** + **viewport mapping**
- **Back-face culling**
- **Flat shading** (one color per face) with **Lambertian diffuse + ambient**
- **Polygon rasterization** (delegated to Canvas's `fill()`)

That's the entire forward-rendering pipeline minus the depth buffer (you don't need it for a convex shape) and minus per-pixel work (your fragment shader is "one color per face"). The next step toward what schooner does is **smooth shading** — interpolating the normal across the face so each pixel gets its own `dot(n, l)` — which is where barycentric coordinates enter the picture.

Want to run this first and confirm the cube looks right, then move toward smooth shading?
