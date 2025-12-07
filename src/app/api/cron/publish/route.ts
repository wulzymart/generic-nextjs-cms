import { db } from "@/db";
import { articles } from "@/db/schema";
import { eq, lte, and } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import {
  rateLimiter,
  RATE_LIMITS,
  getClientIp,
} from "@/lib/security/rate-limiter";
import {
  logSuspiciousActivity,
  logAdminAction,
} from "@/lib/security/audit-logger";

export async function GET(request: Request) {
  const ip = getClientIp(request);

  // Rate limiting
  const { limited } = await rateLimiter.check(ip, RATE_LIMITS.CRON);
  if (limited) {
    logSuspiciousActivity(
      "Rate limit exceeded on CRON endpoint",
      undefined,
      ip,
      { endpoint: "/api/cron/publish" }
    );
    return new NextResponse("Too many requests", { status: 429 });
  }

  // Verify CRON secret
  const authHeader = request.headers.get("authorization");
  const cronSecret = process.env.CRON_SECRET;

  if (!cronSecret) {
    // If no CRON_SECRET is set, reject the request
    console.error("CRON_SECRET not configured");
    return new NextResponse("Service misconfigured", { status: 500 });
  }

  if (authHeader !== `Bearer ${cronSecret}`) {
    logSuspiciousActivity("Unauthorized CRON access attempt", undefined, ip, {
      endpoint: "/api/cron/publish",
      authHeader: authHeader?.substring(0, 20),
    });
    return new NextResponse("Unauthorized", { status: 401 });
  }

  try {
    const now = new Date();

    // Find articles that are scheduled and due for publishing
    const scheduledArticles = await db
      .select()
      .from(articles)
      .where(
        and(eq(articles.status, "SCHEDULED"), lte(articles.scheduledAt, now))
      );

    if (scheduledArticles.length === 0) {
      return NextResponse.json({ message: "No articles to publish" });
    }

    const publishedIds = [];

    for (const article of scheduledArticles) {
      await db
        .update(articles)
        .set({
          status: "PUBLISHED",
          publishedAt: now,
          updatedAt: now,
        })
        .where(eq(articles.id, article.id));

      publishedIds.push(article.id);
    }

    // Log admin action
    logAdminAction(
      "CRON_PUBLISH_ARTICLES",
      "system",
      {
        articlesPublished: publishedIds.length,
        articleIds: publishedIds,
      },
      ip
    );

    revalidatePath("/admin/posts");

    return NextResponse.json({
      message: `Published ${publishedIds.length} articles`,
      publishedIds,
    });
  } catch (error) {
    console.error("Error publishing scheduled articles:", error);
    return NextResponse.json(
      { error: "Failed to publish articles" },
      { status: 500 }
    );
  }
}
