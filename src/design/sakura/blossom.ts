import type { Bloom } from './SakuraBranch';

/** A blossom's petal, five of them round a heart; shared by the page's sprite and the wood picture. */
export const PETAL = 'M0 0C-5 -2 -6.6 -8.2 -2.3 -11.2L0 -9.5L2.3 -11.2C6.6 -8.2 5 -2 0 0Z';
export const BUD_PETAL = 'M0 -6.5C3.6 -4.5 4 1 0 3.6C-4 1 -3.6 -4.5 0 -6.5Z';
export const BUD_CALYX = 'M-2.6 2.2L0 5.6L2.6 2.2C1 3.4 -1 3.4 -2.6 2.2Z';
export const STAMENS = Array.from({ length: 9 }, (_, i) => {
  const a = (i / 9) * Math.PI * 2;
  return { x: Math.cos(a) * 4.1, y: Math.sin(a) * 4.1 };
});

// the scroll's ink and blossom colours (tokens.css); a picture made as an image cannot read the
// page's variables, so they are written in
const SUMI = '#1e0903';
const SAKURA = '#ffd5aa';
const SHADE = '#fdb273';
const SUN = '#dc3c08';
const TEMPLE = '#58200d';

const BLOSSOM_ART =
  `<g id="b">${[0, 72, 144, 216, 288].map((r) => `<path d="${PETAL}" transform="rotate(${r})" fill="${SAKURA}" stroke="${SHADE}" stroke-width=".45"/>`).join('')}` +
  `<circle r="2.6" fill="${SHADE}"/>` +
  STAMENS.map((s) => `<line x2="${s.x.toFixed(2)}" y2="${s.y.toFixed(2)}" stroke="${SUN}" stroke-width=".45"/><circle cx="${s.x.toFixed(2)}" cy="${s.y.toFixed(2)}" r=".75" fill="${SUN}"/>`).join('') +
  `</g><g id="u"><path d="${BUD_PETAL}" fill="${SAKURA}" stroke="${SHADE}" stroke-width=".45"/><path d="${BUD_CALYX}" fill="${TEMPLE}"/></g>`;

/**
 * A grown branch or tree (limbs and blossoms) as one picture. Drawn as hundreds of separate
 * shapes, a branch costs the browser a little on every frame the page moves; as one image it
 * is painted once and then only carried. Returns where the picture sits in the drawing's own
 * coordinates, with room for blossoms that reach past the last twig.
 */
export function woodPicture(limbs: string[], blooms: Bloom[]) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  const grow = (x: number, y: number, r = 0) => {
    x0 = Math.min(x0, x - r); y0 = Math.min(y0, y - r); x1 = Math.max(x1, x + r); y1 = Math.max(y1, y + r);
  };
  for (const d of limbs) {
    const n = d.match(/-?\d+(?:\.\d+)?/g) ?? [];
    for (let i = 0; i + 1 < n.length; i += 2) grow(+n[i], +n[i + 1]);
  }
  for (const b of blooms) grow(b.x, b.y, 14 * b.s);
  if (!Number.isFinite(x0)) return null;
  x0 = Math.floor(x0 - 2); y0 = Math.floor(y0 - 2); x1 = Math.ceil(x1 + 2); y1 = Math.ceil(y1 + 2);
  const w = x1 - x0, h = y1 - y0;

  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x0} ${y0} ${w} ${h}" width="${w}" height="${h}">` +
    `<defs>${BLOSSOM_ART}</defs>` +
    `<g fill="${SUMI}">${limbs.map((d) => `<path d="${d}"/>`).join('')}</g>` +
    blooms.map((b) => `<use href="#${b.bud ? 'u' : 'b'}" transform="translate(${b.x.toFixed(1)} ${b.y.toFixed(1)}) rotate(${b.rot.toFixed(0)}) scale(${b.s.toFixed(2)})"/>`).join('') +
    `</svg>`;
  return { href: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`, x: x0, y: y0, width: w, height: h };
}
