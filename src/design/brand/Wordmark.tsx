import { Link } from 'react-router-dom';
import { LogoMark } from '@/components/Logo';

/** The logo: the cherry-blossom mark and the name in brush lettering, linking home. */
export function Wordmark() {
  return (
    <Link to="/" className="al-wordmark" aria-label="AfterLife home">
      <LogoMark />
      <span className="al-wordmark__name" aria-hidden="true">AfterLife</span>
    </Link>
  );
}
