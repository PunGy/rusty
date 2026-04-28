import { camera, scene, type Entity } from './objects';
import { compose, mul, vec4, type Mat4, type Vec3 } from './math';
import type { Color } from './color';

interface EntityState {
  position: Vec3;
  size: Vec3;
  rotation: Vec3;
  originalSize: Vec3;
  originalLocal: Vec3[];
  originalNormals: Vec3[];
}

const states = new Map<Entity, EntityState>();

export function initControlPanel() {
  // Give each entity its own color so picker edits don't bleed across entities
  // that originally shared a color reference.
  for (const e of scene.entities) {
    e.color = [e.color[0], e.color[1], e.color[2]];
  }

  fill('panel-camera', cameraControls());
  fill('panel-light', lightControls());
  fill('panel-entities', entitiesControls());
}

function fill(id: string, content: HTMLElement) {
  const host = document.getElementById(id);
  if (!host) return;
  host.replaceChildren(content);
}

function cameraControls(): HTMLElement {
  const wrap = document.createElement('div');
  wrap.append(
    row('eye',     vec3Inputs(camera.eye,     0.05)),
    row('target',  vec3Inputs(camera.target,  0.05)),
    row('upHint',  vec3Inputs(camera.upHint,  0.05)),
  );
  return wrap;
}

function lightControls(): HTMLElement {
  const wrap = document.createElement('div');
  wrap.append(
    row('spot',    vec3Inputs(scene.light.spot, 0.05)),
    row('ambient', slider(scene.light.ambient, 0, 1, 0.01, v => scene.light.ambient = v)),
  );
  return wrap;
}

function entitiesControls(): HTMLElement {
  const wrap = document.createElement('div');
  if (scene.entities.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'panel-empty';
    empty.textContent = 'no entities';
    wrap.append(empty);
    return wrap;
  }
  scene.entities.forEach((e, i) => wrap.append(entityBlock(e, i)));
  return wrap;
}

function entityBlock(e: Entity, idx: number): HTMLElement {
  const s = stateFor(e);
  const block = document.createElement('div');
  block.className = 'entity-block';

  const header = document.createElement('div');
  header.className = 'entity-header';
  const title = document.createElement('span');
  title.className = 'entity-title';
  title.textContent = `entity ${idx + 1}`;
  header.append(title, colorPicker(e));
  block.append(header);

  const onTransformChange = () => rebuild(e, s);
  block.append(
    row('position',  vec3Inputs(s.position, 0.05, onTransformChange)),
    row('size',      vec3Inputs(s.size,     0.05, onTransformChange)),
    row('rotation°', vec3InputsDeg(s.rotation, 1, onTransformChange)),
  );

  return block;
}

function stateFor(e: Entity): EntityState {
  const existing = states.get(e);
  if (existing) return existing;
  const s = deriveInitialState(e);
  states.set(e, s);
  return s;
}

function deriveInitialState(e: Entity): EntityState {
  const mn: Vec3 = [Infinity, Infinity, Infinity];
  const mx: Vec3 = [-Infinity, -Infinity, -Infinity];
  for (const v of e.verticies) {
    for (let i = 0; i < 3; i++) {
      if (v[i] < mn[i]) mn[i] = v[i];
      if (v[i] > mx[i]) mx[i] = v[i];
    }
  }
  const center: Vec3 = [(mn[0] + mx[0]) / 2, (mn[1] + mx[1]) / 2, (mn[2] + mx[2]) / 2];
  const half:   Vec3 = [(mx[0] - mn[0]) / 2, (mx[1] - mn[1]) / 2, (mx[2] - mn[2]) / 2];

  return {
    position: [center[0], center[1], center[2]],
    size:     [half[0],   half[1],   half[2]],
    rotation: e.rotation,
    originalSize: [half[0], half[1], half[2]],
    originalLocal: e.verticies.map(v => [v[0] - center[0], v[1] - center[1], v[2] - center[2]] as Vec3),
    originalNormals: e.faces.map(f => [f.normal[0], f.normal[1], f.normal[2]] as Vec3),
  };
}

function rebuild(e: Entity, s: EntityState) {
  const R = rotMat(s.rotation[0], s.rotation[1], s.rotation[2]);

  const sx = s.originalSize[0] === 0 ? 1 : s.size[0] / s.originalSize[0];
  const sy = s.originalSize[1] === 0 ? 1 : s.size[1] / s.originalSize[1];
  const sz = s.originalSize[2] === 0 ? 1 : s.size[2] / s.originalSize[2];

  for (let i = 0; i < s.originalLocal.length; i++) {
    const ol = s.originalLocal[i];
    const scaled = vec4(ol[0] * sx, ol[1] * sy, ol[2] * sz, 1);
    const r = mul(R, scaled);
    e.verticies[i] = [
      r[0] + s.position[0],
      r[1] + s.position[1],
      r[2] + s.position[2],
    ];
  }

  for (let i = 0; i < e.faces.length; i++) {
    const n = s.originalNormals[i];
    const r = mul(R, vec4(n[0], n[1], n[2], 0));
    e.faces[i].normal = [r[0], r[1], r[2]];
  }
}

function rotMat(rx: number, ry: number, rz: number): Mat4 {
  const cx = Math.cos(rx), sx = Math.sin(rx);
  const cy = Math.cos(ry), sy = Math.sin(ry);
  const cz = Math.cos(rz), sz = Math.sin(rz);

  const Rx: Mat4 = [
    [1, 0,   0, 0],
    [0, cx, -sx, 0],
    [0, sx,  cx, 0],
    [0, 0,   0, 1],
  ];
  const Ry: Mat4 = [
    [ cy, 0, sy, 0],
    [ 0,  1, 0,  0],
    [-sy, 0, cy, 0],
    [ 0,  0, 0,  1],
  ];
  const Rz: Mat4 = [
    [cz, -sz, 0, 0],
    [sz,  cz, 0, 0],
    [0,    0, 1, 0],
    [0,    0, 0, 1],
  ];
  return compose(compose(Rz, Ry), Rx);
}

function row(label: string, control: HTMLElement): HTMLElement {
  const r = document.createElement('div');
  r.className = 'control-row';
  const lbl = document.createElement('span');
  lbl.textContent = label;
  lbl.className = 'control-label';
  r.append(lbl, control);
  return r;
}

function vec3Inputs(vec: Vec3, step: number, onChange?: () => void): HTMLElement {
  const wrap = document.createElement('div');
  wrap.className = 'vec3-inputs';
  const axes = ['x', 'y', 'z'];
  for (let i = 0; i < 3; i++) {
    const inp = document.createElement('input');
    inp.type = 'number';
    inp.step = String(step);
    inp.value = formatNum(vec[i]);
    inp.title = axes[i];
    inp.dataset.axis = axes[i];
    inp.addEventListener('input', () => {
      const n = parseFloat(inp.value);
      if (!Number.isNaN(n)) {
        vec[i] = n;
        onChange?.();
      }
    });
    wrap.append(inp);
  }
  return wrap;
}

function vec3InputsDeg(vec: Vec3, step: number, onChange: () => void): HTMLElement {
  const wrap = document.createElement('div');
  wrap.className = 'vec3-inputs';
  const axes = ['x', 'y', 'z'];
  for (let i = 0; i < 3; i++) {
    const inp = document.createElement('input');
    inp.type = 'number';
    inp.step = String(step);
    inp.value = formatNum(vec[i] * 180 / Math.PI);
    inp.title = axes[i];
    inp.dataset.axis = axes[i];
    inp.addEventListener('input', () => {
      const deg = parseFloat(inp.value);
      if (!Number.isNaN(deg)) {
        vec[i] = deg * Math.PI / 180;
        onChange();
      }
    });
    wrap.append(inp);
  }
  return wrap;
}

function slider(value: number, min: number, max: number, step: number, onChange: (v: number) => void): HTMLElement {
  const wrap = document.createElement('div');
  wrap.className = 'slider';
  const inp = document.createElement('input');
  inp.type = 'range';
  inp.min = String(min);
  inp.max = String(max);
  inp.step = String(step);
  inp.value = String(value);

  const display = document.createElement('span');
  display.className = 'slider-value';
  display.textContent = formatNum(value);

  inp.addEventListener('input', () => {
    const v = parseFloat(inp.value);
    onChange(v);
    display.textContent = formatNum(v);
  });

  wrap.append(inp, display);
  return wrap;
}

function colorPicker(e: Entity): HTMLElement {
  const inp = document.createElement('input');
  inp.type = 'color';
  inp.className = 'color-picker';
  inp.value = colorToHex(e.color);
  inp.addEventListener('input', () => {
    const c = hexToColor(inp.value);
    e.color[0] = c[0];
    e.color[1] = c[1];
    e.color[2] = c[2];
  });
  return inp;
}

function colorToHex(c: Color): string {
  const r = clamp(Math.round(c[0]), 0, 255).toString(16).padStart(2, '0');
  const g = clamp(Math.round(c[1]), 0, 255).toString(16).padStart(2, '0');
  const b = clamp(Math.round(c[2]), 0, 255).toString(16).padStart(2, '0');
  return `#${r}${g}${b}`;
}

function hexToColor(hex: string): Color {
  return [
    parseInt(hex.slice(1, 3), 16),
    parseInt(hex.slice(3, 5), 16),
    parseInt(hex.slice(5, 7), 16),
  ];
}

function clamp(v: number, mn: number, mx: number): number {
  return Math.max(mn, Math.min(mx, v));
}

function formatNum(n: number): string {
  if (!Number.isFinite(n)) return '0';
  return Number(n.toFixed(3)).toString();
}
