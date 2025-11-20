import { getCategories } from "@/server/actions/categories";
import { auth, hasPermissionAdmin } from "@/lib/auth";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { CategoryTable } from "@/components/categories/category-table";
import { columns } from "@/components/categories/category-table-columns";
import { Separator } from "@/components/ui/separator";

export default async function CategoriesPage() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) {
    redirect("/login");
  }

  const canList = await hasPermissionAdmin(session.user.id, "category", "list");
  if (!canList) {
    redirect("/admin/unauthorized");
  }

  const canCreate = await hasPermissionAdmin(session.user.id, "category", "create");

  // Fetch all categories for now, filtering can be added later if needed
  const data = await getCategories();

  return (
    <div className="flex flex-col gap-4 p-4 md:p-6">
      <div className="flex items-center justify-between">
        <div className="space-y-1">
          <h2 className="text-2xl font-semibold tracking-tight">Categories</h2>
          <p className="text-sm text-muted-foreground">
            Manage categories for articles and galleries.
          </p>
        </div>
      </div>
      <Separator />
      <CategoryTable data={data as any} columns={columns} canCreate={canCreate} />
    </div>
  );
}
