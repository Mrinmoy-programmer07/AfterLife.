/**
 * The cast, cut from the reference paintings as alpha mattes under public/art/characters.
 * A page asks for a pose by name; replace a file with a larger export under the same name
 * and update its size here to sharpen it.
 *
 * The owner is the permanent character: same horned helmet, same oni face mask, same
 * silver-and-black lamellar armour, same torn cape, same proportions and colours. Every
 * pose of him is cut from the user's paintings, never redrawn. Other characters are cut the
 * same way from the chapter that introduces them.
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
  /** The guardian: a second warrior with a crescent-horned helmet, never the owner. Cut from the Guardian chapter of the reference. */
  'guardian-kneel': {
    src: '/art/characters/guardian-kneel.webp',
    w: 500,
    h: 234,
    alt: 'A guardian in dark lamellar armour and a crescent-horned helmet, kneeling with his katana planted point-down before him, head bowed',
    axis: 0.22,
  },
  /** The heir: generated in the style of the Beneficiary chapter, cut from a flat ground. Not the owner. Waits under the tree on the Beneficiary page. */
  'heir-receive': {
    src: '/art/characters/heir-receive.webp',
    w: 578,
    h: 1508,
    alt: 'The heir: a young man with a topknot in a dark hooded travelling robe, head bowed, holding out both open hands to receive what is left to him',
    axis: 0.56,
  },
  /** The successor: the same young man in light armour, kneeling to receive the owner's sword. Generated, faces right. */
  'successor-kneel': {
    src: '/art/characters/successor-kneel.webp',
    w: 820,
    h: 992,
    alt: 'The successor: a young samurai with a topknot in light lamellar armour, kneeling on one knee with his head bowed, holding a sheathed katana level across both open hands as it is handed down to him',
    axis: 0.4,
  },
} as const;

export type Pose = keyof typeof CAST;
