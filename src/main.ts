import './style.css'
import { compose, lookAt, mul, vec4, type Vec3 } from './math';
import { background, clear, line, screen } from './device';
import { perspective, project, rotationY, translation } from './transformations';

const vs: Array<Vec3> = [
  [ 0.5,  0.5,  0.5],
  [-0.5,  0.5,  0.5],
  [-0.5, -0.5,  0.5],
  [ 0.5, -0.5,  0.5],

  [ 0.5,  0.5, -0.5],
  [-0.5,  0.5, -0.5],
  [-0.5, -0.5, -0.5],
  [ 0.5, -0.5, -0.5],
]

const fs: Array<Array<number>> = [
  [0, 1, 2, 3],
  [4, 5, 6, 7],
  [0, 4],
  [1, 5],
  [2, 6],
  [3, 7],
]

let pt = 0;
let dt = 0;

let dz = 1;
let angle = 0;

let mode = 1;
requestAnimationFrame(function tick(t) {
  dt = (t - pt) / 1000;
  pt = t;

  clear();
  background();

  if (dz > 3) {
    mode = -1;
  } else if (dz < 1.2) {
    mode = 1;
  }

  dz += mode * dt;
  angle += 1 * Math.PI * dt;

  const eye: Vec3 = [2 * Math.sin(angle), 1 * Math.sin(angle), 2 * Math.cos(angle)]
  const target: Vec3 = [0, 0, 0]
  const upHint: Vec3 = [0, 1, 0]

  const V = lookAt(eye, target, upHint)
  const P = perspective();
  const M = compose(P, V)

  // const R = rotationY(angle);
  // const T = translation(0, 0, dz);
  // const P = perspective();
  //
  // const TR = compose(T, R);
  // const M = compose(P, TR);

  fs.forEach(f => {
    for (let i = 0; i < f.length; i++) {
      const a = vs[f[i]];
      const b = vs[f[(i + 1) % f.length]];

      line(screen(project(mul(M, vec4(...a)))), screen(project(mul(M, vec4(...b)))));
    }
  })

  requestAnimationFrame(tick);
})

