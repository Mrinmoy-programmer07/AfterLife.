import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { lowPower, usePalette } from './palette';

/** A slow-turning field of stars (10,000 on capable devices, per the PRD). */
export function StarField({ count }: { count?: number }) {
  const ref = useRef<THREE.Points>(null);
  const { ink } = usePalette();
  const n = count ?? (lowPower() ? 3_000 : 10_000);

  const geometry = useMemo(() => {
    const pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      // a shell, so stars never sit on top of the subject
      const r = 30 + Math.random() * 120;
      const t = Math.random() * Math.PI * 2;
      const p = Math.acos(2 * Math.random() - 1);
      pos[i * 3] = r * Math.sin(p) * Math.cos(t);
      pos[i * 3 + 1] = r * Math.sin(p) * Math.sin(t);
      pos[i * 3 + 2] = r * Math.cos(p);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    return g;
  }, [n]);

  useFrame((_, dt) => {
    if (ref.current) ref.current.rotation.y += dt * 0.006;
  });

  return (
    <points ref={ref} geometry={geometry}>
      <pointsMaterial color={ink} size={0.18} sizeAttenuation transparent opacity={0.55} depthWrite={false} />
    </points>
  );
}

/**
 * Ember dust: additive particles rising through the scene, the PRD's
 * nebula cloud in the kiln's colours. `heat` (0..6) sets how hot it burns.
 */
export function EmberDust({ heat = 3, radius = 4, count }: { heat?: number; radius?: number; count?: number }) {
  const ref = useRef<THREE.Points>(null);
  const palette = usePalette();
  const n = count ?? (lowPower() ? 220 : 700);

  const { geometry, speed } = useMemo(() => {
    const pos = new Float32Array(n * 3);
    const speed = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = radius * Math.sqrt(Math.random());
      pos[i * 3] = Math.cos(a) * r;
      pos[i * 3 + 1] = (Math.random() - 0.5) * radius * 2;
      pos[i * 3 + 2] = Math.sin(a) * r * 0.6;
      speed[i] = 0.08 + Math.random() * 0.25;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    return { geometry: g, speed };
  }, [n, radius]);

  useFrame((_, dt) => {
    const attr = geometry.getAttribute('position') as THREE.BufferAttribute;
    const arr = attr.array as Float32Array;
    const step = Math.min(dt, 0.05);
    for (let i = 0; i < n; i++) {
      arr[i * 3 + 1] += speed[i] * step;
      if (arr[i * 3 + 1] > radius) arr[i * 3 + 1] = -radius;
    }
    attr.needsUpdate = true;
  });

  const color = palette.heat[Math.max(2, Math.min(6, Math.round(heat)))];

  return (
    <points ref={ref} geometry={geometry}>
      <pointsMaterial
        color={color}
        size={0.06}
        sizeAttenuation
        transparent
        opacity={0.7}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}
