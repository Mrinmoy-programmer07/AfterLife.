import { Suspense, useEffect, useRef, useState, type ReactNode } from 'react';
import { Canvas } from '@react-three/fiber';

function useReducedMotion() {
  const [reduced, setReduced] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const on = () => setReduced(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  return reduced;
}

interface Props {
  /** What the scene shows, for screen readers: it carries real data */
  label: string;
  className?: string;
  camera?: { position: [number, number, number]; fov?: number };
  /** Called when the scene starts or stops animating, so page-side clocks can follow it */
  onRunningChange?: (running: boolean) => void;
  children: ReactNode;
}

/**
 * A canvas that only animates while on screen, not paused and not under
 * reduced motion. Otherwise it renders on demand: a still frame that
 * still redraws when its data changes.
 */
export function SceneFrame({ label, className, camera = { position: [0, 0, 9], fov: 40 }, onRunningChange, children }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const [visible, setVisible] = useState(false);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { rootMargin: '80px' });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const running = visible && !paused && !reduced;
  useEffect(() => onRunningChange?.(running), [running, onRunningChange]);

  return (
    <div className={`scene ${className ?? ''}`} ref={ref}>
      <div role="img" aria-label={label} style={{ position: 'absolute', inset: 0 }}>
        <Canvas
          aria-hidden="true"
          frameloop={running ? 'always' : 'demand'}
          shadows
          dpr={[1, 1.75]}
          camera={camera}
          gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
        >
          <Suspense fallback={null}>{children}</Suspense>
        </Canvas>
      </div>
      <button type="button" className="btn btn--sm scene__pause" onClick={() => setPaused((p) => !p)} aria-pressed={paused}>
        {paused ? 'Play' : 'Pause'}
      </button>
    </div>
  );
}
