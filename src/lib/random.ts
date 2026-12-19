/** Small deterministic helpers so seeded data looks the same on every visit. */

export function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** mulberry32: a tiny, good-enough PRNG for demo data. */
export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Booking codes skip look-alike characters (0/O, 1/I/L) so they're easy to read out loud. */
const CODE_ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";

export function makeCode(random: () => number): string {
  let code = "";
  for (let i = 0; i < 4; i++) code += CODE_ALPHABET[Math.floor(random() * CODE_ALPHABET.length)];
  return `GRS-${code}`;
}

export function isCode(value: string): boolean {
  return new RegExp(`^GRS-[${CODE_ALPHABET}]{4}$`).test(value);
}

/** Accepts "grs 7k2q", "GRS7K2Q" or just "7K2Q" and returns "GRS-7K2Q". */
export function normalizeCode(input: string): string {
  const raw = input.toUpperCase().replace(/[^A-Z0-9]/g, "");
  const body = raw.length > 4 && raw.startsWith("GRS") ? raw.slice(3) : raw;
  return `GRS-${body.slice(0, 4)}`;
}
