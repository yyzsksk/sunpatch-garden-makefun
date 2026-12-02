// A tiny seeded random generator (mulberry32 with a different stream
// constant): the same seed always grows the same garden, which is what
// makes the screenshot scenes and the weather repeatable.
export function createRandom(seed) {
  let a = (seed | 0) ^ 0x5eed6a11;
  return function random() {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function pick(random, list) {
  return list[Math.floor(random() * list.length) % list.length];
}
