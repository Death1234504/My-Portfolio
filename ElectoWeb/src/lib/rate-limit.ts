import { createHash } from "node:crypto";
import { prisma } from "@/lib/db";

export async function consumeRateLimit(
  request: Request,
  scope: string,
  limit = 10,
  windowMs = 15 * 60 * 1000,
): Promise<{ allowed: boolean; retryAfterSeconds: number }> {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const address = forwarded || request.headers.get("x-real-ip") || "unknown";
  const key = createHash("sha256").update(`${scope}:${address}`).digest("hex");
  const resetAt = new Date(Date.now() + windowMs);
  const rows = await prisma.$queryRaw<{ attempts: number; resetAt: Date }[]>`
    INSERT INTO "RateLimitEntry" ("key", "attempts", "resetAt", "updatedAt")
    VALUES (${key}, 1, ${resetAt}, NOW())
    ON CONFLICT ("key") DO UPDATE
    SET "attempts" = CASE
          WHEN "RateLimitEntry"."resetAt" <= NOW() THEN 1
          ELSE "RateLimitEntry"."attempts" + 1
        END,
        "resetAt" = CASE
          WHEN "RateLimitEntry"."resetAt" <= NOW() THEN EXCLUDED."resetAt"
          ELSE "RateLimitEntry"."resetAt"
        END,
        "updatedAt" = NOW()
    RETURNING "attempts", "resetAt"
  `;
  const bucket = rows[0];
  if (!bucket) throw new Error("Rate limiter did not return a bucket.");
  return {
    allowed: bucket.attempts <= limit,
    retryAfterSeconds: Math.max(1, Math.ceil((bucket.resetAt.getTime() - Date.now()) / 1000)),
  };
}
