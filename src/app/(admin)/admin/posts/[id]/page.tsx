import { ArticleForm } from "@/components/posts/article-form";
import { getArticle } from "@/server/actions/articles";
import { getCategories } from "@/server/actions/categories";
import { auth, hasPermissionAdmin } from "@/lib/auth";
import { headers } from "next/headers";
import { redirect, notFound } from "next/navigation";
import { Separator } from "@/components/ui/separator";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function EditPostPage({ params }: PageProps) {
  const { id } = await params;
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) {
    redirect("/login");
  }

  // Permission check is handled inside getArticle, but we double check for update specific logic if needed
  // getArticle checks read/list permissions.
  
  const article = await getArticle(id);
  
  if (!article) {
    notFound();
  }

  // Check update permission
  const isAuthor = article.authorId === session.user.id;
  const canUpdateOwn = await hasPermissionAdmin(session.user.id, "post", "update-own");
  const canUpdateAll = await hasPermissionAdmin(session.user.id, "post", "update-all");

  if (isAuthor && !canUpdateOwn) redirect("/admin/unauthorized");
  if (!isAuthor && !canUpdateAll) redirect("/admin/unauthorized");

  const canPublish = await hasPermissionAdmin(session.user.id, "post", "publish");
  const categories = await getCategories("ARTICLE");

  return (
    <div className="flex flex-col gap-4 p-4 md:p-6">
      <div className="flex items-center justify-between">
        <div className="space-y-1">
          <h2 className="text-2xl font-semibold tracking-tight">Edit Post</h2>
          <p className="text-sm text-muted-foreground">
            Edit article content and settings.
          </p>
        </div>
      </div>
      <Separator />
      <ArticleForm 
        initialData={article} 
        categories={categories} 
        canPublish={canPublish} 
      />
    </div>
  );
}
