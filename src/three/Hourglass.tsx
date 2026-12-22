import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { usePalette } from './palette';

/** Glass silhouette: two bulbs meeting at a narrow neck. */
const PROFILE: [number, number][] = [
  [0.02, -2.15], [0.9, -2.08], [1.28, -1.75], [1.32, -1.3], [1.05, -0.75], [0.45, -0.28], [0.1, -0.04],
  [0.1, 0.04], [0.45, 0.28], [1.05, 0.75], [1.32, 1.3], [1.28, 1.75], [0.9, 2.08], [0.02, 2.15],
];
const NECK = 0.06;
const BULB = 1.95; // usable sand height per bulb
const SAND_R = 1.05;

interface Props {
  /** share of time left before guardians may vote: 1 full, 0 empty */
  fill: number;
  /** heat ramp step 0..6 */
  heat: number;
  /** death declared: no stream, sand settled */
  settled?: boolean;
  spin?: boolean;
}

/**
 * The inactivity timer as an object. Top sand is the time left before
 * guardians may vote; its colour climbs the heat ramp as the owner goes
 * quiet. Sand volume, not height, tracks the fraction (cube-root scale).
 */
export function Hourglass({ fill, heat, settled = false, spin = true }: Props) {
  const palette = usePalette();
  const group = useRef<THREE.Group>(null);
  const top = useRef<THREE.Mesh>(null);
  const bottom = useRef<THREE.Mesh>(null);
  const stream = useRef<THREE.Mesh>(null);
  const shown = useRef(fill);
  const frameloop = useThree((s) => s.frameloop);
  const invalidate = useThree((s) => s.invalidate);

  const glass = useMemo(() => new THREE.LatheGeometry(PROFILE.map(([x, y]) => new THREE.Vector2(x, y)), 64), []);
  const wire = useMemo(() => new THREE.LatheGeometry(PROFILE.map(([x, y]) => new THREE.Vector2(x * 1.002, y)), 18), []);

  const step = Math.max(0, Math.min(6, Math.round(heat)));
  const sandColor = palette.heat[Math.max(2, step)];
  const lightColor = palette.heat[Math.min(6, Math.max(3, step + 1))];

  useFrame((_, dt) => {
    const target = Math.max(0, Math.min(1, fill));
    // ease toward the data; snap when we only render on demand
    shown.current = frameloop === 'always'
      ? THREE.MathUtils.damp(shown.current, target, 3, dt)
      : target;
    if (frameloop !== 'always' && Math.abs(shown.current - target) > 0.001) invalidate();

    const t = Math.cbrt(Math.max(shown.current, 0.0001));
    const b = Math.cbrt(Math.max(1 - shown.current, 0.0001));
    if (top.current) {
      top.current.scale.setScalar(t);
      top.current.position.y = NECK + (BULB * t) / 2;
      top.current.visible = shown.current > 0.005;
    }
    if (bottom.current) {
      bottom.current.scale.setScalar(b);
      bottom.current.position.y = -2.08 + (BULB * b) / 2;
      bottom.current.visible = shown.current < 0.995;
    }
    if (stream.current) {
      const pileTop = -2.08 + BULB * b;
      const len = Math.max(0.01, -NECK - pileTop);
      stream.current.scale.y = len;
      stream.current.position.y = -NECK - len / 2;
      stream.current.visible = !settled && shown.current > 0.005 && shown.current < 0.995;
    }
    if (group.current && spin && frameloop === 'always') group.current.rotation.y += dt * 0.12;
  });

  return (
    <group ref={group} rotation={[0.08, 0, 0.04]}>
      <ambientLight intensity={0.25} />
      <directionalLight position={[4, 5, 6]} intensity={0.6} color={palette.ink} />
      {/* the PRD's light from the hourglass centre */}
      <pointLight position={[0, 0, 0]} intensity={2 + step * 1.6} distance={9} color={lightColor} />

      {/* glass and its wireframe */}
      <mesh geometry={glass}>
        <meshPhysicalMaterial
          color={palette.ink}
          transparent
          opacity={0.09}
          roughness={0.05}
          metalness={0}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>
      <mesh geometry={wire}>
        <meshBasicMaterial color={palette.muted} wireframe transparent opacity={0.22} />
      </mesh>

      {/* sand: top cone points down at the neck, bottom pile points up */}
      <mesh ref={top} rotation={[Math.PI, 0, 0]}>
        <coneGeometry args={[SAND_R, BULB, 48]} />
        <meshStandardMaterial color={sandColor} emissive={sandColor} emissiveIntensity={0.45} roughness={0.9} />
      </mesh>
      <mesh ref={bottom}>
        <coneGeometry args={[SAND_R * 1.15, BULB, 48]} />
        <meshStandardMaterial color={sandColor} emissive={sandColor} emissiveIntensity={0.35} roughness={0.9} />
      </mesh>
      <mesh ref={stream}>
        <cylinderGeometry args={[0.025, 0.025, 1, 8]} />
        <meshBasicMaterial color={sandColor} />
      </mesh>

      {/* frame: two plates and three posts */}
      {[2.28, -2.28].map((y) => (
        <mesh key={y} position={[0, y, 0]}>
          <cylinderGeometry args={[1.6, 1.6, 0.14, 64]} />
          <meshStandardMaterial color={palette.paper3} metalness={0.6} roughness={0.35} />
        </mesh>
      ))}
      {[0, 1, 2].map((i) => {
        const a = (i / 3) * Math.PI * 2 + Math.PI / 6;
        return (
          <mesh key={i} position={[Math.cos(a) * 1.48, 0, Math.sin(a) * 1.48]}>
            <cylinderGeometry args={[0.045, 0.045, 4.5, 12]} />
            <meshStandardMaterial color={palette.paper3} metalness={0.6} roughness={0.35} />
          </mesh>
        );
      })}
    </group>
  );
}
