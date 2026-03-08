export function hashSeed(seed: string): number {
  let hash = 2166136261;
  for (let index = 0; index < seed.length; index += 1) {
    hash ^= seed.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export function createSeed(): string {
  const now = new Date();
  const suffix = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `${now.getFullYear().toString().slice(2)}${(now.getMonth() + 1)
    .toString()
    .padStart(2, '0')}${now.getDate().toString().padStart(2, '0')}-${suffix}`;
}

export function createSeededRandom(seed: string): () => number {
  let state = hashSeed(seed) || 1;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

export function pickOne<T>(items: readonly T[], seed: string, offset = 0): T {
  const random = createSeededRandom(`${seed}:${offset}`);
  const index = Math.floor(random() * items.length);
  return items[index];
}
