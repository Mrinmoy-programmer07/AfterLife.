import { useEffect, useMemo, useRef, useState, type CSSProperties, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import { seeded } from '../seeded';

/**
 * Mist where one scene meets the next, the way a picture scroll joins its scenes with bands of
 * cloud: the foot of each scene dissolves into a soft bank of mist and the next scene rises out
 * of it, so a page reads as one long painting instead of pictures laid end to end.
 *
 * Each scene names the colour at its top and bottom edge (--edge-top, --edge-bottom; seams.css
 * gives them from its ground, and a scene that stands on dark ground says so). Where two scenes
 * meet, the mist runs from the one colour through their mix, warmed, to the other. How deep it
 * reaches into each scene is set by the words nearest the seam, so it never dims a line of text;
 * its far edge rolls in soft lumps and drifts slowly sideways. It lies over each scene's art and
 * under its words (z-index 5; words sit at 6). Scenery only.
 */

type Side = 'top' | 'bottom';
interface Half { host: HTMLElement; side: Side; a: string; b: string; depth: number; seed: number }

const MAX_DEPTH = 200;
const MIN_DEPTH = 36;
/** Space kept between the mist's faint far edge and the nearest line of text. */
const BREATH = 20;

const f = (n: number) => n.toFixed(1);

/**
 * One tile of mist as an alpha mask: solid along the seam, thinning away from it, its far edge
 * rolling in lumps that repeat exactly, so the tile can slide forever without a join.
 */
function mistMask(seed: number, side: Side) {
  const r = seeded(seed);
  const waves = [2, 3, 5, 8].map((k) => ({ k, a: ((0.45 + r() * 0.55) * 30) / Math.sqrt(k), p: r() * Math.PI * 2 }));
  const y = (x: number) => 62 + waves.reduce((s, w) => s + w.a * Math.sin((2 * Math.PI * w.k * x) / 1200 + w.p), 0);
  let d = `M-1200 ${f(y(-1200))}`;
  for (let x = -1180; x <= 2400; x += 20) d += `L${x} ${f(y(x))}`;
  d += 'L2400 280L-1200 280Z';
  const flip = side === 'top' ? ' transform="matrix(1 0 0 -1 0 200)"' : '';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 200" preserveAspectRatio="none">`
    + `<defs><linearGradient id="g" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="200"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".45" stop-color="#fff" stop-opacity=".5"/><stop offset=".9" stop-color="#fff"/></linearGradient>`
    + `<filter id="b" x="-5%" y="-40%" width="110%" height="180%"><feGaussianBlur stdDeviation="16 9"/></filter></defs>`
    + `<g${flip}><path d="${d}" fill="url(#g)" filter="url(#b)"/></g></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

/**
 * The box a line of text is carried in: the scene, or a stage pinned inside it, which rides the
 * whole scene and so meets its top at the start and its bottom at the end.
 */
function frameOf(el: Element, scene: HTMLElement, cache: Map<Element, DOMRect | null>) {
  for (let at: Element | null = el; at && at !== scene; at = at.parentElement) {
    if (!cache.has(at)) cache.set(at, getComputedStyle(at).position === 'sticky' ? at.getBoundingClientRect() : null);
    const box = cache.get(at);
    if (box) return box;
  }
  return scene.getBoundingClientRect();
}

/** How far the nearest visible line of text sits from a scene's top or bottom edge. */
function clearance(scene: HTMLElement, side: Side) {
  const cache = new Map<Element, DOMRect | null>();
  let near = Infinity;
  const walk = document.createTreeWalker(scene, NodeFilter.SHOW_TEXT, { acceptNode: (n) => (n.textContent?.trim() ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT) });
  const range = document.createRange();
  while (walk.nextNode()) {
    const el = walk.currentNode.parentElement;
    if (!el || el.closest('[aria-hidden="true"]')) continue;
    const box = frameOf(el, scene, cache);
    range.selectNodeContents(walk.currentNode);
    for (const r of range.getClientRects()) {
      if (r.width < 2 || r.height < 2) continue;
      near = Math.min(near, side === 'top' ? r.top - box.top : box.bottom - r.bottom);
    }
  }
  return near;
}

function edgeOf(scene: HTMLElement, side: Side, fallback: string) {
  return getComputedStyle(scene).getPropertyValue(`--edge-${side}`).trim() || fallback;
}

function measure(page: HTMLElement): Half[] {
  const main = page.querySelector('main');
  if (!main) return [];
  const scenes = [...main.children, page.querySelector(':scope > footer')]
    .filter((el): el is HTMLElement => el instanceof HTMLElement && el.offsetHeight > 0);
  const ground = getComputedStyle(page).backgroundColor;
  const max = Math.min(MAX_DEPTH, window.innerHeight * 0.2);
  const depth = (room: number) => Math.round(Math.max(MIN_DEPTH, Math.min(max, room - BREATH)));
  const halves: Half[] = [];
  for (let i = 1; i < scenes.length; i++) {
    const up = scenes[i - 1];
    const down = scenes[i];
    const a = edgeOf(up, 'bottom', ground);
    const b = edgeOf(down, 'top', ground);
    halves.push({ host: up, side: 'bottom', a, b, depth: depth(clearance(up, 'bottom')), seed: i * 11 });
    halves.push({ host: down, side: 'top', a, b, depth: depth(clearance(down, 'top')), seed: i * 11 + 5 });
  }
  return halves;
}

const same = (p: Half[], q: Half[]) => p.length === q.length
  && p.every((h, i) => h.host === q[i].host && h.side === q[i].side && h.a === q[i].a && h.b === q[i].b && h.depth === q[i].depth);

const ids = new WeakMap<HTMLElement, number>();
let nextId = 0;
const idOf = (el: HTMLElement) => { let id = ids.get(el); if (id === undefined) ids.set(el, (id = ++nextId)); return id; };

/** The mist on one side of a seam, laid into its scene. It drifts only while it is on screen. */
function Mist({ half }: { half: Half }) {
  const ref = useRef<HTMLDivElement>(null);
  const mask = useMemo(() => mistMask(half.seed, half.side), [half.seed, half.side]);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const view = new IntersectionObserver(([e]) => el.toggleAttribute('data-live', e.isIntersecting), { rootMargin: '120px' });
    view.observe(el);
    return () => view.disconnect();
  }, []);
  // a scene that dusks as it leaves keeps the dusk off the mist at its foot, or the two banks
  // at the seam would meet in different light
  useEffect(() => {
    if (half.side !== 'bottom') return;
    half.host.style.setProperty('--seam-foot', `${half.depth}px`);
    return () => { half.host.style.removeProperty('--seam-foot'); };
  }, [half.host, half.side, half.depth]);
  const style = { '--a': half.a, '--b': half.b, '--warm': half.a === half.b ? '0%' : '34%', '--depth': `${half.depth}px`, '--mask': mask } as CSSProperties;
  return createPortal(
    <div ref={ref} className={`seam-mist seam-mist--${half.side}`} style={style} aria-hidden="true"><div className="seam-mist__body" /></div>,
    half.host,
  );
}

/** Joins every scene of a page (and the footer) to the next with mist. */
export function Seams({ page }: { page: RefObject<HTMLElement> }) {
  const [halves, setHalves] = useState<Half[]>([]);
  // not a layout effect: those run before the page around this one has its ref
  useEffect(() => {
    const root = page.current;
    const main = root?.querySelector('main');
    if (!root || !main) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const next = measure(root);
      setHalves((prev) => (same(prev, next) ? prev : next));
    };
    const soon = () => { if (!frame) frame = requestAnimationFrame(update); };
    update();
    const resize = new ResizeObserver(soon);
    resize.observe(main);
    const change = new MutationObserver(soon);
    change.observe(main, { childList: true });
    document.fonts?.ready.then(soon);
    return () => { cancelAnimationFrame(frame); resize.disconnect(); change.disconnect(); };
  }, [page]);
  return <>{halves.map((h) => <Mist key={`${idOf(h.host)}-${h.side}`} half={h} />)}</>;
}
