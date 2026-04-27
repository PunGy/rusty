import './style.css'

const worldCanvas = document.getElementById('world') as HTMLCanvasElement;

const ctx = worldCanvas.getContext('2d')!;


interface Vec2 {
  x: number;
  y: number;
}

interface Vec3 extends Vec2 {
  z: number;
}

const BG_COLOR = '#000';
const POINT_COLOR = '#FFA500';

const POINT_SIZE = 10;

const WIDTH = 800;
const HEIGHT = 600;

function background() {
  ctx.fillStyle = BG_COLOR;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
}
function clear() {
  ctx.clearRect(0, 0, WIDTH, HEIGHT);
}

function point({ x, y }: Vec2) {
  ctx.fillStyle = POINT_COLOR;
  ctx.fillRect(x, y, POINT_SIZE, POINT_SIZE);
}

function line(v1: Vec2, v2: Vec2) {
  ctx.strokeStyle = POINT_COLOR;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(v1.x, v1.y);
  ctx.lineTo(v2.x, v2.y);
  ctx.stroke();
}

function screen({x, y}: Vec2): Vec2 {
  return {
    x: (x + 1) * (WIDTH / 2) - (POINT_SIZE / 2),
    y: (-1 * y + 1) * (HEIGHT / 2) - (POINT_SIZE / 2),
  }
}

function project({ x, y, z }: Vec3): Vec2 {
  return {
    x: x / z,
    y: y / z,
  }
}


const vs: Array<Vec3> = [
  { x:  0.5, y:  0.5, z:  0.5 },
  { x: -0.5, y:  0.5, z:  0.5 },
  { x: -0.5, y: -0.5, z:  0.5 },
  { x:  0.5, y: -0.5, z:  0.5 },

  { x:  0.5, y:  0.5, z: -0.5 },
  { x: -0.5, y:  0.5, z: -0.5 },
  { x: -0.5, y: -0.5, z: -0.5 },
  { x:  0.5, y: -0.5, z: -0.5 },
]

const fs: Array<Array<number>> = [
  [0, 1, 2, 3],
  [4, 5, 6, 7],
  [0, 4],
  [1, 5],
  [2, 6],
  [3, 7],
]

function rotateXZ({ x, y, z }: Vec3, ang: number) {
  return {
    x: x * Math.cos(ang) - z * Math.sin(ang),
    z: x * Math.sin(ang) + z * Math.cos(ang),
    y,
  }
};

function translateZ({ x, y, z }: Vec3, dz: number): Vec3 {
  return {
    x: x,
    y: y,
    z: z + dz,
  }
}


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

  fs.forEach(f => {
    for (let i = 0; i < f.length; i++) {
      const a = vs[f[i]];
      const b = vs[f[(i + 1) % f.length]];
      line(screen(project(translateZ(rotateXZ(a, angle), dz))), screen(project(translateZ(rotateXZ(b, angle), dz))));
    }
  })

  requestAnimationFrame(tick);
})

