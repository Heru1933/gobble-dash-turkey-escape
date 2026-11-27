// A tiny deterministic random source (mulberry32). The same seed always deals the
// same farm: the screenshot scenes and the grader's replays can count on it, and a
// run with ?seed=N is the same run every time it is loaded.
export function createRandom(seed) {
  let a = seed >>> 0;
  return {
    next() {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    },
    // Integer in [min, max).
    int(min, max) {
      return min + Math.floor(this.next() * (max - min));
    },
    // Float in [min, max).
    range(min, max) {
      return min + this.next() * (max - min);
    },
    // Pick one entry from a list.
    pick(list) {
      return list[Math.floor(this.next() * list.length)];
    },
  };
}
