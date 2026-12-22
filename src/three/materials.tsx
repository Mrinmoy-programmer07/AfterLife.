import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { usePalette } from './palette';

// ---------------------------------------------------------------------------
// Timing helpers for the looping scenes
// ---------------------------------------------------------------------------

export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
/** progress of `t` through the window [a, b], 0..1 */
export const seg = (t: number, a: number, b: number) => clamp01((t - a) / (b - a));
export const lerp = (a: number, b: number, p: number) => a + (b - a) * p;
export const easeIn = (p: number) => p * p;
export const easeOut = (p: number) => 1 - (1 - p) ** 3;
export const easeInOut = (p: number) => (p < 0.5 ? 4 * p * p * p : 1 - (-2 * p + 2) ** 3 / 2);

/**
 * A looping scene clock. It advances only while the canvas animates, so a
 * paused scene freezes where it is, and a scene that starts still (reduced
 * motion) shows the `still` moment, chosen to tell the story in one frame.
 */
export function useLoop(period: number, still: number) {
  const t = useRef(still);
  const frameloop = useThree((s) => s.frameloop);
  useFrame((_, dt) => {
    if (frameloop === 'always') t.current = (t.current + Math.min(dt, 0.1)) % period;
  });
  return t;
}

// ---------------------------------------------------------------------------
// Procedural wood grain, made once, nothing downloaded
// ---------------------------------------------------------------------------

export function woodTexture(): THREE.DataTexture {
  const w = 512;
  const h = 256;
  const data = new Uint8Array(w * h * 4);
  const streak = Float32Array.from({ length: h }, () => Math.random());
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

/** Wood grain twice: rings for turned discs, and along the length for spindles. */
export function useWood() {
  const tex = useMemo(() => {
    const rings = woodTexture();
    const along = rings.clone();
    along.center.set(0.5, 0.5);
    along.rotation = Math.PI / 2;
    along.repeat.set(1, 3);
    along.needsUpdate = true;
    return { rings, along };
  }, []);
  useEffect(() => () => { tex.rings.dispose(); tex.along.dispose(); }, [tex]);
  return tex;
}

// ---------------------------------------------------------------------------
// Materials, so every object is made of the same few things
// ---------------------------------------------------------------------------

export function Wood({ map }: { map: THREE.Texture }) {
  const palette = usePalette();
  return (
    <meshPhysicalMaterial
      color={palette.wood} map={map} roughness={0.55}
      clearcoat={0.5} clearcoatRoughness={0.3} envMapIntensity={0.8}
    />
  );
}

export function Brass({ side }: { side?: THREE.Side }) {
  const palette = usePalette();
  return <meshStandardMaterial color={palette.brass} metalness={1} roughness={0.3} envMapIntensity={1.2} side={side} />;
}

/** Bright steel, for the padlock's shackle. */
export function Steel() {
  const palette = usePalette();
  return <meshStandardMaterial color={palette.ink} metalness={1} roughness={0.22} envMapIntensity={1.3} />;
}

/** Clear glass without refraction: cheap enough for several per scene. */
export function Glass() {
  const palette = usePalette();
  return (
    <meshPhysicalMaterial
      color={palette.ink} transparent opacity={0.16} roughness={0.04} metalness={0}
      clearcoat={1} clearcoatRoughness={0.05} envMapIntensity={1.6}
      side={THREE.DoubleSide} depthWrite={false}
    />
  );
}

/** A dark recess: slots, keyholes. */
export function Shadowed() {
  const palette = usePalette();
  return <meshStandardMaterial color={palette.heat[0]} roughness={0.8} />;
}

// ---------------------------------------------------------------------------
// Shapes shared by several scenes
// ---------------------------------------------------------------------------

export const COIN_R = 0.26;
export const COIN_H = 0.06;

/** A coin with a raised rim and a recessed face, lying flat. */
export function coinGeometry(): THREE.LatheGeometry {
  const h = COIN_H / 2;
  const pts: [number, number][] = [
    [0, -h + 0.008], [COIN_R - 0.05, -h + 0.008], [COIN_R - 0.035, -h], [COIN_R - 0.008, -h],
    [COIN_R, -h + 0.01], [COIN_R, h - 0.01], [COIN_R - 0.008, h], [COIN_R - 0.035, h],
    [COIN_R - 0.05, h - 0.008], [0, h - 0.008],
  ];
  return new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), 48);
}

export const lathe = (pts: [number, number][], segments = 64) =>
  new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), segments);
