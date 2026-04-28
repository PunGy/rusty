import './style.css'
import { compose, dot, faceCenter, lookAt, mul, normalize, rand, shade, sub, vec4, type Vec2 } from './math';
import { background, clear, polygon, screen } from './device';
import { perspective, project } from './transformations';
import { camera, entities, Entity, scene } from './objects';
import { initControlPanel } from './control';

let pt = 0;
let dt = 0;
let angle = 0;

scene.light.spot = normalize([0.5, 0.5, 0.2])
scene.light.ambient = 0.15

scene.entities.push(Entity.cube([0, 0, 0], [1, 0.1, 1], [100, 100, 100]))

for (let i = 0; i < 9; i++) {
  const row = i < 3 
    ? -1
    : i < 6
      ? 0
      : 1

  const gap = 0.4;
  scene.entities.push(Entity.cube(
    [((i % 3) - 1) * 0.4, 0.1, row * gap],
    [0.1, 0.1, 0.1],
    [rand(0, 255), rand(0, 255), rand(0, 255)],
  ))
}

initControlPanel();

requestAnimationFrame(function tick(t) {
  dt = (t - pt) / 1000;
  pt = t;

  clear();
  background();

  angle += 0.5 * Math.PI * dt;

  const { eye, target, upHint } = camera;
  const V = lookAt(eye, target, upHint)
  const P = perspective();
  const M = compose(P, V)

  entities.forEach(entity => {
    const screenVs: Vec2[] = entity.verticies.map(v => screen(project(mul(M, vec4(...v)))))

    entity.faces.forEach(f => {
      const center = faceCenter(f.indices, entity.verticies);
      const toCamera = sub(eye, center);
      if (dot(f.normal, toCamera) < 0) return;

      const pts = f.indices.map(i => screenVs[i]);
      polygon(pts, shade(f.normal, entity.color, scene.light));
    })

  })

  requestAnimationFrame(tick);
})

