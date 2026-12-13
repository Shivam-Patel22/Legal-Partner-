interface RateLimitRecord {
  timestamps: number[];
}

export class InMemoryRateLimiter {
  private store: Map<string, RateLimitRecord> = new Map();
  private lastPrune: number = Date.now();

  check(key: string, maxRequests: number, windowMs: number): { allowed: boolean; retryAfterSeconds: number } {
    const now = Date.now();
    this.maybePrune(windowMs, now);

    let record = this.store.get(key);
    if (!record) {
      record = { timestamps: [] };
      this.store.set(key, record);
    }

    // Retain only timestamps within the sliding window
    const windowStart = now - windowMs;
    record.timestamps = record.timestamps.filter((ts) => ts > windowStart);

    if (record.timestamps.length >= maxRequests) {
      const oldestInWindow = record.timestamps[0];
      const retryAfterSeconds = Math.max(1, Math.ceil((oldestInWindow + windowMs - now) / 1000));
      return { allowed: false, retryAfterSeconds };
    }

    record.timestamps.push(now);
    return { allowed: true, retryAfterSeconds: 0 };
  }

  reset(): void {
    this.store.clear();
  }

  private maybePrune(windowMs: number, now: number): void {
    if (now - this.lastPrune > 60000) {
      this.lastPrune = now;
      const windowStart = now - windowMs;
      for (const [key, record] of this.store.entries()) {
        record.timestamps = record.timestamps.filter((ts) => ts > windowStart);
        if (record.timestamps.length === 0) {
          this.store.delete(key);
        }
      }
    }
  }
}

export const signupRateLimiter = new InMemoryRateLimiter();
export const loginRateLimiter = new InMemoryRateLimiter();
export const accountUpdateRateLimiter = new InMemoryRateLimiter();
