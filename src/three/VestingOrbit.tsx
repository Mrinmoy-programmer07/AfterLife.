import { useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { usePalette } from './palette';

interface Props {
  /** vested share of the entitlement, 0..1 */
  vested: number;
  /** claimed share of the entitlement, 0..1 */
  claimed: number;
}

const R = 2.2;
const TAU = Math.PI * 2;

/**
 * A beneficiary's inheritance as an orbit. The outer ring fills as the
 * entitlement vests; the inner ring is what has been claimed. A bead rides
 * the head of the vested arc.
 */
export function VestingOrbit({ vested, claimed }: Props) {
  const palette = usePalette();
  const group = useRef<THREE.Group>(null);
  const frameloop = useThree((s) => s.frameloop);
  const v = Math.max(0, Math.min(1, vested));
  const c = Math.max(0, Math.min(v, claimed));
  const head = Math.PI / 2 + v * TAU;

  useFrame((_, dt) => {
    if (frameloop === 'always' && group.current) group.current.rotation.y += dt * 0.15;
  });

  return (
    <group ref={group} rotation={[-0.55, 0, 0]}>
      <ambientLight intensity={0.35} />
      <pointLight position={[0, 0, 0]} intensity={3 + v * 4} distance={8} color={palette.heat[Math.round(2 + v * 4)]} />
      <directionalLight position={[3, 4, 5]} intensity={0.5} color={palette.ink} />

      {/* the vault at the centre */}
      <mesh>
        <icosahedronGeometry args={[0.6, 1]} />
        <meshStandardMaterial color={palette.paper3} emissive={palette.heat[3]} emissiveIntensity={0.15 + v * 0.4} flatShading roughness={0.4} metalness={0.4} />
      </mesh>

      {/* full entitlement track */}
      <mesh>
        <torusGeometry args={[R, 0.015, 8, 160]} />
        <meshBasicMaterial color={palette.muted} transparent opacity={0.3} />
      </mesh>
      {/* vested, counter-clockwise from twelve o'clock */}
      {v > 0.001 && (
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <torusGeometry args={[R, 0.06, 12, 160, v * TAU]} />
          <meshStandardMaterial color={palette.heat[4]} emissive={palette.heat[4]} emissiveIntensity={0.6} />
        </mesh>
      )}
      {/* claimed */}
      {c > 0.001 && (
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <torusGeometry args={[R - 0.3, 0.04, 12, 160, c * TAU]} />
          <meshStandardMaterial color={palette.ink} emissive={palette.ink} emissiveIntensity={0.25} />
        </mesh>
      )}
      {v > 0.001 && (
        <mesh position={[Math.cos(head) * R, Math.sin(head) * R, 0]}>
          <sphereGeometry args={[0.16, 24, 24]} />
          <meshStandardMaterial color={palette.heat[5]} emissive={palette.heat[5]} emissiveIntensity={0.9} />
        </mesh>
      )}
    </group>
  );
}
