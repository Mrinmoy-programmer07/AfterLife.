import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { ContactShadows, Environment, Lightformer } from '@react-three/drei';
import { lowPower, usePalette } from './palette';

// ---------------------------------------------------------------------------
// Geometry: a blown-glass body, turned wooden caps and spindles, brass fittings
// ---------------------------------------------------------------------------

type P = [number, number];
const v2 = ([x, y]: P) => new THREE.Vector2(x, y);

/** Glass silhouette: two bulbs meeting at a narrow neck, smoothed by a spline. */
const PROFILE: P[] = [
  [0.02, -2.15], [0.9, -2.08], [1.28, -1.75], [1.32, -1.3], [1.05, -0.75], [0.45, -0.28], [0.1, -0.04],
  [0.1, 0.04], [0.45, 0.28], [1.05, 0.75], [1.32, 1.3], [1.28, 1.75], [0.9, 2.08], [0.02, 2.15],
];
const GLASS = new THREE.SplineCurve(PROFILE.map(v2))
  .getPoints(160)
  .map((p) => new THREE.Vector2(Math.max(0.012, p.x), p.y));

/** The upper half, sorted by height, to look up the bulb's radius at any y. */
const UPPER = GLASS.filter((p) => p.y >= 0).sort((a, b) => a.y - b.y);
const WALL = 0.035; // glass thickness: sand sits inside it

function outerRadius(y: number): number {
  const a = Math.abs(y);
  if (a <= UPPER[0].y) return UPPER[0].x;
  for (let i = 1; i < UPPER.length; i++) {
    const p = UPPER[i - 1];
    const q = UPPER[i];
    if (a <= q.y) return p.x + ((q.x - p.x) * (a - p.y)) / Math.max(q.y - p.y, 1e-6);
  }
  return UPPER[UPPER.length - 1].x;
}
const innerRadius = (y: number) => Math.max(0, outerRadius(y) - WALL);

/** Turned wooden end cap, centred on 0, 0.28 tall. */
const CAP: P[] = [
  [0, -0.14], [1.52, -0.14], [1.6, -0.115], [1.64, -0.07], [1.64, -0.03], [1.58, -0.01],
  [1.58, 0.02], [1.62, 0.05], [1.62, 0.1], [1.56, 0.14], [0, 0.14],
];
/** A turned spindle with beads at both ends and a swell in the middle. */
const POST: P[] = [
  [0, -2.16], [0.1, -2.16], [0.1, -2.08], [0.065, -2.03], [0.09, -1.95], [0.065, -1.87], [0.05, -1.7],
  [0.045, -0.3], [0.07, -0.16], [0.085, 0], [0.07, 0.16], [0.045, 0.3], [0.05, 1.7], [0.065, 1.87],
  [0.09, 1.95], [0.065, 2.03], [0.1, 2.08], [0.1, 2.16], [0, 2.16],
];
/** Brass collar where the glass meets the top cap. */
const COLLAR: P[] = [[0.97, 2.03], [1.03, 2.07], [1.05, 2.12], [1.02, 2.16], [0.86, 2.16]];

/** Mirror a profile top to bottom; reversing keeps the lathe's normals facing out. */
const flip = (pts: P[]): P[] => pts.map(([x, y]): P => [x, -y]).reverse();

const CAP_Y = 2.3;
const POST_R = 1.46;
const FOOT_Y = -2.5;
const FLOOR_Y = -2.6;

// ---------------------------------------------------------------------------
// Sand: volume, not height, tracks the time left
// ---------------------------------------------------------------------------

const NECK = 0.04; // where the top sand begins (and the bottom sand ends)
const END = 2.05; // the inside of each bulb's far end
const STEPS = 400;
const TABLE_V: number[] = [0];
{
  const dy = (END - NECK) / STEPS;
  let v = 0;
  for (let i = 1; i <= STEPS; i++) {
    const r = innerRadius(NECK + dy * (i - 0.5));
    v += Math.PI * r * r * dy;
    TABLE_V.push(v);
  }
}
const BULB_VOLUME = TABLE_V[STEPS];
const SAND_VOLUME = 0.78 * BULB_VOLUME; // a real glass is never filled to the brim

/** Height, measured up from the neck, at which a bulb holds `volume`. */
function levelFor(volume: number): number {
  const v = Math.max(0, Math.min(BULB_VOLUME, volume));
  let lo = 0;
  let hi = STEPS;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (TABLE_V[mid] < v) lo = mid; else hi = mid;
  }
  const span = TABLE_V[hi] - TABLE_V[lo] || 1;
  const t = (v - TABLE_V[lo]) / span;
  return NECK + ((lo + t) / STEPS) * (END - NECK);
}

interface SandShape {
  top: THREE.Vector2[] | null;
  bottom: THREE.Vector2[] | null;
  /** height of the bottom pile's peak, where the falling stream lands */
  peak: number;
}

function sandShape(fill: number): SandShape {
  const f = Math.max(0, Math.min(1, fill));

  // top bulb: sand from the neck up to `ht`, with a funnel dipping to the neck
  let top: THREE.Vector2[] | null = null;
  if (f > 0.004) {
    const ht = levelFor(f * SAND_VOLUME);
    const r = innerRadius(ht);
    const dip = Math.min(0.28, r * 0.25, ht - NECK);
    top = [new THREE.Vector2(0, NECK)];
    for (let i = 0; i <= 28; i++) {
      const y = NECK + ((ht - NECK) * i) / 28;
      top.push(new THREE.Vector2(innerRadius(y), y));
    }
    for (let k = 1; k <= 14; k++) {
      const s = k / 14;
      top.push(new THREE.Vector2(r * (1 - s), ht - dip * s * s));
    }
  }

  // bottom bulb: sand from the floor up to `hb`, heaped into a cone at the centre
  let bottom: THREE.Vector2[] | null = null;
  let peak = -END;
  if (f < 0.996) {
    // the bottom region [-END, hb] mirrors [-hb, END] in the top bulb
    const hb = -levelFor(BULB_VOLUME - (1 - f) * SAND_VOLUME);
    const r = innerRadius(hb);
    // a thin layer cannot heap high: the cone grows with the depth of sand
    const mound = Math.max(0, Math.min(0.42, r * 0.38, (hb + END) * 2.5, -NECK - hb));
    bottom = [new THREE.Vector2(0, -END)];
    for (let i = 0; i <= 28; i++) {
      const y = -END + ((hb + END) * i) / 28;
      bottom.push(new THREE.Vector2(innerRadius(y), y));
    }
    for (let k = 1; k <= 14; k++) {
      const s = k / 14;
      // a cone at the angle of repose, rounded at its tip
      bottom.push(new THREE.Vector2(r * (1 - s), hb + (mound * (s - 0.3 * s * s * s)) / 0.7));
    }
    peak = hb + mound;
  }
  return { top, bottom, peak };
}

const lathe = (pts: THREE.Vector2[] | null, segments = 64) =>
  pts ? new THREE.LatheGeometry(pts, segments) : new THREE.BufferGeometry();

// ---------------------------------------------------------------------------
// Procedural textures: wood grain and sand speckle, made once, no downloads
// ---------------------------------------------------------------------------

function noiseRows(n: number): Float32Array {
  const rows = new Float32Array(n);
  for (let i = 0; i < n; i++) rows[i] = Math.random();
  return rows;
}

function woodTexture(): THREE.DataTexture {
  const w = 512;
  const h = 256;
  const data = new Uint8Array(w * h * 4);
  const streak = noiseRows(h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const warp = y + 6 * Math.sin(x * 0.012) + 2 * Math.sin(x * 0.05 + y * 0.02);
      const ring = 0.5 + 0.5 * Math.sin(warp * 0.35);
      const v = 0.72 + 0.16 * ring * ring + 0.07 * streak[y] + 0.05 * Math.random();
      const g = Math.round(Math.min(1, v) * 255);
      const o = (y * w + x) * 4;
      data[o] = g; data[o + 1] = g; data[o + 2] = g; data[o + 3] = 255;
    }
  }
  const t = new THREE.DataTexture(data, w, h);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
}

function sandTexture(): THREE.DataTexture {
  const n = 256;
  const data = new Uint8Array(n * n * 4);
  for (let i = 0; i < n * n; i++) {
    // mostly mid grains, a few dark and a few bright ones catching the light
    const r = Math.random();
    const v = r < 0.08 ? 0.62 : r > 0.95 ? 1 : 0.8 + 0.12 * Math.random();
    const g = Math.round(v * 255);
    data[i * 4] = g; data[i * 4 + 1] = g; data[i * 4 + 2] = g; data[i * 4 + 3] = 255;
  }
  const t = new THREE.DataTexture(data, n, n);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(8, 4);
  t.magFilter = THREE.NearestFilter;
  t.needsUpdate = true;
  return t;
}

// ---------------------------------------------------------------------------
// The hourglass
// ---------------------------------------------------------------------------

const GRAINS = 40;
/** how strongly the sand glows at each heat step: the hotter, the brighter */
const GLOW = [0.02, 0.04, 0.08, 0.14, 0.2, 0.26, 0.3];

interface Props {
  /** share of time left before guardians may vote: 1 full, 0 empty */
  fill: number;
  /** heat ramp step 0..6 */
  heat: number;
  /** death declared: no stream, sand settled */
  settled?: boolean;
  spin?: boolean;
  /** bump to turn the glass over, as a hand would, before a new round */
  cycle?: number;
}

const FLIP_SECONDS = 1.4;
const easeInOut = (p: number) => (p < 0.5 ? 4 * p * p * p : 1 - (-2 * p + 2) ** 3 / 2);

/**
 * The inactivity timer as an object. Top sand is the time left before
 * guardians may vote; its colour climbs the heat ramp as the owner goes
 * quiet. Sand volume, not height, tracks the fraction, measured against
 * the real shape of the bulb.
 */
export function Hourglass({ fill, heat, settled = false, spin = true, cycle = 0 }: Props) {
  const palette = usePalette();
  const light = useMemo(lowPower, []);
  const spinner = useRef<THREE.Group>(null);
  const flipper = useRef<THREE.Group>(null);
  const turning = useRef<number | null>(null); // progress 0..1 while turning over
  const lastCycle = useRef(cycle);
  const top = useRef<THREE.Mesh>(null);
  const bottom = useRef<THREE.Mesh>(null);
  const stream = useRef<THREE.Mesh>(null);
  const grains = useRef<THREE.Points>(null);
  const shown = useRef(fill);
  const built = useRef(fill);
  const peak = useRef(-END);
  const frameloop = useThree((s) => s.frameloop);
  const invalidate = useThree((s) => s.invalidate);

  const geo = useMemo(() => {
    const sand = sandShape(fill);
    peak.current = sand.peak;
    return {
      glass: new THREE.LatheGeometry(GLASS, 96),
      capTop: new THREE.LatheGeometry(flip(CAP).map(v2), 96),
      capBottom: new THREE.LatheGeometry(CAP.map(v2), 96),
      collarTop: new THREE.LatheGeometry(COLLAR.map(v2), 64),
      collarBottom: new THREE.LatheGeometry(flip(COLLAR).map(v2), 64),
      post: new THREE.LatheGeometry(POST.map(v2), 24),
      top: lathe(sand.top),
      bottom: lathe(sand.bottom),
    };
    // built once; the sand is reshaped in useFrame as the data moves
  }, []);

  const tex = useMemo(() => {
    const rings = woodTexture();
    const along = rings.clone();
    along.center.set(0.5, 0.5);
    along.rotation = Math.PI / 2; // spindle grain runs along its length
    along.repeat.set(1, 3);
    along.needsUpdate = true;
    return { rings, along, sand: sandTexture() };
  }, []);

  const grainData = useMemo(() => {
    const pos = new Float32Array(GRAINS * 3);
    const phase = Float32Array.from({ length: GRAINS }, () => Math.random());
    const jitter = Float32Array.from({ length: GRAINS * 2 }, () => (Math.random() - 0.5) * 0.03);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    return { geometry: g, phase, jitter };
  }, []);

  useEffect(() => () => {
    Object.values(geo).forEach((g) => g.dispose());
    top.current?.geometry.dispose();
    bottom.current?.geometry.dispose();
    Object.values(tex).forEach((t) => t.dispose());
    grainData.geometry.dispose();
  }, [geo, tex, grainData]);

  const step = Math.max(0, Math.min(6, Math.round(heat)));
  const sandColor = palette.heat[Math.max(2, step)];
  const lightColor = palette.heat[Math.min(6, Math.max(3, step + 1))];
  const glow = GLOW[step];

  useFrame((state, dt) => {
    const target = Math.max(0, Math.min(1, fill));

    // a new round: lift the glass, turn it over and set it down again.
    // The sand keeps its old shape while it turns; once upright, the glass
    // is mirror-symmetric, so the full bulb simply becomes the top one.
    if (cycle !== lastCycle.current) {
      lastCycle.current = cycle;
      turning.current = frameloop === 'always' ? 0 : null;
    }
    if (turning.current !== null && flipper.current) {
      turning.current = Math.min(1, turning.current + dt / FLIP_SECONDS);
      const p = turning.current;
      flipper.current.rotation.z = easeInOut(p) * Math.PI;
      flipper.current.position.y = Math.sin(p * Math.PI) * 0.6;
      if (p >= 1) {
        flipper.current.rotation.z = 0;
        flipper.current.position.y = 0;
        turning.current = null;
        shown.current = target;
      }
    } else {
      // ease toward the data; snap when we only render on demand
      shown.current = frameloop === 'always'
        ? THREE.MathUtils.damp(shown.current, target, 3, dt)
        : target;
    }
    if (frameloop !== 'always' && Math.abs(shown.current - target) > 0.001) invalidate();

    // reshape the sand when it has moved enough to see
    if (Math.abs(shown.current - built.current) > 0.002 || (shown.current === target && built.current !== target)) {
      const sand = sandShape(shown.current);
      if (top.current) { top.current.geometry.dispose(); top.current.geometry = lathe(sand.top); }
      if (bottom.current) { bottom.current.geometry.dispose(); bottom.current.geometry = lathe(sand.bottom); }
      peak.current = sand.peak;
      built.current = shown.current;
    }

    const flowing = turning.current === null && !settled && shown.current > 0.004 && shown.current < 0.996;
    const len = Math.max(0.01, -NECK - peak.current);
    if (stream.current) {
      stream.current.scale.y = len;
      stream.current.position.y = -NECK - len / 2;
      stream.current.visible = flowing;
    }
    if (grains.current) {
      grains.current.visible = flowing;
      if (flowing) {
        const { phase, jitter, geometry } = grainData;
        const attr = geometry.getAttribute('position') as THREE.BufferAttribute;
        const arr = attr.array as Float32Array;
        const t = state.clock.elapsedTime;
        for (let i = 0; i < GRAINS; i++) {
          const d = ((t * 0.9 + phase[i]) % 1) * len;
          // grains fan out a little as they fall
          const spread = 0.4 + d / len;
          arr[i * 3] = jitter[i * 2] * spread;
          arr[i * 3 + 1] = -NECK - d;
          arr[i * 3 + 2] = jitter[i * 2 + 1] * spread;
        }
        attr.needsUpdate = true;
      }
    }
    if (spinner.current && spin && frameloop === 'always') spinner.current.rotation.y += dt * 0.12;
  });

  const shadowSize = light ? 512 : 1024;

  return (
    <>
      <color attach="background" args={[palette.paper2]} />

      {/* reflections: a small studio built in the scene, rendered once */}
      <Environment resolution={128} frames={1}>
        <Lightformer form="rect" intensity={2.4} color={palette.ink} position={[3, 4, 5]} scale={[4, 3, 1]} />
        <Lightformer form="rect" intensity={1.4} color={palette.muted} position={[-5, 1, -2]} scale={[1, 7, 1]} />
        <Lightformer form="ring" intensity={1.1} color={palette.heat[4]} position={[0, 6, 0]} scale={3} />
        <Lightformer form="rect" intensity={0.35} color={palette.heat[3]} position={[0, -5, 0]} scale={[10, 10, 1]} />
      </Environment>

      {/* key, rim and the PRD's glow from the hourglass centre */}
      <ambientLight intensity={0.12} />
      <directionalLight
        castShadow
        position={[3.5, 6, 4.5]}
        intensity={2.4}
        color={palette.ink}
        shadow-mapSize={[shadowSize, shadowSize]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.03}
        shadow-camera-left={-4}
        shadow-camera-right={4}
        shadow-camera-top={4}
        shadow-camera-bottom={-4}
        shadow-camera-near={1}
        shadow-camera-far={20}
      />
      <directionalLight position={[-4, 2.5, -5]} intensity={1.3} color={palette.muted} />
      <pointLight position={[0, 0.5, 0]} intensity={0.8 + step * 1.1} distance={6} decay={2} color={lightColor} />

      {/* tilted toward the viewer so the caps and the floor read */}
      <group rotation={[0.14, 0, 0]}>
        <group ref={flipper}>
        <group ref={spinner}>
          {/* glass */}
          <mesh geometry={geo.glass} renderOrder={2}>
            {light ? (
              <meshPhysicalMaterial
                color={palette.ink} transparent opacity={0.14} roughness={0.04} metalness={0}
                clearcoat={1} clearcoatRoughness={0.05} envMapIntensity={1.6}
                side={THREE.DoubleSide} depthWrite={false}
              />
            ) : (
              <meshPhysicalMaterial
                color={palette.ink} transmission={1} thickness={0.14} ior={1.5} roughness={0.03} metalness={0}
                attenuationColor={palette.ink} attenuationDistance={6}
                clearcoat={1} clearcoatRoughness={0.04} specularIntensity={1} envMapIntensity={1.4}
                side={THREE.DoubleSide}
              />
            )}
          </mesh>

          {/* sand: the top drains through a funnel, the bottom heaps into a cone */}
          <mesh ref={top} geometry={geo.top} castShadow receiveShadow>
            <meshStandardMaterial
              color={sandColor} map={tex.sand} roughness={1} envMapIntensity={0.5}
              emissive={sandColor} emissiveMap={tex.sand} emissiveIntensity={glow}
            />
          </mesh>
          <mesh ref={bottom} geometry={geo.bottom} castShadow receiveShadow>
            <meshStandardMaterial
              color={sandColor} map={tex.sand} roughness={1} envMapIntensity={0.5}
              emissive={sandColor} emissiveMap={tex.sand} emissiveIntensity={glow * 0.8}
            />
          </mesh>
          <mesh ref={stream}>
            <cylinderGeometry args={[0.014, 0.018, 1, 10]} />
            <meshStandardMaterial color={sandColor} roughness={1} emissive={sandColor} emissiveIntensity={glow + 0.1} />
          </mesh>
          <points ref={grains} geometry={grainData.geometry}>
            <pointsMaterial color={sandColor} size={0.028} sizeAttenuation />
          </points>

          {/* frame: turned caps, three spindles, brass collars and feet */}
          {[
            { g: geo.capTop, y: CAP_Y },
            { g: geo.capBottom, y: -CAP_Y },
          ].map(({ g, y }) => (
            <mesh key={y} geometry={g} position={[0, y, 0]} castShadow receiveShadow>
              <meshPhysicalMaterial
                color={palette.wood} map={tex.rings} roughness={0.55}
                clearcoat={0.5} clearcoatRoughness={0.3} envMapIntensity={0.8}
              />
            </mesh>
          ))}
          {[0, 1, 2].map((i) => {
            const a = (i / 3) * Math.PI * 2 + Math.PI / 6;
            return (
              <mesh key={i} geometry={geo.post} position={[Math.cos(a) * POST_R, 0, Math.sin(a) * POST_R]} castShadow receiveShadow>
                <meshPhysicalMaterial
                  color={palette.wood} map={tex.along} roughness={0.5}
                  clearcoat={0.5} clearcoatRoughness={0.3} envMapIntensity={0.8}
                />
              </mesh>
            );
          })}
          {[geo.collarTop, geo.collarBottom].map((g, i) => (
            <mesh key={i} geometry={g} castShadow>
              <meshStandardMaterial color={palette.brass} metalness={1} roughness={0.3} envMapIntensity={1.2} side={THREE.DoubleSide} />
            </mesh>
          ))}
          {/* feet on both caps: the glass stands either way up after a flip */}
          {[0, 1, 2, 3, 4, 5].map((i) => {
            const a = ((i % 3) / 3) * Math.PI * 2 + Math.PI / 6;
            const y = i < 3 ? FOOT_Y : -FOOT_Y;
            return (
              <mesh key={i} position={[Math.cos(a) * 1.25, y, Math.sin(a) * 1.25]} castShadow>
                <sphereGeometry args={[0.1, 24, 16]} />
                <meshStandardMaterial color={palette.brass} metalness={1} roughness={0.3} envMapIntensity={1.2} />
              </mesh>
            );
          })}
        </group>
        </group>

        {/* the surface it stands on: the key light's cast shadow, plus soft contact shade */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, FLOOR_Y, 0]} receiveShadow>
          <planeGeometry args={[16, 16]} />
          <shadowMaterial color={palette.heat[0]} opacity={0.45} />
        </mesh>
        <ContactShadows
          position={[0, FLOOR_Y + 0.005, 0]}
          scale={7}
          far={2.2}
          blur={2.4}
          opacity={0.7}
          resolution={light ? 256 : 512}
          color={palette.heat[0]}
        />
      </group>
    </>
  );
}
