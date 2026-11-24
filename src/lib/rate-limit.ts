type Bucket = { count: number; resetAt: number };

const buckets = new Map<string, Bucket>();

let lastCleanup = Date.now();

/**
 * Rate limiting en memoria, suficiente para una instancia única.
 * En despliegues multi-instancia usa Redis o el rate limit del CDN.
 */
export function rateLimit(key: string, max: number, windowMs: number): { ok: boolean; retryAfter: number } {
  const now = Date.now();
  if (now - lastCleanup > 60_000) {
    cleanupRateLimits();
    lastCleanup = now;
  }
  const bucket = buckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { ok: true, retryAfter: 0 };
  }
  bucket.count += 1;
  if (bucket.count > max) {
    return { ok: false, retryAfter: Math.ceil((bucket.resetAt - now) / 1000) };
  }
  return { ok: true, retryAfter: 0 };
}

export function cleanupRateLimits() {
  const now = Date.now();
  for (const [key, bucket] of buckets) {
    if (bucket.resetAt <= now) buckets.delete(key);
  }
}
