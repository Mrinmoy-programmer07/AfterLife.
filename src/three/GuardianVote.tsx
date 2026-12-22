import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { RoundedBox } from '@react-three/drei';
import { usePalette } from './palette';
import { Studio } from './Studio';
import { Brass, clamp01, easeInOut, easeOut, Glass, lathe, seg, Shadowed, Steel, useLoop, useWood, Wood } from './materials';

const FLOOR = -1.7;
const PLINTH: [number, number][] = [
  [0, 0], [1.1, 0], [1.12, 0.04], [1.12, 0.12], [1.05, 0.16], [1.0, 0.16], [0.98, 0.22], [0.95, 0.32], [0, 0.32],
];
const PLINTH_TOP = FLOOR + 0.32;
const LOCK_SCALE = 1.5;
const LOCK_FRONT = PLINTH_TOP + 0.36 * LOCK_SCALE; // the beams aim at the keyhole
/** A turned post that carries a lantern. */
const POST: [number, number][] = [
  [0, 0], [0.2, 0], [0.2, 0.06], [0.12, 0.1], [0.08, 0.2], [0.06, 1.3], [0.1, 1.38], [0.1, 1.46], [0, 1.46],
];
const FLAME_Y = 1.7; // above the lantern's foot
const RING = 2.4;

// the demo: three guardians, two needed
const PERIOD = 9;
const STILL = 4.3; // reduced motion: one vote in, the lock still shut
const VOTE_AT = [3.0, 5.0];
const OPEN_AT = 5.7;
const RESET = [8.1, 8.8] as const;

interface Props {
  total: number;
  voted: number;
  required: number;
  /** loop the story (three guardians, two votes, the lock opens) instead of showing data */
  demo?: boolean;
}

/** Where each lantern stands: an arc behind the lock, wider for more guardians. */
function lanternSpots(n: number): THREE.Vector3[] {
  const spacing = n > 1 ? Math.min(0.75, 4.4 / (n - 1)) : 0;
  return Array.from({ length: n }, (_, i) => {
    const a = -Math.PI / 2 + (i - (n - 1) / 2) * spacing;
    return new THREE.Vector3(Math.cos(a) * RING, FLOOR, Math.sin(a) * RING);
  });
}

/**
 * The guardians' view: a padlock on a plinth, ringed by one lantern per
 * guardian. A guardian's vote lights their lantern and sends a beam to the
 * lock; at the majority the shackle springs open.
 */
export function GuardianVote({ total, voted, required, demo = false }: Props) {
  const palette = usePalette();
  const wood = useWood();
  const n = demo ? 3 : Math.max(0, Math.min(10, total));
  const need = demo ? 2 : required;
  const t = useLoop(PERIOD, demo ? STILL : 0);

  const geo = useMemo(() => ({ plinth: lathe(PLINTH, 64), post: lathe(POST, 24) }), []);
  useEffect(() => () => { geo.plinth.dispose(); geo.post.dispose(); }, [geo]);
  const spots = useMemo(() => lanternSpots(n), [n]);
  const beams = useMemo(() => {
    const target = new THREE.Vector3(0, LOCK_FRONT, 0.4);
    return spots.map((s) => {
      const from = new THREE.Vector3(s.x, s.y + FLAME_Y, s.z);
      const dir = target.clone().sub(from);
      const len = dir.length();
      dir.normalize();
      const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
      return { from, dir, len, q };
    });
  }, [spots]);

  const flames = useRef<(THREE.MeshStandardMaterial | null)[]>([]);
  const lights = useRef<(THREE.PointLight | null)[]>([]);
  const beamMeshes = useRef<(THREE.Mesh | null)[]>([]);
  const beamMats = useRef<(THREE.MeshBasicMaterial | null)[]>([]);
  const shackle = useRef<THREE.Group>(null);
  const body = useRef<THREE.MeshStandardMaterial>(null);
  const flash = useRef<THREE.PointLight>(null);
  const withLights = n <= 4; // a light per lantern, while that stays cheap

  useFrame((state) => {
    const now = t.current;
    const fade = demo ? 1 - seg(now, RESET[0], RESET[1]) : 1;
    const flicker = 0.92 + 0.08 * Math.sin(state.clock.elapsedTime * 13.0);

    for (let i = 0; i < n; i++) {
      const on = demo
        ? (i < VOTE_AT.length ? seg(now, VOTE_AT[i], VOTE_AT[i] + 0.6) : 0) * fade
        : i < voted ? 1 : 0;
      const f = flames.current[i];
      if (f) {
        f.emissiveIntensity = 0.05 + on * 2.6 * flicker;
        f.color.copy(on > 0.05 ? palette.heat[5] : palette.paper3);
      }
      const l = lights.current[i];
      if (l) l.intensity = on * 2.2 * flicker;
      const b = beamMeshes.current[i];
      const bm = beamMats.current[i];
      const beam = beams[i];
      if (b && bm && beam) {
        const reach = easeOut(on);
        b.visible = reach > 0.01;
        b.scale.set(1, beam.len * reach, 1);
        b.position.copy(beam.from).addScaledVector(beam.dir, (beam.len * reach) / 2);
        bm.opacity = 0.55 * on;
      }
    }

    // the lock: lift the shackle, then swing it open on its left leg
    const open = demo
      ? seg(now, OPEN_AT, OPEN_AT + 0.6) * fade
      : n > 0 && voted >= need ? 1 : 0;
    if (shackle.current) {
      shackle.current.position.y = 0.72 + 0.22 * easeOut(clamp01(open * 2));
      shackle.current.rotation.y = easeInOut(clamp01(open * 2 - 1)) * (Math.PI / 2);
    }
    if (body.current) {
      body.current.emissive.copy(palette.heat[4]);
      body.current.emissiveIntensity = open * 0.18;
    }
    if (flash.current) {
      const burst = demo && now >= OPEN_AT ? 1 - seg(now, OPEN_AT, OPEN_AT + 0.9) : 0;
      flash.current.intensity = burst * 9 + open * 1.2;
    }
  });

  return (
    <Studio floorY={FLOOR} tilt={0.3}>
      {/* plinth */}
      <mesh geometry={geo.plinth} position={[0, FLOOR, 0]} castShadow receiveShadow>
        <Wood map={wood.rings} />
      </mesh>

      {/* padlock: brass body, keyhole, steel shackle on a pivot at its left leg */}
      <group position={[0, PLINTH_TOP, 0]} scale={LOCK_SCALE}>
        <RoundedBox args={[0.9, 0.72, 0.42]} radius={0.08} smoothness={4} position={[0, 0.36, 0]} castShadow receiveShadow>
          <meshStandardMaterial ref={body} color={palette.brass} metalness={1} roughness={0.3} envMapIntensity={1.2} />
        </RoundedBox>
        <mesh position={[0, 0.42, 0.212]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.065, 0.065, 0.02, 24]} />
          <Shadowed />
        </mesh>
        <mesh position={[0, 0.32, 0.212]}>
          <boxGeometry args={[0.05, 0.14, 0.02]} />
          <Shadowed />
        </mesh>
        <group ref={shackle} position={[-0.28, 0.72, 0]}>
          <mesh position={[0, 0.14, 0]} castShadow>
            <cylinderGeometry args={[0.065, 0.065, 0.28, 20]} />
            <Steel />
          </mesh>
          <mesh position={[0.56, 0.09, 0]} castShadow>
            <cylinderGeometry args={[0.065, 0.065, 0.38, 20]} />
            <Steel />
          </mesh>
          <mesh position={[0.28, 0.28, 0]} castShadow>
            <torusGeometry args={[0.28, 0.065, 16, 48, Math.PI]} />
            <Steel />
          </mesh>
        </group>
      </group>
      <pointLight ref={flash} position={[0, LOCK_FRONT, 1.2]} distance={5} decay={2} color={palette.heat[5]} intensity={0} />

      {/* one lantern per guardian */}
      {spots.map((s, i) => (
        <group key={i} position={s}>
          <mesh geometry={geo.post} castShadow receiveShadow>
            <Wood map={wood.along} />
          </mesh>
          <mesh position={[0, 1.5, 0]} castShadow>
            <cylinderGeometry args={[0.17, 0.17, 0.05, 24]} />
            <Brass />
          </mesh>
          <mesh position={[0, FLAME_Y, 0]}>
            <cylinderGeometry args={[0.13, 0.13, 0.36, 24, 1, true]} />
            <Glass />
          </mesh>
          <mesh position={[0, FLAME_Y, 0]}>
            <sphereGeometry args={[0.07, 16, 12]} />
            <meshStandardMaterial
              ref={(m) => { flames.current[i] = m; }}
              color={palette.paper3} emissive={palette.heat[4]} emissiveIntensity={0.05} toneMapped={false}
            />
          </mesh>
          <mesh position={[0, 1.95, 0]} castShadow>
            <coneGeometry args={[0.19, 0.16, 24]} />
            <Brass />
          </mesh>
          <mesh position={[0, 2.06, 0]}>
            <torusGeometry args={[0.04, 0.012, 8, 20]} />
            <Brass />
          </mesh>
          {withLights && (
            <pointLight
              ref={(l) => { lights.current[i] = l; }}
              position={[0, FLAME_Y, 0]} distance={3.5} decay={2} color={palette.heat[4]} intensity={0}
            />
          )}
        </group>
      ))}

      {/* the vote beams, from flame to keyhole */}
      {beams.map((b, i) => (
        <mesh key={i} ref={(m) => { beamMeshes.current[i] = m; }} quaternion={b.q} visible={false}>
          <cylinderGeometry args={[0.016, 0.016, 1, 8]} />
          <meshBasicMaterial
            ref={(m) => { beamMats.current[i] = m; }}
            color={palette.heat[4]} transparent opacity={0} toneMapped={false} depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </mesh>
      ))}
    </Studio>
  );
}
