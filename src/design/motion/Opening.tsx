import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { FLOWER_AT, KEYHOLE, KEYHOLE_AT, KEYHOLE_EYE, PETAL, RING, STAMEN, TURNS } from '../brand/mark';
import { petalAir, type Air } from './petalAir';
import '@/styles/opening.css';

/**
 * The opening scene, once a session, over the home page:
 *
 *   1. a lamp comes up on petals drifting in the dark, and one falls out of them
 *   2. it lands and springs open into five: the AfterLife blossom, a ring brushed round it
 *   3. the flower turns one petal's width, like the dial of a lock, and the keyhole lights
 *   4. we go through the keyhole, petals blowing past, into the painting, as its sun rises and
 *      its name is brushed on
 *
 * One lamp stands above and to the left: shadows fall away from it and each petal's shade
 * follows the way it faces, so the light holds still while the flower turns. Once the lock
 * opens, the keyhole lights the flower from its heart. What opens, turns or lands is on a
 * spring; the timeline only says when. The loose petals are petalAir.ts.
 *
 * The keyhole is a real hole in the dark, so what shines through it is the page itself. The
 * hero holds its own entrance (html[data-opening="shut"], opening.css) until we are nearly through.
 * Any click, key, wheel or touch goes straight in. It never plays under reduced motion, on
 * another page or on a link to a section; /?opening plays it again.
 */
const SEEN = 'afterlife:opened';
const BASE = 0.8; // the mark's size in the 100-unit view
const DARK = 'M-3000 -3000H3000V3000H-3000Z';

function shouldPlay() {
  const { pathname, search, hash } = window.location;
  if (pathname !== '/' || hash) return false;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
  if (new URLSearchParams(search).has('opening')) return true;
  try { return !sessionStorage.getItem(SEEN); } catch { return false; }
}

/** A damped spring: `to` is where it wants to be, `k` its stiffness, `z` its damping (1 = no overshoot). */
function spring(x: number, k: number, z: number) {
  return {
    x, v: 0, to: x,
    step(dt: number) {
      this.v += ((this.to - this.x) * k - this.v * 2 * z * Math.sqrt(k)) * dt;
      this.x += this.v * dt;
    },
  };
}
const STEP = 1 / 120;
const LAMP = (-122 * Math.PI) / 180; // the way to the lamp from the flower
const SHADOW = { x: 0.53, y: 0.85 }; // and the way shadows fall

const wait = (ms: number) => new Promise<void>((done) => { setTimeout(done, ms); });

/** Resolves once the page behind has drawn its <main>. */
async function pageDrawn() {
  while (!document.querySelector('#main')) await wait(50);
}

export function Opening({ preload }: { preload: () => Promise<unknown> | undefined }) {
  const [on, setOn] = useState(shouldPlay);
  if (!on) return null;
  return <Scene preload={preload} onDone={() => setOn(false)} />;
}

function Scene({ preload, onDone }: { preload: () => Promise<unknown> | undefined; onDone: () => void }) {
  const root = useRef<HTMLDivElement>(null);
  const air = useRef<HTMLCanvasElement>(null);
  const skip = useRef<() => void>(() => {});
  const done = useRef(onDone);
  done.current = onDone;

  // before the hero mounts, so its entrance is held from its first frame
  useLayoutEffect(() => {
    document.documentElement.dataset.opening = 'shut';
    return () => { delete document.documentElement.dataset.opening; };
  }, []);

  useEffect(() => {
    try { sessionStorage.setItem(SEEN, '1'); } catch { /* private mode: it plays again next time */ }
    const el = root.current!;
    const one = (name: string) => el.querySelector<SVGElement>(`[data-o="${name}"]`)!;
    const all = (name: string) => Array.from(el.querySelectorAll<SVGElement>(`[data-o="${name}"]`));
    const camera = one('camera'), ring = one('ring'), brush = one('brush'), heart = one('heart'), plug = one('plug'), wall = one('wall');
    const lamp = one('lamp'), pool = one('pool'), halo = one('halo'), ringShade = one('ring-shade');
    const petals = all('petal'), shades = all('shade'), dark = all('dark'), warm = all('warm'), stamens = all('stamen');
    const loose = petalAir(air.current!);
    const passing = [
      ...[lamp, pool, one('ring-group'), ...shades, ...all('vein'), ...all('stamen-shade')].map((node) => ({ node, at: 3.4 })),
      ...[halo, ...dark, ...warm].map((node) => ({ node, at: 6 })),
      ...[...petals, ...stamens].map((node) => ({ node, at: 20 })),
    ];

    // the timeline moves these numbers, and lets the springs go
    const s = { lamp: 0, fall: 0, ring: 0, light: 0, open: 0, fly: 0 };
    const fan = TURNS.map((_, i) => spring(0, 150 - i * 17, 0.62));
    const dial = spring(0, 130, 0.5);
    const wake = spring(0, 60, 0.42); // the stamens, trailing the flower they stand in
    const bud = spring(0, 190, 0.5);
    const press = spring(1, 260, 0.34); // the give of the flower when something lands on it
    const springs = [...fan, dial, wake, bud, press];
    const wind: Air = { lamp: 0, glow: 0, swirl: 0, burst: 0, zoom: 1, fly: 0 };
    const lit = gsap.utils.interpolate('#1e0903', '#fff1d6');
    let opened = false;
    let far = 40;
    const measure = () => {
      const unit = Math.min(window.innerWidth, window.innerHeight) / 100;
      far = (Math.hypot(window.innerWidth, window.innerHeight) / 2 / (KEYHOLE_EYE.r * BASE * unit)) * 1.06;
    };
    const set = (node: SVGElement, transform: string) => node.setAttribute('transform', transform);

    const draw = () => {
      const up = 1 - s.fall;
      // the first petal: swings like a pendulum losing its swing, banks into each turn, and is
      // nearer to us, so larger, the higher it is
      const swing = up * 8.2;
      const reach = 19 * Math.sqrt(up);
      const bank = Math.cos(swing) * 62 * Math.min(1, up * 2.2);
      const roll = 1 - 0.62 * Math.min(1, up * 3) * Math.abs(Math.sin(swing * 0.8));
      const near = 1 + up * 0.7;
      const falling = `translate(${Math.sin(swing) * reach} ${up * -86}) rotate(${bank} 0 -14) translate(0 -14) scale(${near * roll} ${near}) translate(0 14)`;
      const out = opened;
      petals.forEach((p, i) => {
        // a petal bends back against the turn, the later ones more
        const turn = dial.x + fan[i].x - dial.v * 0.012 * (1 + i * 0.12);
        const open = i === 0 || out;
        p.style.visibility = shades[i].style.visibility = open ? 'visible' : 'hidden';
        if (!open) return;
        const place = i === 0 && up > 0 ? falling : `rotate(${turn}) scale(${press.x})`;
        set(p, place);
        // the higher above the wall, the further off and fainter its shadow
        const lift = i === 0 ? 1.5 + up * 26 : 1.5;
        set(shades[i], `translate(${SHADOW.x * lift} ${SHADOW.y * lift}) ${place}`);
        shades[i].style.opacity = String(0.5 * s.lamp * (1 - up * 0.8) * (1 - s.fly));
        const faces = ((i === 0 && up > 0 ? bank : turn) - 90) * (Math.PI / 180);
        dark[i].style.opacity = String((0.5 - 0.5 * Math.cos(faces - LAMP)) * 0.42 * (1 - s.light * 0.8));
        warm[i].style.opacity = String(s.light);
      });
      stamens.forEach((p, i) => set(p, `rotate(${TURNS[i] + wake.x}) scale(${Math.max(0, bud.x)})`));
      set(heart, `scale(${Math.max(0, bud.x)})`);
      ring.style.visibility = ringShade.style.visibility = s.ring > 0 ? 'visible' : 'hidden';
      brush.setAttribute('stroke-dashoffset', String(1 - s.ring));
      lamp.style.opacity = String(s.lamp);
      pool.style.opacity = String(s.lamp * Math.min(1, Math.max(0, bud.x)) * (1 - s.fly));
      halo.style.opacity = String(s.light * (1 - s.open * 0.8));
      plug.style.fill = lit(s.light);
      plug.style.opacity = String(Math.min(1, Math.max(0, bud.x)) * (1 - s.open));
      // equal steps of the exponent look like equal speed
      const zoom = Math.pow(far, s.fly);
      set(camera, `scale(${BASE * zoom})`);
      // what the camera has passed, or is too close to show its shading, is no longer drawn
      for (const n of passing) n.node.style.display = zoom > n.at ? 'none' : '';
      wind.zoom = zoom; wind.fly = s.fly; wind.lamp = s.lamp; wind.glow = s.light;
      loose.draw(wind);
    };

    let owed = 0;
    const frame = (_: number, ms: number) => {
      owed = Math.min(owed + ms / 1000, 0.05); // a long hitch is let go, not caught up
      while (owed >= STEP) {
        owed -= STEP;
        wake.to = dial.x;
        for (const q of springs) q.step(STEP);
        wind.swirl = dial.v / 420;
        wind.burst *= 1 - 1.6 * STEP;
        loose.step(STEP, wind);
      }
      draw();
    };

    const enter = () => { document.documentElement.dataset.opening = 'open'; };
    let over = false;
    const finish = () => { if (!over) { over = true; done.current(); } };

    measure();
    draw();
    const tl = gsap.timeline({ paused: true, onComplete: finish });
    tl.to(s, { lamp: 1, duration: 1.1, ease: 'sine.inOut' }, 0)
      .to(s, { fall: 1, duration: 1.55, ease: 'sine.out' }, 0.2)
      // it lands: the flower gives under it, the other four spring out from behind it
      .add(() => { opened = true; press.v = -3.2; wind.burst = 0.35; fan.forEach((q, i) => { q.to = TURNS[i]; }); }, 1.7)
      .add(() => { bud.to = 1; }, 1.92)
      .to(s, { ring: 1, duration: 0.8, ease: 'power2.inOut' }, 1.85)
      // the hole is cut behind the inked keyhole while all is still: cutting it costs a frame or
      // two, which would show once we are moving
      .add(() => { wall.setAttribute('clip-path', 'url(#opening-hole)'); }, 2.7)
      .addPause(2.75, () => { ready.then(() => { if (!over) tl.play(); }); })
      .addLabel('lock', 2.76)
      // wound back a little, then let go
      .add(() => { dial.to = -11; }, 'lock')
      .add(() => { dial.to = 72; }, 'lock+=0.2')
      .to(s, { light: 1, duration: 0.3, ease: 'power2.out' }, 'lock+=0.58')
      .add(() => { wind.burst = 1; press.v = 1.6; }, 'lock+=0.6')
      .to(s, { fly: 1, duration: 1.2, ease: 'power2.in' }, 'lock+=0.9')
      .to(s, { open: 1, duration: 0.4, ease: 'power1.inOut' }, 'lock+=1.36')
      .add(enter, 'lock+=1.62');
    gsap.ticker.add(frame);

    // the page's code is fetched in the dark, so that work does not make the petal stutter; a
    // slow line sees the petal fall anyway, and the lock waits for the page to be there
    const code = Promise.resolve(preload()).catch(() => undefined);
    const ready = Promise.race([code.then(pageDrawn), wait(8000)]);
    let live = true;
    Promise.race([code.then(pageDrawn).then(() => wait(80)), wait(900)]).then(() => { if (live && !over) tl.play(); });

    let leaving: gsap.core.Tween | null = null;
    skip.current = () => {
      if (leaving || over) return;
      tl.pause();
      enter();
      leaving = gsap.to(el, { opacity: 0, duration: 0.28, ease: 'power1.out', onComplete: finish });
    };
    const go = () => skip.current();
    const onKey = (e: KeyboardEvent) => {
      if (['Shift', 'Control', 'Alt', 'Meta'].includes(e.key)) return;
      go();
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('wheel', go, { passive: true });
    window.addEventListener('touchmove', go, { passive: true });
    const onResize = () => { measure(); loose.resize(); };
    window.addEventListener('resize', onResize);
    return () => {
      live = false;
      tl.kill();
      gsap.ticker.remove(frame);
      leaving?.kill();
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('wheel', go);
      window.removeEventListener('touchmove', go);
      window.removeEventListener('resize', onResize);
    };
    // plays once, from mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onSkip = useCallback(() => skip.current(), []);

  return (
    <div ref={root} className="opening" onClick={onSkip}>
      <svg className="opening__view" viewBox="-50 -50 100 100" aria-hidden="true" focusable="false">
        <defs>
          <radialGradient id="opening-lamp" gradientUnits="userSpaceOnUse" cx="24" cy="16" r="74">
            <stop offset="0" stopColor="#6b3013" /><stop offset=".38" stopColor="#47200d" stopOpacity=".85" /><stop offset="1" stopColor="#1e0903" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="opening-pool">
            <stop offset=".45" stopColor="#0d0301" stopOpacity=".7" /><stop offset="1" stopColor="#0d0301" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="opening-petal" gradientUnits="userSpaceOnUse" x1="0" y1="-4" x2="0" y2="-24">
            <stop offset="0" stopColor="#f08a4e" /><stop offset=".38" stopColor="#ffc593" /><stop offset="1" stopColor="#ffe9cf" />
          </linearGradient>
          <radialGradient id="opening-warm" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="24">
            <stop offset=".3" stopColor="#fff6e2" /><stop offset="1" stopColor="#fff1d6" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="opening-heart" cx=".36" cy=".28" r=".8">
            <stop offset="0" stopColor="#f4662c" /><stop offset=".5" stopColor="#dc3c08" /><stop offset="1" stopColor="#8f2306" />
          </radialGradient>
          <linearGradient id="opening-ring" x1=".2" y1="0" x2=".75" y2="1">
            <stop offset="0" stopColor="#f2571c" /><stop offset="1" stopColor="#a92a08" />
          </linearGradient>
          <radialGradient id="opening-halo" gradientUnits="userSpaceOnUse" cx={KEYHOLE_EYE.x} cy={KEYHOLE_EYE.y} r="44">
            <stop offset="0" stopColor="#ffe2b0" stopOpacity=".85" /><stop offset=".22" stopColor="#ff9c4a" stopOpacity=".42" /><stop offset=".6" stopColor="#f86506" stopOpacity=".13" /><stop offset="1" stopColor="#f86506" stopOpacity="0" />
          </radialGradient>
          <mask id="opening-brush" maskUnits="userSpaceOnUse" x="-4" y="-4" width="72" height="72">
            <circle data-o="brush" cx="32" cy="32" r="29.3" fill="none" stroke="#fff" strokeWidth="7" pathLength={1} strokeDasharray="1 1" strokeDashoffset="1" transform="rotate(-53 32 32)" />
          </mask>
          <clipPath id="opening-hole">
            <path d={DARK + KEYHOLE} clipRule="evenodd" transform={`${FLOWER_AT} ${KEYHOLE_AT}`} />
          </clipPath>
        </defs>
        <g data-o="camera" transform={`scale(${BASE})`}>
          <g transform={`translate(${-KEYHOLE_EYE.x} ${-KEYHOLE_EYE.y})`}>
            <g data-o="wall">
              <path d={DARK} fill="#1e0903" />
              <rect data-o="lamp" x="-60" y="-68" width="168" height="168" fill="url(#opening-lamp)" opacity="0" />
              <ellipse data-o="pool" cx="35.5" cy="37.5" rx="31" ry="30" fill="url(#opening-pool)" opacity="0" />
              <g data-o="ring-group" mask="url(#opening-brush)">
                <path data-o="ring-shade" className="opening__shade" d={RING} transform="translate(.9 1.45)" opacity=".5" />
                <path data-o="ring" d={RING} fill="url(#opening-ring)" />
              </g>
              <g transform={FLOWER_AT}>
                {TURNS.map((t) => <path key={t} data-o="shade" className="opening__shade" d={PETAL} />)}
                {TURNS.map((t) => (
                  <g key={t} data-o="petal">
                    <path className="opening__petal" d={PETAL} fill="url(#opening-petal)" />
                    <path data-o="vein" className="opening__vein" d="M0 -7C.5 -11 -.4 -15 0 -19M-1.4 -9C-2.8 -12 -4.4 -14.5 -4.9 -18M1.4 -9C2.9 -12 4.5 -14.5 5 -18" />
                    <path data-o="dark" className="opening__dark" d={PETAL} />
                    <path data-o="warm" d={PETAL} fill="url(#opening-warm)" />
                  </g>
                ))}
                {TURNS.map((t) => (
                  <g key={t} data-o="stamen">
                    <g data-o="stamen-shade" className="opening__shade" transform="translate(.35 .5)" opacity=".28"><path d={STAMEN} /><circle cy="-14.6" r="1.35" /></g>
                    <g className="opening__stamen"><path d={STAMEN} /><circle cy="-14.6" r="1.35" /></g>
                  </g>
                ))}
                <g data-o="heart">
                  <circle className="opening__shade" cx=".6" cy="1" r="8.4" opacity=".3" />
                  <circle r="8.2" fill="url(#opening-heart)" />
                  <path className="opening__lip" d={KEYHOLE} transform="translate(.28 -.35)" />
                </g>
              </g>
              <circle data-o="halo" cx={KEYHOLE_EYE.x} cy={KEYHOLE_EYE.y} r="44" fill="url(#opening-halo)" opacity="0" />
            </g>
            <g transform={FLOWER_AT}><path data-o="plug" className="opening__plug" d={KEYHOLE} transform={KEYHOLE_AT} /></g>
          </g>
        </g>
      </svg>
      <canvas ref={air} className="opening__air" aria-hidden="true" />
      <button type="button" className="opening__skip">Skip intro</button>
    </div>
  );
}
