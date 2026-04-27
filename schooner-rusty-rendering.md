# The schooner renderer, mapped to your playground

You've actually built a software version of almost the entire forward pipeline. Let me lay them side by side, then point at what's genuinely new in schooner.

## Direct correspondences

```
   PLAYGROUND                              SCHOONER
   ──────────────────────────────────────────────────────────────────
   Vec3, Vec4, Mat4                        glam::Vec3, glam::Mat4
   (your hand-rolled types)                (battle-tested math crate)

   vs: Array<Vec3>                         Vertex { position, normal, uv }
   (positions only)                        + indices: Vec<u32>
                                           (richer per-vertex data)

   fs: edge index lists                    indices: triangles (3 per face)
   (wireframe topology)                    (PrimitiveTopology::TriangleList)

   rotationY · translation                 Transform → model matrix
   (per-frame ad-hoc)                      (per-entity, ECS-driven)

   lookAt(eye, target, up)                 cam_transform.matrix().inverse()
   (your camera function)                  (camera = inverse of placement)

   perspective() (your minimal one)        camera.projection.matrix(aspect)
   (no FOV/aspect/near/far)                (real Camera::Projection)

   compose(P, compose(V, M))               view_proj = proj * view  (CPU)
   (one matrix per frame)                  · model                  (GPU, per draw)

   forEach vertex: mul(M, v)               @vertex fn vs_main(...)
   (the loop you wrote)                    (GPU runs it in parallel)

   project (your /w divide)                automatic perspective divide
                                           (between VS and FS, hardware)

   screen() (NDC → pixels)                 viewport (set by render pass, hardware)

   line() (Canvas rasterizes lines)        the GPU rasterizer
                                           (triangles → fragments)

   POINT_COLOR = orange                    @fragment fn fs_main(...)
   (one fixed color)                       (Blinn-Phong shading)

   clear() + background()                  LoadOp::Clear(CLEAR_COLOR)

   requestAnimationFrame loop              render_frame system (ECS)
```

The single sharpest insight to internalize: **your `fs.forEach(...mul(M, vec4(...a)))` block is a vertex shader running on the CPU.** The WGSL `vs_main` is the same function, run on the GPU once per vertex in parallel. You wrote a software renderer; schooner moves the same operations to hardware.

## What's genuinely new

Six concepts the playground doesn't touch yet, in order of "how much understanding it unlocks":

### 1. The vertex shader / fragment shader split

The pipeline isn't a flat function "vertex → pixel." It's two functions with hardware between them:

```
                vertex shader (per vertex)
   vertices ──────────▶ {clip_position, world_position, world_normal, ...}
                                     │
                                     ▼
                          ┌─────────────────────┐
                          │  primitive assembly │   3 vertices → triangle
                          │  perspective divide │   ÷ w (your `project`)
                          │  rasterization      │   triangle → fragments
                          │  attribute interp.  │   barycentrics (!)
                          └─────────────────────┘
                                     │
                                     ▼
                fragment shader (per pixel covered)
   {interpolated attrs} ──────────▶ color
```

Look at `forward.wgsl:42-46` — `VertexOutput` declares what the vertex shader passes to the fragment shader. Each value is **interpolated across the triangle** by the rasterizer (using barycentric coordinates) before reaching `fs_main`. So `world_normal` in the fragment shader is a smoothly blended normal, not the original vertex's normal.

This is the most important structural fact in graphics programming. Your playground collapses both stages into one loop because it only draws lines.

### 2. Normals and Blinn–Phong shading

The fragment shader (`forward.wgsl:67-91`) is where "geometry becomes appearance":

```wgsl
let l = normalize(-light.direction.xyz);   // toward the light
let n = normalize(in.world_normal);        // surface direction
let v = normalize(camera.position.xyz - in.world_position);  // toward eye
let h = normalize(l + v);                  // halfway vector

let n_dot_l = max(dot(n, l), 0.0);   // how facing the light
let n_dot_h = max(dot(n, h), 0.0);   // how aligned for specular
```

Three terms compose the color:
- **ambient** — flat baseline (stand-in for indirect light)
- **diffuse** — `dot(n, l)` — surfaces facing the light are brighter
- **specular** — `pow(dot(n, h), shininess)` — the bright highlight from a smooth surface

Each `dot` is a measure of alignment. Lighting *is* dot products. The whole thing fits in 20 lines because the math is genuinely that compact.

### 3. The depth buffer (z-buffer)

`pipeline.rs:114-120` and `forward.rs:134-141`. Every pixel the rasterizer produces carries a depth value (the `z` you've been *discarding* in `dropZ`). The GPU keeps a per-pixel depth texture, and `depth_compare: Less` rejects fragments behind what's already drawn.

This is what makes solid 3D possible. Your wireframe didn't need it because lines don't occlude. Triangles do.

### 4. Back-face culling

`pipeline.rs:108-109` — `front_face: Ccw, cull_mode: Some(Face::Back)`. Triangles whose vertices wind clockwise on screen are dropped before rasterization. This halves the work for closed meshes (you never draw a cube's inside) and — together with the z-buffer — is one of two things making solid rendering tractable.

### 5. Bind groups: how data reaches the shader

The shader needs three things from the CPU each draw: camera, light, model matrix. wgpu organizes these into **bind groups**:

```
   @group(0) — camera   (view, proj, view_proj, position)   ← one per frame
   @group(1) — light    (direction, color, ambient)         ← one per frame
   @group(2) — model    (per-entity model matrix)           ← one per draw
```

The dynamic-offset trick on group 2 is a clever optimization: one big buffer holds N model matrices, and each draw call says "use slot i." Cheaper than rebinding a different buffer per draw.

This is the "where do uniforms live" story you don't have in the playground because there's no GPU/CPU split.

### 6. Vertex/index buffers and the GPU memory model

`mesh.rs:97-113`. Your `vs` array lives in JS memory and you read it per-frame. A `MeshGpu` *uploads* the same data to GPU memory once, and every subsequent frame just references it. This is what makes drawing 24 vertices essentially free.

## What I'd study next

Given that you can now read schooner with most pieces in place, three good directions:

```
  A. Lighting & shading                ← the fragment shader's whole world
     normals, Blinn–Phong, why dot products

  B. Rasterization & barycentrics      ← the hidden middle stage
     how a triangle becomes pixels with smooth attributes

  C. Move the playground to WebGL      ← run a real shader yourself
     write actual vs_main and fs_main, see your math on the GPU
```

**My recommendation: A first** — extend the playground to draw filled triangles (just one color per face initially) and add Lambertian shading. You already have the geometry and the matrices; you'd be adding `normal` to the vertex struct, computing `dot(n, l)`, and modulating the color. ~50 lines, and it makes the whole `fs_main` in `forward.wgsl` legible.

Then **B**, because once you've seen `dot(n, l)` give a single color per face, the natural next question is "how does it become smooth across the surface?" — and that's barycentric interpolation.

**C** is the right capstone. Once you've done A and B in software, porting to WebGL feels like *less* work, not more, because you stop writing the rasterization loop yourself. The shader you write *is* the math you've already understood.

Want to start with shading? The simplest concrete step is adding flat per-face shading to your playground cube — no rasterization yet, just compute one color per face from its normal and the light direction, then draw the face as a filled polygon with Canvas's `fill()`. That puts a normal, a light, and a dot product in your hands without committing to writing a triangle rasterizer yet.
