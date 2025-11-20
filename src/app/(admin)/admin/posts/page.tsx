import { getArticles } from "@/server/actions/articles";
import { getCategories } from "@/server/actions/categories";
import { auth, hasPermissionAdmin } from "@/lib/auth";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { ArticleTable } from "@/components/posts/article-table";
import { columns } from "@/components/posts/article-table-columns";
import { Separator } from "@/components/ui/separator";

interface PageProps {
  searchParams: Promise<{
    page?: string;
    limit?: string;
    categoryId?: string;
    status?: string;
    workflowState?: string;
  }>;
}

export default async function PostsPage({ searchParams }: PageProps) {
  const { page, limit, categoryId, status, workflowState } = await searchParams;
  const pageNumber = Number(page) || 1;
  const limitNumber = Number(limit) || 10;

  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) {
    redirect("/login");
  }

  const canListAll = await hasPermissionAdmin(session.user.id, "post", "list-all");
  const canListOwn = await hasPermissionAdmin(session.user.id, "post", "list-own");

  if (!canListAll && !canListOwn) {
    redirect("/admin/unauthorized");
  }

  const canCreate = await hasPermissionAdmin(session.user.id, "post", "create");

  const { data, pageCount, total } = await getArticles({ 
    page: pageNumber, 
    limit: limitNumber,
    categoryId,
    status,
    workflowState
  });

  const categories = await getCategories();

  return (
    <div className="flex flex-col gap-4 p-4 md:p-6">
      <div className="flex items-center justify-between">
        <div className="space-y-1">
          <h2 className="text-2xl font-semibold tracking-tight">Posts</h2>
          <p className="text-sm text-muted-foreground">
            Manage your articles and blog posts.
          </p>
        </div>
      </div>
      <Separator />
      <ArticleTable 
        data={data} 
        columns={columns} 
        canCreate={canCreate} 
        pageCount={pageCount}
        page={pageNumber}
        total={total}
        categories={categories}
        initialFilters={{ categoryId, status, workflowState }}
      />
    </div>
  );
}
