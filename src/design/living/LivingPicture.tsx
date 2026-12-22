import { useEffect, useRef } from 'react';

/**
 * A painted picture that lives: its own pixels move, the way a cinemagraph does. Regions of the
 * picture are marked (in percent of its width and height) and given a kind of motion:
 *
 *   flutter  cloth, banners, capes, grass and branches ripple in waves that run along them
 *   drift    clouds and mist roll: a slow warp travels across them in one direction
 *   shimmer  air and light tremble, as in heat or a shaft of light
 *   glow     a light source breathes (and, if asked, flickers like a flame)
 *   sway     one rigid thing (a bell, a hanging log) swings about a pivot
 *
 * Each region fades out at its edges, so the motion melts into the still picture around it.
 * The motion is drawn by a small WebGL shader over the picture; the picture itself is always
 * an ordinary <img> underneath, which is what shows before the shader is ready, when WebGL is
 * missing, when the reader asks for reduced motion, and to assistive tech. The shader only runs
 * while the picture is on screen.
 */

type Shape = { ellipse: [cx: number, cy: number, rx: number, ry: number] } | { poly: [x: number, y: number][] };
/** A marked region; s (0 to 1, default 1) is how strongly it moves. */
export type Region = Shape & { s?: number };

export interface Motion {
  /** How far each region's edge fades into the still picture, in percent of its width (default 6). */
  soft?: number;
  flutter?: { regions: Region[]; amp?: number; freq?: number; speed?: number };
  /** dir is the way the warp travels (picture x right, y down); reach is how far a pixel strays. */
  drift?: { regions: Region[]; dir?: [number, number]; speed?: number; reach?: number };
  shimmer?: { regions: Region[]; amp?: number };
  glow?: { regions: Region[]; color?: [number, number, number]; strength?: number; speed?: number; flicker?: number };
  /** pivot in percent of the picture; angle in degrees either way. */
  sway?: { regions: Region[]; pivot: [number, number]; angle?: number; speed?: number };
}

const VERT = `
attribute vec2 a_pos;
uniform vec2 u_scale;
varying vec2 v_uv;
void main() {
  v_uv = (a_pos * 0.5 + 0.5 - 0.5) * u_scale + 0.5;
  gl_Position = vec4(a_pos, 0.0, 1.0);
}`;

const FRAG = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec2 v_uv;
uniform sampler2D u_img;
uniform sampler2D u_m1;
uniform sampler2D u_m2;
uniform float u_t;
uniform float u_aspect;
uniform vec3 u_flutter;
uniform vec4 u_drift;
uniform float u_shimmer;
uniform vec4 u_glow;
uniform vec2 u_pulse;
uniform vec4 u_sway;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}

void main() {
  vec2 uv = v_uv;
  vec4 m1 = texture2D(u_m1, uv);
  vec4 m2 = texture2D(u_m2, uv);

  // sway: a rigid swing about the pivot
  if (m2.g > 0.002) {
    float a = sin(u_t * u_sway.w) * u_sway.z * m2.g;
    vec2 d = (uv - u_sway.xy) * vec2(u_aspect, 1.0);
    d = vec2(d.x * cos(a) - d.y * sin(a), d.x * sin(a) + d.y * cos(a));
    uv = u_sway.xy + d / vec2(u_aspect, 1.0);
  }
  // flutter: waves running along the cloth
  if (m1.r > 0.002) {
    float ph = uv.x * u_flutter.y - u_t * u_flutter.z;
    uv.y += m1.r * u_flutter.x * sin(ph + uv.y * 5.0);
    uv.x += m1.r * u_flutter.x * 0.45 * sin(uv.y * u_flutter.y * 0.8 - u_t * u_flutter.z * 0.9);
  }
  // shimmer: air and light trembling
  if (m1.g > 0.002) {
    vec2 q = uv * 34.0;
    uv += m1.g * u_shimmer * (vec2(noise(q + u_t * 0.9), noise(q.yx - u_t * 0.8 + 5.0)) - 0.5);
  }

  // drift: a broad, slow warp that travels across the region, so clouds and mist roll
  // without ever doubling their inked edges
  if (m2.r > 0.002) {
    vec2 q = vec2(uv.x * u_aspect, uv.y) * 5.0 - u_drift.xy * u_t * u_drift.z;
    vec2 n = vec2(noise(q) * 0.65 + noise(q * 2.3 + 3.1) * 0.35, noise(q + 7.7) * 0.65 + noise(q * 2.3 - 4.2) * 0.35);
    uv += m2.r * u_drift.w * (n - 0.5);
  }

  vec4 c = texture2D(u_img, uv);

  // glow: a light that breathes, and flickers if it is a flame; bright paint takes more of it,
  // so a dark roof in front of the sun stays dark
  if (m1.b > 0.002) {
    float pulse = 0.55 + 0.45 * sin(u_t * u_pulse.x) + u_pulse.y * (noise(vec2(u_t * 7.0, 0.0)) - 0.5);
    float lum = dot(c.rgb, vec3(0.3, 0.59, 0.11));
    c.rgb += u_glow.rgb * u_glow.a * m1.b * pulse * smoothstep(0.12, 0.75, lum);
  }
  gl_FragColor = c;
}`;

/** Paint the regions of up to three motions into the colour channels of a small, soft mask. */
function paintMask(width: number, height: number, soft: number, channels: (Region[] | undefined)[]) {
  const mw = 128;
  const mh = Math.max(8, Math.round((mw * height) / width));
  const canvas = document.createElement('canvas');
  canvas.width = mw;
  canvas.height = mh;
  const g = canvas.getContext('2d');
  if (!g) return canvas;
  g.fillStyle = '#000';
  g.fillRect(0, 0, mw, mh);
  g.globalCompositeOperation = 'lighter';
  // the fade spans about three blur radii
  g.filter = `blur(${((mw * soft) / 300).toFixed(2)}px)`;
  channels.forEach((regions, ch) => {
    for (const r of regions ?? []) {
      const v = Math.round(255 * Math.min(1, Math.max(0, r.s ?? 1)));
      g.fillStyle = `rgb(${ch === 0 ? v : 0},${ch === 1 ? v : 0},${ch === 2 ? v : 0})`;
      g.beginPath();
      if ('ellipse' in r) {
        const [cx, cy, rx, ry] = r.ellipse;
        g.ellipse((cx / 100) * mw, (cy / 100) * mh, (rx / 100) * mw, (ry / 100) * mh, 0, 0, Math.PI * 2);
      } else {
        r.poly.forEach(([x, y], i) => (i ? g.lineTo : g.moveTo).call(g, (x / 100) * mw, (y / 100) * mh));
        g.closePath();
      }
      g.fill();
    }
  });
  return canvas;
}

export function LivingPicture({ src, w, h, motion, alt = '', className = '', natural = false, eager = false }: {
  src: string; w: number; h: number; motion: Motion; alt?: string; className?: string;
  /** Size by height and keep the picture's own width (a cut-out), instead of covering the box. */
  natural?: boolean;
  /** Load the picture right away rather than when it nears the screen. */
  eager?: boolean;
}) {
  const box = useRef<HTMLDivElement>(null);
  const picture = useRef<HTMLImageElement>(null);
  const surface = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const el = box.current;
    const img = picture.current;
    const canvas = surface.current;
    if (!el || !img || !canvas) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let gl: WebGLRenderingContext | null = null;
    let frame = 0;
    let visible = false;
    let ready = false;
    let disposed = false;
    let born = 0;
    const u: Record<string, WebGLUniformLocation | null> = {};

    const size = () => {
      if (!gl) return;
      // no sharper than the picture itself: past its own pixel count the shader only adds work
      const area = Math.max(1, canvas.clientWidth * canvas.clientHeight);
      const dpr = Math.min(window.devicePixelRatio || 1, 1.75, Math.sqrt((w * h) / area));
      const cw = Math.max(1, Math.round(canvas.clientWidth * dpr));
      const ch = Math.max(1, Math.round(canvas.clientHeight * dpr));
      if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }
      gl.viewport(0, 0, cw, ch);
      // cover: crop the picture to the box the way object-fit: cover does
      const ca = cw / ch;
      const ia = w / h;
      gl.uniform2f(u.u_scale, ca > ia ? 1 : ca / ia, ca > ia ? ia / ca : 1);
    };

    const draw = (now: number) => {
      frame = 0;
      if (!gl || disposed) return;
      if (!born) born = now;
      gl.uniform1f(u.u_t, ((now - born) / 1000) % 4000);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
      if (!el.hasAttribute('data-live')) el.setAttribute('data-live', '');
      if (visible) frame = requestAnimationFrame(draw);
    };
    const run = () => { if (ready && visible && !frame) frame = requestAnimationFrame(draw); };

    const texture = (unit: number, source: TexImageSource, flip: boolean) => {
      const t = gl!.createTexture();
      gl!.activeTexture(gl!.TEXTURE0 + unit);
      gl!.bindTexture(gl!.TEXTURE_2D, t);
      gl!.pixelStorei(gl!.UNPACK_FLIP_Y_WEBGL, flip);
      gl!.pixelStorei(gl!.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl!.texImage2D(gl!.TEXTURE_2D, 0, gl!.RGBA, gl!.RGBA, gl!.UNSIGNED_BYTE, source);
      gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_MIN_FILTER, gl!.LINEAR);
      gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_MAG_FILTER, gl!.LINEAR);
      gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_WRAP_S, gl!.CLAMP_TO_EDGE);
      gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_WRAP_T, gl!.CLAMP_TO_EDGE);
    };

    const start = async () => {
      gl = canvas.getContext('webgl', { alpha: natural, premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: false });
      if (!gl) return;
      if (!img.complete || !img.naturalWidth) await new Promise((done) => img.addEventListener('load', done, { once: true }));
      try { await img.decode(); } catch { /* drawn as it is */ }
      if (disposed || !gl) return;

      const shader = (type: number, code: string) => {
        const s = gl!.createShader(type)!;
        gl!.shaderSource(s, code);
        gl!.compileShader(s);
        return s;
      };
      const prog = gl.createProgram()!;
      gl.attachShader(prog, shader(gl.VERTEX_SHADER, VERT));
      gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FRAG));
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { gl = null; return; }
      gl.useProgram(prog);
      for (const name of ['u_scale', 'u_img', 'u_m1', 'u_m2', 'u_t', 'u_aspect', 'u_flutter', 'u_drift', 'u_shimmer', 'u_glow', 'u_pulse', 'u_sway']) u[name] = gl.getUniformLocation(prog, name);

      const buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
      const loc = gl.getAttribLocation(prog, 'a_pos');
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

      texture(0, img, true);
      texture(1, paintMask(w, h, motion.soft ?? 6, [motion.flutter?.regions, motion.shimmer?.regions, motion.glow?.regions]), true);
      texture(2, paintMask(w, h, motion.soft ?? 6, [motion.drift?.regions, motion.sway?.regions]), true);
      gl.uniform1i(u.u_img, 0);
      gl.uniform1i(u.u_m1, 1);
      gl.uniform1i(u.u_m2, 2);

      const fl = motion.flutter;
      const dr = motion.drift;
      const gw = motion.glow;
      const sw = motion.sway;
      const dir = dr?.dir ?? [1, 0];
      const len = Math.hypot(dir[0], dir[1]) || 1;
      gl.uniform1f(u.u_aspect, w / h);
      gl.uniform3f(u.u_flutter, fl?.amp ?? 0.008, fl?.freq ?? 14, fl?.speed ?? 3);
      // the picture's y runs down; the texture's runs up
      gl.uniform4f(u.u_drift, dir[0] / len, -dir[1] / len, dr?.speed ?? 0.25, dr?.reach ?? 0.02);
      gl.uniform1f(u.u_shimmer, motion.shimmer?.amp ?? 0.006);
      const col = gw?.color ?? [1, 0.62, 0.36];
      gl.uniform4f(u.u_glow, col[0], col[1], col[2], gw?.strength ?? 0.25);
      gl.uniform2f(u.u_pulse, gw?.speed ?? 1.2, gw?.flicker ?? 0);
      gl.uniform4f(u.u_sway, (sw?.pivot[0] ?? 50) / 100, 1 - (sw?.pivot[1] ?? 0) / 100, ((sw?.angle ?? 1) * Math.PI) / 180, sw?.speed ?? 1.6);

      size();
      ready = true;
      run();
    };

    const view = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible && !gl) start();
      run();
    }, { rootMargin: '160px' });
    view.observe(el);
    const resize = new ResizeObserver(() => { size(); run(); });
    resize.observe(canvas);
    const lost = (e: Event) => { e.preventDefault(); ready = false; el.removeAttribute('data-live'); };
    canvas.addEventListener('webglcontextlost', lost);

    return () => {
      disposed = true;
      view.disconnect();
      resize.disconnect();
      canvas.removeEventListener('webglcontextlost', lost);
      cancelAnimationFrame(frame);
      el.removeAttribute('data-live');
      gl?.getExtension('WEBGL_lose_context')?.loseContext();
      gl = null;
    };
  }, [src, w, h, motion, natural]);

  return (
    // a natural picture keeps the art's own proportions, so its width comes from its height as a
    // plain image's would, and a narrow box can never crop the figure
    <div ref={box} className={`living${natural ? ' living--natural' : ''} ${className}`} style={natural ? { aspectRatio: `${w} / ${h}` } : undefined}>
      <img ref={picture} className="living__img" src={src} width={w} height={h} alt={alt} loading={eager ? 'eager' : 'lazy'} draggable={false} />
      <canvas ref={surface} className="living__gl" aria-hidden="true" />
    </div>
  );
}
