import { db } from "@/db";
import { articles } from "@/db/schema";
import { eq, lte, and } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";

export async function GET(request: Request) {
  // Verify cron secret if needed (optional for now, but recommended for production)
  // const authHeader = request.headers.get("authorization");
  // if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
  //   return new Response("Unauthorized", { status: 401 });
  // }

  try {
    const now = new Date();

    // Find articles that are scheduled and due for publishing
    const scheduledArticles = await db
      .select()
      .from(articles)
      .where(
        and(
          eq(articles.status, "SCHEDULED"),
          lte(articles.scheduledAt, now)
        )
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
          publishedAt: now, // Or use scheduledAt if we want to respect the exact time
          updatedAt: now,
        })
        .where(eq(articles.id, article.id));
      
      publishedIds.push(article.id);
    }

    revalidatePath("/admin/posts");
    // Also revalidate public pages if necessary
    // revalidatePath("/"); 
    // revalidatePath("/blog");

    return NextResponse.json({
      message: `Published ${publishedIds.length} articles`,
      publishedIds,
    });
  } catch (error) {
    console.error("Error publishing scheduled articles:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}
