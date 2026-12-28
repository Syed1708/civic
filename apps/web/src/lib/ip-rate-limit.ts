import "server-only";
import { prisma } from "@civic/db";

const STALE_ROW_MS = 24 * 60 * 60 * 1000;

export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for") ?? "";
  return forwarded.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "unknown";
}

export interface RateLimitResult {
  allowed: boolean;
  retryAfterSeconds: number;
}

async function pruneStaleRows(now: bigint): Promise<void> {
  if (Math.random() > 0.02) return;
  try {
    await prisma.rateLimit.deleteMany({
      where: { lastRequest: { lt: now - BigInt(STALE_ROW_MS) } },
    });
  } catch (error) {
    console.error("Rate limit prune error", error);
  }
}

/**
 * Atomic fixed-window limiter backed by the RateLimit table.
 * A row counts requests for one key within `windowMs`; once the window
 * elapses the counter resets on the next request.
 */
export async function consumeRateLimit(
  key: string,
  max: number,
  windowMs: number,
): Promise<RateLimitResult> {
  const nowMs = Date.now();
  const now = BigInt(nowMs);
  const window = BigInt(windowMs);

  try {
    const incremented = await prisma.rateLimit.updateMany({
      where: { key, lastRequest: { gt: now - window }, count: { lt: max } },
      data: { count: { increment: 1 }, lastRequest: now },
    });
    if (incremented.count > 0) return { allowed: true, retryAfterSeconds: 0 };

    const reset = await prisma.rateLimit.updateMany({
      where: { key, lastRequest: { lte: now - window } },
      data: { count: 1, lastRequest: now },
    });
    if (reset.count > 0) {
      void pruneStaleRows(now);
      return { allowed: true, retryAfterSeconds: 0 };
    }

    try {
      await prisma.rateLimit.create({ data: { key, count: 1, lastRequest: now } });
      void pruneStaleRows(now);
      return { allowed: true, retryAfterSeconds: 0 };
    } catch (error) {
      if ((error as { code?: string }).code !== "P2002") throw error;
      const row = await prisma.rateLimit.findUnique({ where: { key } });
      if (!row) return { allowed: true, retryAfterSeconds: 0 };
      if (nowMs - Number(row.lastRequest) >= windowMs) {
        const retried = await prisma.rateLimit.updateMany({
          where: { key, lastRequest: row.lastRequest },
          data: { count: 1, lastRequest: now },
        });
        if (retried.count > 0) return { allowed: true, retryAfterSeconds: 0 };
      }
    }

    const current = await prisma.rateLimit.findUnique({ where: { key } });
    const retryAfterMs = current ? Number(current.lastRequest) + windowMs - nowMs : windowMs;
    return {
      allowed: false,
      retryAfterSeconds: Math.max(1, Math.ceil(retryAfterMs / 1000)),
    };
  } catch (error) {
    console.error("Rate limit error", error);
    return { allowed: true, retryAfterSeconds: 0 };
  }
}

export async function checkRateLimit(key: string, max: number, windowMs: number): Promise<boolean> {
  return (await consumeRateLimit(key, max, windowMs)).allowed;
}

/** Better Auth rateLimit.customStorage adapter backed by the same table. */
export const betterAuthRateLimitStorage = {
  async consume(key: string, rule: { window: number; max: number }) {
    const result = await consumeRateLimit(`ba:${key}`, rule.max, rule.window * 1000);
    return {
      allowed: result.allowed,
      retryAfter: result.allowed ? null : result.retryAfterSeconds,
    };
  },
};
