/**
 * Converts the page's OKLCH tokens into linear sRGB for Three.js, so the
 * 3D scenes and the CSS share one palette (defined once, in tokens.css).
 */

export type Linear = [number, number, number];

const clamp = (n: number) => Math.min(1, Math.max(0, n));

/** "oklch(70% 0.2 45)" or "oklch(0.7 0.2 45 / 0.5)" to linear sRGB. */
export function oklchToLinear(input: string): Linear | null {
  const m = /oklch\(\s*([\d.]+)(%?)\s+([\d.]+)\s+([\d.]+)/i.exec(input);
  if (!m) return null;
  const L = m[2] ? Number(m[1]) / 100 : Number(m[1]);
  const C = Number(m[3]);
  const h = (Number(m[4]) * Math.PI) / 180;
  const a = C * Math.cos(h);
  const b = C * Math.sin(h);

  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const mm = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;

  return [
    clamp(4.0767416621 * l - 3.3077115913 * mm + 0.2309699292 * s),
    clamp(-1.2684380046 * l + 2.6097574011 * mm - 0.3413193965 * s),
    clamp(-0.0041960863 * l - 0.7034186147 * mm + 1.707614701 * s),
  ];
}
