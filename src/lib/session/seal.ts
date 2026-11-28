import { EncryptJWT, jwtDecrypt } from "jose";

/**
 * Authenticated encryption for cookie payloads: a JWE with `dir` + `A256GCM`.
 * The key is SHA-256 of `SESSION_SECRET`, so any long random secret works.
 */

const DEV_SECRET = "dev-only-session-secret-do-not-use-in-production";
let warned = false;
const keyCache = new Map<string, Promise<Uint8Array>>();

export function sessionSecret(): string {
  const secret = process.env.SESSION_SECRET;
  if (secret && secret.length >= 32) return secret;
  if (process.env.NODE_ENV === "production") {
    throw new Error("SESSION_SECRET must be set to 32+ random bytes in production");
  }
  if (!warned) {
    warned = true;
    console.warn("[session] SESSION_SECRET is missing or short; using a development key");
  }
  return DEV_SECRET;
}

function keyFor(secret: string): Promise<Uint8Array> {
  let key = keyCache.get(secret);
  if (!key) {
    key = crypto.subtle
      .digest("SHA-256", new TextEncoder().encode(secret))
      .then((buf) => new Uint8Array(buf));
    keyCache.set(secret, key);
  }
  return key;
}

export async function seal(
  payload: Record<string, unknown>,
  opts: { expiresAt: number; secret?: string; purpose: string },
): Promise<string> {
  const key = await keyFor(opts.secret ?? sessionSecret());
  return new EncryptJWT({ ...payload, pur: opts.purpose })
    .setProtectedHeader({ alg: "dir", enc: "A256GCM" })
    .setIssuedAt()
    .setExpirationTime(Math.floor(opts.expiresAt / 1000))
    .encrypt(key);
}

/** Returns null for anything tampered, expired, sealed with another key or for another purpose. */
export async function unseal<T>(
  value: string | undefined,
  opts: { secret?: string; purpose: string; now?: number },
): Promise<T | null> {
  if (!value) return null;
  try {
    const key = await keyFor(opts.secret ?? sessionSecret());
    const { payload } = await jwtDecrypt(value, key, {
      currentDate: opts.now ? new Date(opts.now) : undefined,
    });
    if (payload.pur !== opts.purpose) return null;
    const { pur, iat, exp, ...rest } = payload;
    void pur;
    void iat;
    void exp;
    return rest as T;
  } catch {
    return null;
  }
}
