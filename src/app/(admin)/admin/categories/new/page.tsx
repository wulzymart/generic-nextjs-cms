import { CategoryForm } from "@/components/categories/category-form";
import { auth, hasPermissionAdmin } from "@/lib/auth";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { Separator } from "@/components/ui/separator";

export default async function NewCategoryPage() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) {
    redirect("/login");
  }

  const canCreate = await hasPermissionAdmin(session.user.id, "category", "create");
  if (!canCreate) {
    redirect("/admin/unauthorized");
  }

  return (
    <div className="flex flex-col gap-4 p-4 md:p-6">
      <div className="flex items-center justify-between">
        <div className="space-y-1">
          <h2 className="text-2xl font-semibold tracking-tight">Create Category</h2>
          <p className="text-sm text-muted-foreground">
            Add a new category.
          </p>
        </div>
      </div>
      <Separator />
      <CategoryForm />
    </div>
  );
}
