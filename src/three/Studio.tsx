import { useMemo, type ReactNode } from 'react';
import { ContactShadows, Environment, Lightformer } from '@react-three/drei';
import { lowPower, usePalette } from './palette';

interface Props {
  /** height of the surface the objects stand on */
  floorY: number;
  /** tilt toward the viewer, so tops and the floor read */
  tilt?: number;
  /** width of the soft contact shade under the objects */
  shadowScale?: number;
  children: ReactNode;
}

/**
 * The shared photo studio for every 3D object: the card's own background,
 * reflections from light panels built in the scene (rendered once, nothing
 * downloaded), a warm key light that casts soft shadows, a cool rim, and a
 * floor that catches the shadow with contact shade beneath.
 */
export function Studio({ floorY, tilt = 0.14, shadowScale = 7, children }: Props) {
  const palette = usePalette();
  const light = useMemo(lowPower, []);
  const size = light ? 512 : 1024;

  return (
    <>
      <color attach="background" args={[palette.paper2]} />

      <Environment resolution={128} frames={1}>
        <Lightformer form="rect" intensity={2.4} color={palette.ink} position={[3, 4, 5]} scale={[4, 3, 1]} />
        <Lightformer form="rect" intensity={1.4} color={palette.muted} position={[-5, 1, -2]} scale={[1, 7, 1]} />
        <Lightformer form="ring" intensity={1.1} color={palette.heat[4]} position={[0, 6, 0]} scale={3} />
        <Lightformer form="rect" intensity={0.35} color={palette.heat[3]} position={[0, -5, 0]} scale={[10, 10, 1]} />
      </Environment>

      <ambientLight intensity={0.12} />
      <directionalLight
        castShadow
        position={[3.5, 6, 4.5]}
        intensity={2.4}
        color={palette.ink}
        shadow-mapSize={[size, size]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.03}
        shadow-camera-left={-4.5}
        shadow-camera-right={4.5}
        shadow-camera-top={4.5}
        shadow-camera-bottom={-4.5}
        shadow-camera-near={1}
        shadow-camera-far={20}
      />
      <directionalLight position={[-4, 2.5, -5]} intensity={1.3} color={palette.muted} />

      <group rotation={[tilt, 0, 0]}>
        {children}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, floorY, 0]} receiveShadow>
          <planeGeometry args={[16, 16]} />
          <shadowMaterial color={palette.heat[0]} opacity={0.45} />
        </mesh>
        <ContactShadows
          position={[0, floorY + 0.005, 0]}
          scale={shadowScale}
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
