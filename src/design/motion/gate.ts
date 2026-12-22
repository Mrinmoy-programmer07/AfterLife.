/**
 * Whether a page transition is under way. While the petals cover the screen a page that has
 * just mounted should hold its entrances, or they would play out unseen behind the veil;
 * `whenSettled` runs its callback at once when no transition is running, else when it ends.
 */
let busy = false;
const waiting = new Set<() => void>();

export function setTransitioning(on: boolean) {
  busy = on;
  if (on) return;
  for (const run of [...waiting]) run();
  waiting.clear();
}

/** Run `fn` once the page is in view; returns a cancel for an effect's cleanup. */
export function whenSettled(fn: () => void) {
  if (!busy) { fn(); return () => {}; }
  waiting.add(fn);
  return () => { waiting.delete(fn); };
}
