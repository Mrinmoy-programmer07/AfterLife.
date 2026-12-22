import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { usePalette } from './palette';
import { Studio } from './Studio';
import {
  Brass, COIN_H, coinGeometry, easeIn, easeInOut, easeOut, Glass, lathe, lerp, seg, useLoop, useWood, Wood,
} from './materials';

const FLOOR = -1.7;
const COINS = 20; // the whole entitlement, as a stack of twenty coins
const GAP = COIN_H + 0.002;

// left: the glass measuring tube that fills as the share vests
const TUBE_X = -1.1;
const TUBE_BASE = FLOOR + 0.12;
const TUBE_H = 1.6;
const TUBE_TOP = TUBE_BASE + TUBE_H;
const LIP = TUBE_TOP + 0.3; // claimed coins clear the tube here before crossing
const FUNNEL_Y = TUBE_TOP + 0.85;
const SPOUT_Y = FUNNEL_Y + 0.55; // vesting coins drop from inside the funnel
// right: the heir's tray
const TRAY_X = 1.25;
const TRAY_BASE = FLOOR + 0.05;

const BASE: [number, number][] = [[0, 0], [0.55, 0], [0.57, 0.03], [0.57, 0.09], [0.52, 0.12], [0, 0.12]];
const TRAY: [number, number][] = [[0, 0], [0.66, 0], [0.7, 0.03], [0.74, 0.13], [0.7, 0.13], [0.66, 0.05], [0, 0.05]];
const FUNNEL: [number, number][] = [[0.12, 0], [0.15, 0], [0.5, 0.42], [0.54, 0.46], [0.5, 0.46], [0.12, 0.04]];

const tubeSlot = (k: number) => TUBE_BASE + COIN_H / 2 + k * GAP;
const traySlot = (k: number) => TRAY_BASE + COIN_H / 2 + k * GAP;
/** a stack is never perfectly straight */
const wobble = (k: number) => (Math.sin(k * 12.9898) * 43758.5453) % 1 * 0.03;

// the demo: ten coins vest, are claimed one by one, and are carried off
const PERIOD = 10;
const STILL = 4.8; // reduced motion: ten vested coins waiting in the tube
const DEMO_COINS = 10;
const FALL = 0.4;
const VEST_EVERY = 0.45;
const CLAIM_AT = 5.0;
const HOP_EVERY = 0.3;
const HOP = 0.6;
const CARRY = [8.6, 9.6] as const;

interface Props {
  /** vested share of the entitlement, 0..1 */
  vested: number;
  /** claimed share of the entitlement, 0..1 */
  claimed: number;
  /** vesting is under way: a coin drops into the tube now and then */
  flowing?: boolean;
  /** loop the story instead of showing data */
  demo?: boolean;
}

/**
 * The beneficiary's view: vested coins drop through a brass funnel into a
 * glass measuring tube; claiming hops them across into the heir's tray.
 * In data mode the tube holds what has vested and not been claimed, and
 * the tray what has been claimed, out of twenty coins for the whole share.
 */
export function HeirClaim({ vested, claimed, flowing = false, demo = false }: Props) {
  const palette = usePalette();
  const wood = useWood();
  const t = useLoop(PERIOD, demo ? STILL : 1.2);

  const geo = useMemo(() => ({
    coin: coinGeometry(),
    base: lathe(BASE, 64),
    tray: lathe(TRAY, 64),
    funnel: lathe(FUNNEL, 64),
  }), []);
  useEffect(() => () => Object.values(geo).forEach((g) => g.dispose()), [geo]);

  const coins = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const count = COINS * 2 + 1;

  const v = Math.max(0, Math.min(1, vested));
  const c = Math.max(0, Math.min(v, claimed));
  const inTube = Math.round(v * COINS) - Math.round(c * COINS);
  const inTray = Math.round(c * COINS);

  useFrame(() => {
    const mesh = coins.current;
    if (!mesh) return;
    const now = t.current;
    let i = 0;
    const place = (x: number, y: number, z: number, spin = 0, scale = 1) => {
      dummy.position.set(x, y, z);
      dummy.rotation.set(spin, 0, 0);
      dummy.scale.setScalar(scale);
      dummy.updateMatrix();
      mesh.setMatrixAt(i++, dummy.matrix);
    };

    if (demo) {
      for (let k = 0; k < DEMO_COINS; k++) {
        const fallAt = k * VEST_EVERY;
        const hopAt = CLAIM_AT + (DEMO_COINS - 1 - k) * HOP_EVERY; // the top coin leaves first
        const j = DEMO_COINS - 1 - k; // its place in the tray
        if (now < fallAt) {
          place(0, 0, 0, 0, 0);
        } else if (now < fallAt + FALL) {
          const p = easeIn(seg(now, fallAt, fallAt + FALL));
          place(TUBE_X + wobble(k), lerp(SPOUT_Y, tubeSlot(k), p), 0);
        } else if (now < hopAt) {
          place(TUBE_X + wobble(k), tubeSlot(k), 0);
        } else if (now < hopAt + HOP) {
          const p = seg(now, hopAt, hopAt + HOP);
          if (p < 0.35) {
            // straight up and out of the tube
            place(TUBE_X, lerp(tubeSlot(k), LIP, easeOut(p / 0.35)), 0);
          } else {
            // across to the tray, turning over once on the way
            const q = (p - 0.35) / 0.65;
            const x = lerp(TUBE_X, TRAY_X + wobble(j + 7), easeInOut(q));
            const y = lerp(LIP, traySlot(j), easeInOut(q)) + Math.sin(Math.PI * q) * 0.5;
            place(x, y, 0, q * Math.PI * 2);
          }
        } else {
          // in the tray, until the heir carries the lot away
          const away = seg(now, CARRY[0] + j * 0.03, CARRY[1]);
          place(TRAY_X + wobble(j + 7), traySlot(j) + easeIn(away) * 1.6, 0, 0, 1 - easeIn(away));
        }
      }
    } else {
      for (let k = 0; k < inTube; k++) place(TUBE_X + wobble(k), tubeSlot(k), 0);
      for (let k = 0; k < inTray; k++) place(TRAY_X + wobble(k + 7), traySlot(k), 0);
      if (flowing && inTube < COINS) {
        // one coin falls every 1.6s and joins the top of the stack
        const p = seg(now % 1.6, 0, FALL + 0.15);
        if (p < 1) place(TUBE_X, lerp(SPOUT_Y, tubeSlot(inTube), easeIn(p)), 0);
      }
    }
    while (i < count) place(0, 0, 0, 0, 0);
    mesh.instanceMatrix.needsUpdate = true;
  });

  // brass rings on the glass at each quarter of the whole share
  const marks = [0.25, 0.5, 0.75, 1].map((f) => TUBE_BASE + f * COINS * GAP);

  return (
    <Studio floorY={FLOOR} tilt={0.3}>
      {/* the measuring tube: wooden foot, glass, quarter marks, funnel above */}
      <mesh geometry={geo.base} position={[TUBE_X, FLOOR, 0]} castShadow receiveShadow>
        <Wood map={wood.rings} />
      </mesh>
      <mesh position={[TUBE_X, TUBE_BASE + TUBE_H / 2, 0]} renderOrder={2}>
        <cylinderGeometry args={[0.4, 0.4, TUBE_H, 48, 1, true]} />
        <Glass />
      </mesh>
      {marks.map((y) => (
        <mesh key={y} position={[TUBE_X, y, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.405, 0.008, 8, 64]} />
          <Brass />
        </mesh>
      ))}
      <mesh geometry={geo.funnel} position={[TUBE_X, FUNNEL_Y, 0]} castShadow>
        <Brass side={THREE.DoubleSide} />
      </mesh>

      {/* the heir's tray */}
      <mesh geometry={geo.tray} position={[TRAY_X, FLOOR, 0]} castShadow receiveShadow>
        <Wood map={wood.rings} />
      </mesh>

      {/* every coin in one draw */}
      <instancedMesh ref={coins} args={[geo.coin, undefined, count]} castShadow receiveShadow frustumCulled={false}>
        <meshStandardMaterial color={palette.brass} metalness={1} roughness={0.28} envMapIntensity={1.3} />
      </instancedMesh>
    </Studio>
  );
}
