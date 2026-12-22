import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';

type Look = 'brush' | 'ink' | 'paper';

interface Common {
  look?: Look;
  small?: boolean;
  children: ReactNode;
  className?: string;
}

const cls = (look: Look, small?: boolean, extra = '') =>
  `al-btn al-btn--${look}${small ? ' al-btn--small' : ''}${extra ? ` ${extra}` : ''}`;

/** A route link in button form: brush (the one primary), ink outline, or washi paper on dark grounds. */
export function InkLink({ to, look = 'brush', small, children, className }: Common & { to: string }) {
  return <Link to={to} className={cls(look, small, className)}>{children}</Link>;
}

/** A link that leaves the site, opened in a new tab. */
export function InkAnchor({ href, look = 'ink', small, children, className }: Common & { href: string }) {
  return <a href={href} target="_blank" rel="noreferrer" className={cls(look, small, className)}>{children}</a>;
}
