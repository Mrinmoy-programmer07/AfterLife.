import { Link } from 'react-router-dom';
import { LogoMark } from '@/components/Logo';

/** The crest (the hourglass-and-keyhole mark in a round seal) and the name, linking home. */
export function Wordmark() {
  return (
    <Link to="/" className="al-wordmark" aria-label="AfterLife home">
      <span className="al-crest"><LogoMark size={34} /></span>
      <span aria-hidden="true">AfterLife</span>
    </Link>
  );
}
