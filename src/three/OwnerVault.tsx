import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { RoundedBox } from '@react-three/drei';
import { usePalette } from './palette';
import { Studio } from './Studio';
import {
  Brass, clamp01, coinGeometry, easeIn, easeInOut, easeOut, seg, Shadowed, useLoop, useWood, Wood,
} from './materials';

// the strongbox: wood body on brass feet, banded in brass, a dial on its face
const FLOOR = -1.86;
const BODY = { w: 2.4, h: 2.0, d: 2.0, y: -0.7 };
const TOP = BODY.y + BODY.h / 2; // 0.3
const FRONT = BODY.d / 2; // 1.0
const DIAL_Y = BODY.y;
const TICKS = 36;
const TICK_R = 0.5;
const COINS = 3;
const DROP_FROM = 3.2;

// one round of the owner's life with a vault, in seconds
const PERIOD = 10;
const STILL = 5.6; // reduced motion: the dial two thirds lit, running warm
const RUN = [0.8, 8.0] as const; // the clock: ticks light as time passes
const CHECK_IN = 8.0; // the owner proves life

/**
 * The owner's view: XLM drops into the strongbox, the ticks round its dial
 * light up and heat as time passes without a word from the owner, then a
 * check-in turns the dial, flashes, sends a pulse across the floor and
 * puts the clock back to zero.
 */
export function OwnerVault() {
  const palette = usePalette();
  const wood = useWood();
  const t = useLoop(PERIOD, STILL);
  const coinGeo = useMemo(coinGeometry, []);
  useEffect(() => () => coinGeo.dispose(), [coinGeo]);

  const coins = useRef<(THREE.Mesh | null)[]>([]);
  const ticks = useRef<(THREE.MeshStandardMaterial | null)[]>([]);
  const handle = useRef<THREE.Group>(null);
  const pulse = useRef<THREE.Mesh>(null);
  const pulseMat = useRef<THREE.MeshBasicMaterial>(null);
  const glow = useRef<THREE.PointLight>(null);

  useFrame(() => {
    const now = t.current;

    // deposits: three coins fall edge-on into the slot and are gone
    coins.current.forEach((m, i) => {
      if (!m) return;
      const p = seg(now, 0.2 + i * 0.5, 0.75 + i * 0.5);
      m.visible = p > 0 && p < 1;
      m.position.y = DROP_FROM - (DROP_FROM - TOP) * easeIn(p);
      m.rotation.z = (1 - p) * 0.25 * (i % 2 ? 1 : -1);
    });

    // the clock: progress runs up, and the check-in sweeps it back
    const p = seg(now, RUN[0], RUN[1]) * (1 - seg(now, CHECK_IN, CHECK_IN + 0.45));
    const heat = palette.heat[Math.min(6, 2 + Math.round(p * 4))];
    const lit = p * TICKS;
    ticks.current.forEach((mat, i) => {
      if (!mat) return;
      const on = clamp01(lit - i);
      mat.emissive.copy(heat);
      mat.emissiveIntensity = on * 1.8;
    });

    // check-in: the owner turns the dial a full turn
    if (handle.current) handle.current.rotation.z = -easeInOut(seg(now, CHECK_IN, CHECK_IN + 0.7)) * Math.PI * 2;

    // a heartbeat pulse rolls out across the floor
    const beat = seg(now, CHECK_IN, CHECK_IN + 1.6);
    if (pulse.current && pulseMat.current) {
      pulse.current.visible = beat > 0 && beat < 1;
      pulse.current.scale.setScalar(1 + easeOut(beat) * 2.2);
      pulseMat.current.opacity = (1 - beat) * 0.8;
    }

    // the dial glows with the heat, and flashes at the check-in
    if (glow.current) {
      const flash = now >= CHECK_IN ? 1 - seg(now, CHECK_IN, CHECK_IN + 0.8) : 0;
      glow.current.color.copy(flash > 0 ? palette.heat[5] : heat);
      glow.current.intensity = p * 1.6 + flash * 7;
    }
  });

  return (
    <Studio floorY={FLOOR} tilt={0.3}>
      <pointLight ref={glow} position={[0, DIAL_Y, FRONT + 0.7]} distance={4.5} decay={2} />

      {/* body, bands and feet */}
      <RoundedBox args={[BODY.w, BODY.h, BODY.d]} radius={0.1} smoothness={4} position={[0, BODY.y, 0]} castShadow receiveShadow>
        <Wood map={wood.rings} />
      </RoundedBox>
      {[BODY.y - 0.82, BODY.y + 0.82].map((y) => (
        <mesh key={y} position={[0, y, 0]} castShadow receiveShadow>
          <boxGeometry args={[BODY.w + 0.05, 0.12, BODY.d + 0.05]} />
          <Brass />
        </mesh>
      ))}
      {[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, z]) => (
        <mesh key={`${x}${z}`} position={[x * 1.02, FLOOR + 0.08, z * 0.84]} castShadow>
          <sphereGeometry args={[0.08, 20, 14]} />
          <Brass />
        </mesh>
      ))}

      {/* the coin slot on top */}
      <mesh position={[0, TOP + 0.02, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.0, 0.04, 0.44]} />
        <Brass />
      </mesh>
      <mesh position={[0, TOP + 0.03, 0]}>
        <boxGeometry args={[0.64, 0.03, 0.09]} />
        <Shadowed />
      </mesh>
      {Array.from({ length: COINS }, (_, i) => (
        <mesh
          key={i}
          ref={(m) => { coins.current[i] = m; }}
          geometry={coinGeo}
          rotation={[Math.PI / 2, 0, 0]}
          position={[0, DROP_FROM, 0]}
          visible={false}
          castShadow
        >
          <Brass />
        </mesh>
      ))}

      {/* the dial: a brass plate, a ring of ticks, and a spoked handle */}
      <group position={[0, DIAL_Y, FRONT]}>
        <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.03]} castShadow receiveShadow>
          <cylinderGeometry args={[0.66, 0.66, 0.06, 64]} />
          <Brass />
        </mesh>
        <mesh position={[0, 0, 0.065]}>
          <torusGeometry args={[0.64, 0.025, 12, 64]} />
          <Brass />
        </mesh>
        {Array.from({ length: TICKS }, (_, i) => {
          const a = Math.PI / 2 - (i / TICKS) * Math.PI * 2; // clockwise from twelve
          return (
            <mesh key={i} position={[Math.cos(a) * TICK_R, Math.sin(a) * TICK_R, 0.07]} rotation={[0, 0, a - Math.PI / 2]}>
              <boxGeometry args={[0.035, i % 3 === 0 ? 0.13 : 0.08, 0.02]} />
              <meshStandardMaterial
                ref={(m) => { ticks.current[i] = m; }}
                color={palette.paper3} roughness={0.5} metalness={0.2}
              />
            </mesh>
          );
        })}
        <group ref={handle} position={[0, 0, 0.1]}>
          <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
            <cylinderGeometry args={[0.14, 0.16, 0.12, 32]} />
            <Brass />
          </mesh>
          {[0, 1, 2].map((i) => {
            const a = Math.PI / 2 + (i / 3) * Math.PI * 2;
            return (
              <group key={i} rotation={[0, 0, a]}>
                <mesh position={[0, 0.25, 0.04]} castShadow>
                  <cylinderGeometry args={[0.022, 0.022, 0.32, 12]} />
                  <Brass />
                </mesh>
                <mesh position={[0, 0.42, 0.04]} castShadow>
                  <sphereGeometry args={[0.045, 16, 12]} />
                  <Brass />
                </mesh>
              </group>
            );
          })}
        </group>
      </group>

      {/* the check-in's pulse, flat on the floor */}
      <mesh ref={pulse} rotation={[-Math.PI / 2, 0, 0]} position={[0, FLOOR + 0.01, 0]} visible={false}>
        <torusGeometry args={[1.7, 0.025, 8, 128]} />
        <meshBasicMaterial ref={pulseMat} color={palette.heat[4]} transparent toneMapped={false} depthWrite={false} />
      </mesh>
    </Studio>
  );
}
