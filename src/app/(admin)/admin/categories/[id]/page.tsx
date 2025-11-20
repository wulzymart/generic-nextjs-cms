import { CategoryForm } from "@/components/categories/category-form";
import { getCategory } from "@/server/actions/categories";
import { auth, hasPermissionAdmin } from "@/lib/auth";
import { headers } from "next/headers";
import { redirect, notFound } from "next/navigation";
import { Separator } from "@/components/ui/separator";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function EditCategoryPage({ params }: PageProps) {
  const { id } = await params;
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) {
    redirect("/login");
  }

  const canUpdate = await hasPermissionAdmin(session.user.id, "category", "update");
  if (!canUpdate) {
    redirect("/admin/unauthorized");
  }

  const category = await getCategory(id);
  
  if (!category) {
    notFound();
  }

  return (
    <div className="flex flex-col gap-4 p-4 md:p-6">
      <div className="flex items-center justify-between">
        <div className="space-y-1">
          <h2 className="text-2xl font-semibold tracking-tight">Edit Category</h2>
          <p className="text-sm text-muted-foreground">
            Edit category details.
          </p>
        </div>
      </div>
      <Separator />
      <CategoryForm initialData={category as any} />
    </div>
  );
}
