import type { ReactNode } from 'react';

interface ChapterHeadingProps {
  id: string;
  /** The chapter's numeral in kanji, set large and read once as the mark. */
  kanji: string;
  /** The chapter mark, as in the reference scrolls: "Chapter II". */
  mark: string;
  title: string;
  /** The owner's own line for this chapter, set as a quiet tagline. */
  voice?: string;
  level?: 1 | 2;
  children?: ReactNode;
}

/** A chapter opening: a large kanji numeral, the chapter mark, a brush title and the owner's line. */
export function ChapterHeading({ id, kanji, mark, title, voice, level = 2, children }: ChapterHeadingProps) {
  const H = level === 1 ? 'h1' : 'h2';
  return (
    <div className="al-chapter">
      <span className="al-chapter__kanji" lang="ja" aria-hidden="true">{kanji}</span>
      <p className="al-chapter__mark">{mark}</p>
      <H id={id} className="al-chapter__title">{title}</H>
      {voice && <p className="al-chapter__voice">{voice}</p>}
      {children}
    </div>
  );
}
