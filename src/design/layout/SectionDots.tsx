import { useEffect, useState } from 'react';

/**
 * The scroll's index on the right edge: one dot per section, and a blossom on the
 * section being read. Each dot is a link to its section.
 */
export function SectionDots({ sections }: { sections: { id: string; label: string }[] }) {
  const [current, setCurrent] = useState(sections[0]?.id);

  useEffect(() => {
    const seen = new Map<string, number>();
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) seen.set(e.target.id, e.isIntersecting ? e.intersectionRatio : 0);
      let best: string | undefined;
      let ratio = 0;
      for (const s of sections) {
        const r = seen.get(s.id) ?? 0;
        if (r > ratio) { ratio = r; best = s.id; }
      }
      if (best) setCurrent(best);
    }, { threshold: [0, 0.2, 0.4, 0.6, 0.8, 1] });
    for (const s of sections) {
      const el = document.getElementById(s.id);
      if (el) io.observe(el);
    }
    return () => io.disconnect();
  }, [sections]);

  return (
    <nav className="al-dots" aria-label="Sections on this page">
      <ol>
        {sections.map((s) => (
          <li key={s.id}>
            <a href={`#${s.id}`} aria-label={s.label} title={s.label} aria-current={s.id === current ? 'true' : undefined}>
              <svg viewBox="-12 -12 24 24" aria-hidden="true"><use href="#blossom" x="-12" y="-12" width="24" height="24" /></svg>
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
