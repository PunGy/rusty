import type { Vec2 } from "./math";

export const worldCanvas = document.getElementById('world') as HTMLCanvasElement;

export const ctx = worldCanvas.getContext('2d')!;

export const BG_COLOR = '#000';
export const POINT_COLOR = '#FFA500';

export const POINT_SIZE = 10;

export const WIDTH = 800;
export const HEIGHT = 600;

export function background() {
  ctx.fillStyle = BG_COLOR;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
}
export function clear() {
  ctx.clearRect(0, 0, WIDTH, HEIGHT);
}

export function point([x, y]: Vec2) {
  ctx.fillStyle = POINT_COLOR;
  ctx.fillRect(x, y, POINT_SIZE, POINT_SIZE);
}

export function line(v1: Vec2, v2: Vec2) {
  ctx.strokeStyle = POINT_COLOR;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(v1[0], v1[1]);
  ctx.lineTo(v2[0], v2[1]);
  ctx.stroke();
}


export function polygon(pts: Vec2[], color: string) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1])
  for (let i = 0; i < pts.length; i++)
    ctx.lineTo(pts[i][0], pts[i][1])
  ctx.closePath();
  ctx.fill();
}

export function screen([x, y]: Vec2): Vec2 {
  return [
    (x + 1) * (WIDTH / 2) - (POINT_SIZE / 2),
    (-1 * y + 1) * (HEIGHT / 2) - (POINT_SIZE / 2),
  ];
}

