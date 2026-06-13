export type RNG = () => number;

export function mulberry32(seed: number): RNG {
  let t = seed >>> 0;
  return function (): number {
    t = (t + 0x6d2b79f5) >>> 0;
    let r = t;
    r = Math.imul(r ^ (r >>> 15), r | 1);
    r ^= r + Math.imul(r ^ (r >>> 7), r | 61);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

export function xoshiro128(seed: number): RNG {
  let s0 = seed >>> 0;
  let s1 = (seed * 0x9e3779b9) >>> 0;
  let s2 = (seed * 0x85ebca6b) >>> 0;
  let s3 = (seed * 0xc2b2ae35) >>> 0;

  return function (): number {
    const t = s1 << 9;
    s2 ^= s0;
    s3 ^= s1;
    s1 ^= s2;
    s0 ^= s3;
    s2 ^= t;
    s3 = (s3 << 11) | (s3 >>> 21);
    return (s0 >>> 0) / 4294967296;
  };
}

export function hashStringToSeed(str: string): number {
  let hash = 2166136261;
  for (let i = 0; i < str.length; i++) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export function generateRandomSeed(): number {
  return Math.floor(Math.random() * 100000);
}

const SEED_CACHE = new Map<number, number[]>();

export function generateHundredSeeds(baseSeed: number): number[] {
  if (SEED_CACHE.has(baseSeed)) {
    return SEED_CACHE.get(baseSeed)!;
  }

  const rng = mulberry32(baseSeed);
  const seeds: number[] = [];

  for (let i = 0; i < 100; i++) {
    seeds.push(Math.floor(rng() * 1000000));
  }

  SEED_CACHE.set(baseSeed, seeds);
  return seeds;
}

export function benchmarkHundredSeeds(): number {
  const start = performance.now();
  const baseSeed = Date.now();
  generateHundredSeeds(baseSeed);
  const end = performance.now();
  return end - start;
}

export function seededInt(rng: RNG, min: number, max: number): number {
  return Math.floor(rng() * (max - min + 1)) + min;
}

export function seededFloat(rng: RNG, min: number, max: number): number {
  return rng() * (max - min) + min;
}

export function seededPick<T>(rng: RNG, arr: T[]): T {
  return arr[Math.floor(rng() * arr.length)];
}

export function seededShuffle<T>(rng: RNG, arr: T[]): T[] {
  const result = [...arr];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}
