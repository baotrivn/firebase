const CROCKFORD_BASE32 = "0123456789abcdefghjkmnpqrstvwxyz";

function encodeTime(nowMs: number, length: number): string {
  let value = nowMs;
  let output = "";
  for (let i = length - 1; i >= 0; i--) {
    const mod = value % 32;
    output = CROCKFORD_BASE32[mod] + output;
    value = Math.floor(value / 32);
  }
  return output;
}

function encodeRandom(length: number): string {
  const bytes = new Uint8Array(length);
  globalThis.crypto.getRandomValues(bytes);
  let output = "";
  for (let i = 0; i < length; i++) {
    output += CROCKFORD_BASE32[bytes[i] % 32];
  }
  return output;
}

/**
 * Generates an immutable, lexicographically sortable, filesystem-safe ID.
 * Uses standard Web Crypto so it works identically in Node 22+ and browsers.
 * Example: "obj-01j9x7k3m2a4b6"
 */
export function generateId(prefix: "obj" | "mnt" = "obj"): string {
  const timePart = encodeTime(Date.now(), 8);
  const randPart = encodeRandom(6);
  return `${prefix}-${timePart}${randPart}`;
}

export function isValidAssetId(id: string): boolean {
  return /^[a-z0-9][a-z0-9_-]{2,63}$/.test(id);
}
