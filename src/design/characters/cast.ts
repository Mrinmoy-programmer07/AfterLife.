/**
 * The cast, cut from the reference paintings as alpha mattes under public/art/characters.
 * A page asks for a pose by name; replace a file with a larger export under the same name
 * and update its size here to sharpen it.
 *
 * The owner is the permanent character: same horned helmet, same oni face mask, same
 * silver-and-black lamellar armour, same torn cape, same proportions and colours. Every
 * pose of him is cut from the user's paintings, never redrawn.
 */
export const CAST = {
  'owner-stand': {
    src: '/art/characters/owner-stand.webp',
    w: 868,
    h: 901,
    alt: 'The owner: a samurai in black and silver armour with a horned helmet and an oni mask, a katana resting on his shoulder and his torn cape blowing in the wind',
    /** Horizontal centre of his body as a share of the image width, for centring him in a scene. */
    axis: 0.38,
  },
  'owner-offer': {
    src: '/art/characters/owner-offer.webp',
    w: 602,
    h: 264,
    alt: 'The owner, in the same horned helmet and torn cape, holds his katana out level, offering it on',
    axis: 0.62,
  },
} as const;

export type Pose = keyof typeof CAST;
