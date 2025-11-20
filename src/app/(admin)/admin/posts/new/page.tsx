import { ArticleForm } from "@/components/posts/article-form";
import { getCategories } from "@/server/actions/categories";
import { auth, hasPermissionAdmin } from "@/lib/auth";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { Separator } from "@/components/ui/separator";

export default async function NewPostPage() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) {
    redirect("/login");
  }

  const canCreate = await hasPermissionAdmin(session.user.id, "post", "create");
  if (!canCreate) {
    redirect("/admin/unauthorized");
  }

  const canPublish = await hasPermissionAdmin(session.user.id, "post", "publish");
  const categories = await getCategories("ARTICLE");

  return (
    <div className="flex flex-col gap-4 p-4 md:p-6">
      <div className="flex items-center justify-between">
        <div className="space-y-1">
          <h2 className="text-2xl font-semibold tracking-tight">Create Post</h2>
          <p className="text-sm text-muted-foreground">
            Create a new article or blog post.
          </p>
        </div>
      </div>
      <Separator />
      <ArticleForm categories={categories} canPublish={canPublish} />
    </div>
  );
}
