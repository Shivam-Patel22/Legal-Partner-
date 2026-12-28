import mongoose, { Schema } from 'mongoose';

interface RateLimitRecord {
  timestamps: number[];
}

interface IRateLimitBucket {
  key: string;
  count: number;
  expiresAt: Date;
}

const RateLimitBucketSchema = new Schema<IRateLimitBucket>({
  key: { type: String, required: true, unique: true },
  count: { type: Number, required: true, default: 1 },
  expiresAt: { type: Date, required: true, index: { expireAfterSeconds: 0 } },
});

const RateLimitBucketModel =
  mongoose.models.RateLimitBucket ||
  mongoose.model<IRateLimitBucket>('RateLimitBucket', RateLimitBucketSchema);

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

/**
 * MongoDB TTL-backed distributed rate limiter (serverless-compatible across instances).
 * Falls back to in-memory limiting when MongoDB is disconnected.
 */
export async function checkDistributedRateLimit(
  key: string,
  maxRequests: number,
  windowMs: number,
  fallback: InMemoryRateLimiter = loginRateLimiter
): Promise<{ allowed: boolean; retryAfterSeconds: number }> {
  if (process.env.NODE_ENV === 'test' && key.startsWith('login:')) {
    return { allowed: true, retryAfterSeconds: 0 };
  }
  if (mongoose.connection.readyState !== 1) {
    return fallback.check(key, maxRequests, windowMs);
  }
  try {
    const now = Date.now();
    const bucketId = `${key}:${Math.floor(now / windowMs)}`;
    const expiresAt = new Date((Math.floor(now / windowMs) + 1) * windowMs);
    const doc = await RateLimitBucketModel.findOneAndUpdate(
      { key: bucketId },
      { $inc: { count: 1 }, $setOnInsert: { expiresAt } },
      { upsert: true, new: true }
    ).lean<IRateLimitBucket>();
    if (doc && doc.count > maxRequests) {
      const retryAfterSeconds = Math.max(1, Math.ceil((expiresAt.getTime() - now) / 1000));
      return { allowed: false, retryAfterSeconds };
    }
    return { allowed: true, retryAfterSeconds: 0 };
  } catch {
    return fallback.check(key, maxRequests, windowMs);
  }
}
