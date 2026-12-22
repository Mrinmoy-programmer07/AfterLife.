import { PETAL } from '../brand/mark';
import { seeded } from '../seeded';

/**
 * Loose petals in moving air, for the opening scene. Each one falls under its own weight, is
 * dragged along by the wind, slides sideways when it tilts and tumbles as it goes; the flower
 * in the middle parts the air round it. Near petals are large and out of focus, far ones small
 * and dim. They are stamped from a few pictures drawn once, so a frame is only drawImage calls.
 */
interface Loose { x: number; y: number; z: number; vx: number; vy: number; a: number; w: number; tilt: number; roll: number; size: number }

/** What the scene tells the air on every frame. */
export interface Air {
  /** The lamp above, 0 to 1, and the light from the keyhole, 0 to 1. */
  lamp: number; glow: number;
  /** How hard the turning flower drags the air round with it, and the breath out of the open lock. */
  swirl: number; burst: number;
  /** The camera's zoom, 1 at rest, and how far through the keyhole it is, 0 to 1. */
  zoom: number; fly: number;
}

const CELL = 128;
const BLURS = [0, 3, 9];

/** One petal, lit or in shadow, at each softness. */
function stamp(light: boolean, blur: number) {
  const c = document.createElement('canvas');
  c.width = c.height = CELL;
  const g = c.getContext('2d')!;
  g.translate(CELL / 2, CELL / 2);
  g.scale(3.6, 3.6);
  g.translate(0, 14);
  if (blur) g.filter = `blur(${blur}px)`;
  const fill = g.createLinearGradient(0, -3, 0, -24);
  if (light) { fill.addColorStop(0, '#f58a4c'); fill.addColorStop(0.45, '#ffcb9c'); fill.addColorStop(1, '#ffeed8'); }
  else { fill.addColorStop(0, '#571f0d'); fill.addColorStop(1, '#94492a'); }
  g.fillStyle = fill;
  g.fill(new Path2D(PETAL));
  return c;
}

export function petalAir(canvas: HTMLCanvasElement) {
  const g = canvas.getContext('2d');
  const lit = BLURS.map((b) => stamp(true, b));
  const dim = BLURS.map((b) => stamp(false, b));
  const r = seeded(4111);
  let w = 0, h = 0, unit = 1, time = 0;
  let petals: Loose[] = [];

  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    w = window.innerWidth; h = window.innerHeight; unit = Math.min(w, h) / 100;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    g?.setTransform(dpr, 0, 0, dpr, 0, 0);
    const count = Math.round(Math.min(64, 26 + (w * h) / 32000));
    while (petals.length < count) {
      const near = r();
      const z = near < 0.14 ? 1.9 + r() * 0.8 : 0.45 + r() * 0.85;
      petals.push({ x: r() * w, y: r() * h, z, vx: 0, vy: 8 * unit * z, a: r() * 6.28, w: 0, tilt: r() * 6.28, roll: 1.3 + r() * 1.9, size: 0.8 + r() * 0.5 });
    }
    petals = petals.slice(0, count);
  };

  /** One step of the air, dt in seconds. */
  const step = (dt: number, air: Air) => {
    time += dt;
    const breeze = (Math.sin(time * 0.7) * 3 + Math.sin(time * 1.9 + 1) * 1.6 + 2.5) * unit;
    for (const p of petals) {
      const dx = p.x - w / 2, dy = p.y - h / 2;
      const d = Math.hypot(dx, dy) || 1;
      const nx = dx / d, ny = dy / d;
      const reach = Math.exp(-((d / (46 * unit)) ** 2));
      // the air where the petal is: breeze, the flower's wake, the breath of the open lock
      const part = Math.max(0, 1 - d / (34 * unit)) * 34 * unit;
      const wake = air.swirl * reach * 120 * unit;
      const breath = air.burst * (0.25 + reach) * 52 * unit;
      const ax = breeze * p.z + nx * (part + breath) - ny * wake;
      const ay = ny * (part + breath) + nx * wake;
      // it slides toward its lower edge as it tilts, and falls slowest when it lies flat
      const flat = Math.abs(Math.cos(p.tilt));
      const drag = 1.5 + flat * 1.9;
      p.vx += ((ax - p.vx) * drag + Math.sin(p.tilt) * 26 * unit * p.z) * dt;
      p.vy += ((ay - p.vy) * drag + 27 * unit * p.z) * dt;
      p.x += p.vx * dt; p.y += p.vy * dt;
      const speed = Math.hypot(p.vx, p.vy) / unit;
      p.tilt += (p.roll + speed * 0.035) * dt;
      p.w += (p.vx / unit * 0.09 + Math.sin(p.tilt) * 1.1 - p.w) * 2.2 * dt;
      p.a += p.w * dt;
      const m = 9 * unit * p.z;
      if (air.fly > 0) continue; // on the way in, what leaves has gone
      if (p.y > h + m) { p.y = -m; p.x = r() * w; p.vy = 6 * unit * p.z; }
      if (p.x > w + m) p.x = -m; else if (p.x < -m) p.x = w + m;
    }
  };

  const draw = (air: Air) => {
    if (!g) return;
    g.clearRect(0, 0, w, h);
    const last = 1 - Math.max(0, (air.fly - 0.72) / 0.28);
    if (last <= 0) return;
    for (const p of petals) {
      // the camera moves in: near petals rush by faster than far ones
      const k = Math.pow(air.zoom, 0.28 + p.z * 0.3);
      const x = w / 2 + (p.x - w / 2) * k, y = h / 2 + (p.y - h / 2) * k;
      const size = 7.4 * unit * p.z * p.size * k;
      if (size > 150 * unit) continue; // past the lens
      if (x < -size || x > w + size || y < -size || y > h + size) continue;
      const d = Math.hypot(x - w / 2, y - h / 2) / unit;
      const face = 0.5 + 0.5 * Math.cos(p.tilt - 0.6);
      const fromLamp = air.lamp * face * Math.exp(-((d / 62) ** 2)) * 0.95;
      const fromLock = air.glow * Math.exp(-((d / 58) ** 2)) * (0.55 + 0.45 * (1 - face));
      const light = Math.min(1, fromLamp + fromLock);
      const soft = p.z > 1.8 || k > 3 ? 2 : p.z < 0.62 ? 1 : 0;
      const seen = last * air.lamp * (soft === 2 ? 0.62 : 0.9) * Math.min(1, (60 * unit) / size);
      const dpr = canvas.width / w;
      const c = Math.cos(p.a), s = Math.sin(p.a), turn = 0.22 + 0.78 * Math.abs(Math.cos(p.tilt));
      g.setTransform(dpr * c * turn, dpr * s * turn, -dpr * s, dpr * c, dpr * x, dpr * y);
      g.globalAlpha = seen;
      g.drawImage(dim[soft], -size / 2, -size / 2, size, size);
      g.globalAlpha = seen * light;
      g.drawImage(lit[soft], -size / 2, -size / 2, size, size);
    }
    g.globalAlpha = 1;
    g.setTransform(canvas.width / w, 0, 0, canvas.width / w, 0, 0);
  };

  resize();
  return { step, draw, resize };
}
