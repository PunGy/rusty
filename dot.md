# Two questions, then the loop

## 1. What does `dot` actually give you?

The dot product takes two vectors and returns **one number**: a measure of how aligned they are.

```
   dot(a, b) = a.x·b.x + a.y·b.y + a.z·b.z
```

For **unit vectors** (length 1, which all your normals and `lightDir` are), the formula has a clean geometric meaning:

```
   dot(a, b) = cos(θ)        where θ is the angle between them
```

So:

```
   a, b parallel, same direction      θ = 0°    cos(0°)  = +1
   a, b perpendicular                 θ = 90°   cos(90°) =  0
   a, b parallel, opposite direction  θ = 180°  cos(180°)= −1
```

Pictorially:

```
       b              b              b
       ▲              ▲              │
       │              │              │
   a ──▶              │   a ──▶      ▼
                      └──── a ──▶    a ──▶

   dot = +1         dot = 0         dot = −1
   "facing same"    "perpendicular" "facing opposite"
```

So the dot product of `n` and `l` answers exactly the question Lambert's law cares about: **how directly is this surface facing the light?** A face pointing right at the light → `dot = 1`, full brightness. A face edge-on → `dot = 0`, no light. A face turned away → `dot < 0`, which we clamp to 0 because surfaces don't reflect negative light.

That's also why `dot` shows up everywhere in graphics — every "alignment" or "how facing" question reduces to it. Specular highlights (`dot(n, halfway)`), back-face culling (`dot(normal, toCamera)`), Fresnel, ambient occlusion — all dot products in disguise.

For non-unit vectors, the dot product also encodes lengths (`|a||b|cos θ`), but you almost always normalize first in graphics, so think of it as "cosine of the angle between two directions."

## 2. `ambient + (1 - ambient) * ndotl` — what's this?

It's a **linear remap** that takes `ndotl ∈ [0, 1]` and stretches it onto `[ambient, 1]`. Read it as a function:

```
   ndotl = 0    →   ambient + (1-ambient)·0    =  ambient
   ndotl = 1    →   ambient + (1-ambient)·1    =  1
   ndotl = 0.5  →   ambient + (1-ambient)·0.5  =  somewhere in between
```

Visually:

```
   intensity
        1 ──────────────────────────────●  ← face directly lit
                                       ╱
                                      ╱
                                     ╱
                                    ╱
                                   ╱
                                  ╱
                                 ╱
                                ╱
   ambient ────────────────────●           ← face in shadow
                              │
        0 ──────────────────────────────▶ ndotl
                              0          1
```

**Why not just use `ndotl` directly?** Because at `ndotl = 0` you'd get pure black — surfaces facing away from the sun would be invisible. In real life, dark sides of objects aren't pitch black; they pick up light bounced off other surfaces (indirect lighting, the sky, etc.).

`ambient` is the cheap stand-in for all that bounced light: a flat baseline that lifts the dark side of the object out of pure black. The rest of the brightness range, `(1 - ambient)`, is reserved for the diffuse term to fill in.

Same idea expressed equivalently:

```ts
const intensity = ambient + (1 - ambient) * ndotl;
// is the same as:
const intensity = lerp(ambient, 1, ndotl);
// "linearly interpolate from ambient to 1, by the amount ndotl"
```

This is exactly what the schooner shader does, just split into separate `ambient` and `diffuse` terms that get added — same math, different framing.

## Now the render loop

You also have a small RGB bug — `baseColor[0]` is used for all three channels, so everything ends up greyish-red. Easy fix.

I'll wire up the face-drawing loop with back-face culling. Note: since you've **removed the model transform** (the cube sits at the origin and the camera orbits), the normals you wrote in mesh-local space are already in world space, and the face centers are already in world space. The math is simpler than the version I sketched earlier.
