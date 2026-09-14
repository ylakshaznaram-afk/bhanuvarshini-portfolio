/**
 * Deterministic PRNG (mulberry32).
 *
 * The 3D scenes lay out hundreds of nodes from random values. `Math.random()`
 * during render is impure: React may re-run the memo, and the server and client
 * would disagree, so the layout could jump. Seeding keeps every render of a
 * given scene identical while still looking scattered.
 */
export function createRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
