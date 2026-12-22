import { Lantern } from './Scenery';

interface VigilProps {
  /** Guardians listed on the vault: one stone lantern each. */
  total: number;
  /** Guardians who have voted in this round: their lanterns are lit. */
  lit: number;
  /** Votes needed for a majority. */
  required: number;
}

/**
 * The guardian vote as a row of stone lanterns on a shrine path. A lantern lights when its
 * guardian confirms the owner's silence; the ones a majority needs stand on a raised stone.
 */
export function LanternVigil({ total, lit, required }: VigilProps) {
  const label = total === 0
    ? 'No guardians are listed on this vault'
    : `${total} guardian lanterns: ${lit} lit, ${required} needed to open the vault`;
  return (
    <figure className="vigil" role="img" aria-label={label}>
      <ol className="vigil__path" aria-hidden="true">
        {Array.from({ length: total }, (_, i) => (
          <li key={i} className="vigil__post" data-lit={i < lit || undefined} data-needed={i < required || undefined}>
            <Lantern lit={i < lit} />
          </li>
        ))}
      </ol>
      <figcaption className="vigil__caption" aria-hidden="true">
        {total === 0 ? 'No guardians listed yet' : `${lit} lit, ${required} of ${total} needed`}
      </figcaption>
    </figure>
  );
}
