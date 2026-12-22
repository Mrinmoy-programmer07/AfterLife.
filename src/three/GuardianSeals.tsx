import { useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { usePalette } from './palette';

interface Props {
  total: number;
  voted: number;
  required: number;
}

const R = 2.3;

/**
 * The guardian vote as a ring of seals around the vault. Lit seals have
 * confirmed inactivity; the inner arc spans the majority needed. When the
 * majority is reached the vault at the centre takes the ember.
 */
export function GuardianSeals({ total, voted, required }: Props) {
  const palette = usePalette();
  const ring = useRef<THREE.Group>(null);
  const vault = useRef<THREE.Mesh>(null);
  const frameloop = useThree((s) => s.frameloop);
  const n = Math.max(0, Math.min(10, total));
  const reached = n > 0 && voted >= required;

  useFrame((_, dt) => {
    if (frameloop !== 'always') return;
    if (ring.current) ring.current.rotation.z += dt * 0.08;
    if (vault.current) vault.current.rotation.y += dt * 0.25;
  });

  const arc = n > 0 ? (Math.min(required, n) / n) * Math.PI * 2 : 0;

  return (
    <group rotation={[-0.5, 0, 0]}>
      <ambientLight intensity={0.35} />
      <pointLight position={[0, 0, 2]} intensity={reached ? 6 : 2} distance={10} color={reached ? palette.heat[5] : palette.ink} />
      <directionalLight position={[3, 4, 5]} intensity={0.5} color={palette.ink} />

      <mesh ref={vault}>
        <octahedronGeometry args={[0.8, 0]} />
        <meshStandardMaterial
          color={reached ? palette.accent : palette.paper3}
          emissive={reached ? palette.heat[4] : palette.paper3}
          emissiveIntensity={reached ? 0.6 : 0.1}
          metalness={0.5}
          roughness={0.3}
          flatShading
        />
      </mesh>

      <group ref={ring}>
        <mesh>
          <torusGeometry args={[R, 0.012, 8, 128]} />
          <meshBasicMaterial color={palette.muted} transparent opacity={0.35} />
        </mesh>
        {arc > 0 && (
          <mesh rotation={[0, 0, Math.PI / 2]}>
            <torusGeometry args={[R - 0.35, 0.03, 8, 96, arc]} />
            <meshBasicMaterial color={palette.heat[3]} />
          </mesh>
        )}
        {Array.from({ length: n }, (_, i) => {
          const a = Math.PI / 2 + (i / n) * Math.PI * 2;
          const lit = i < voted;
          return (
            <mesh key={i} position={[Math.cos(a) * R, Math.sin(a) * R, 0]}>
              <sphereGeometry args={[0.22, 24, 24]} />
              <meshStandardMaterial
                color={lit ? palette.heat[5] : palette.paper3}
                emissive={lit ? palette.heat[4] : palette.paper3}
                emissiveIntensity={lit ? 0.8 : 0.05}
                roughness={0.5}
              />
            </mesh>
          );
        })}
      </group>
    </group>
  );
}
