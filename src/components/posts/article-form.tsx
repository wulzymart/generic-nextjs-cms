"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Article } from "@/server/actions/articles";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { createArticle, updateArticle } from "@/server/actions/articles";
import { Loader2 } from "lucide-react";

const formSchema = z.object({
  title: z.string().min(2, {
    message: "Title must be at least 2 characters.",
  }),
  slug: z.string().min(2, {
    message: "Slug must be at least 2 characters.",
  }),
  content: z.string().min(10, {
    message: "Content must be at least 10 characters.",
  }),
  excerpt: z.string().optional(),
  categoryId: z.string().uuid({
    message: "Please select a category.",
  }),
  featuredImage: z.string().optional(),
  seoTitle: z.string().optional(),
  seoDescription: z.string().optional(),
  seoKeywords: z.string().optional(),
  ogImage: z.string().optional(),
});

interface ArticleFormProps {
  initialData?: Article | null;
  categories: { id: string; name: string }[];
  canPublish: boolean;
}

export function ArticleForm({ initialData, categories, canPublish }: ArticleFormProps) {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [action, setAction] = useState<"DRAFT" | "PUBLISH" | "SCHEDULE" | "SUBMIT_REVIEW">("DRAFT");

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      title: initialData?.title || "",
      slug: initialData?.slug || "",
      content: initialData?.content || "",
      excerpt: initialData?.excerpt || "",
      categoryId: initialData?.categoryId || "",
      featuredImage: initialData?.featuredImage || "",
      seoTitle: initialData?.seoTitle || "",
      seoDescription: initialData?.seoDescription || "",
      seoKeywords: initialData?.seoKeywords?.join(", ") || "",
      ogImage: initialData?.ogImage || "",
    },
  });

  async function onSubmit(values: z.infer<typeof formSchema>) {
    setIsLoading(true);
    try {
      const data = { ...values, action };
      if (initialData) {
        await updateArticle(initialData.id, data);
        toast.success("Article updated successfully");
      } else {
        await createArticle(data);
        toast.success("Article created successfully");
      }
      router.push("/admin/posts");
      router.refresh();
    } catch (error) {
      console.error(error);
      toast.error("Something went wrong");
    } finally {
      setIsLoading(false);
    }
  }

  const handleTitleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    form.setValue("title", e.target.value);
    if (!initialData) {
      form.setValue("slug", e.target.value.toLowerCase().replace(/ /g, "-").replace(/[^\w-]+/g, ""));
    }
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          <div className="col-span-2 space-y-4">
            <FormField
              control={form.control}
              name="title"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Title</FormLabel>
                  <FormControl>
                    <Input placeholder="Article title" {...field} onChange={(e) => {
                      field.onChange(e);
                      handleTitleChange(e);
                    }} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="slug"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Slug</FormLabel>
                  <FormControl>
                    <Input placeholder="article-slug" {...field} />
                  </FormControl>
                  <FormDescription>
                    The URL-friendly name of the article.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="content"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Content</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Write your article content here..."
                      className="min-h-[300px]"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="excerpt"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Excerpt</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Short summary of the article"
                      className="min-h-[100px]"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
          <div className="space-y-4">
            <div className="rounded-lg border p-4 space-y-4">
              <h3 className="font-medium">Publishing</h3>
              <div className="flex flex-col gap-2">
                {canPublish ? (
                  <>
                    <Button
                      type="submit"
                      onClick={() => setAction("PUBLISH")}
                      disabled={isLoading}
                    >
                      {isLoading && action === "PUBLISH" && (
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      )}
                      Publish Now
                    </Button>
                    <Button
                      type="submit"
                      variant="secondary"
                      onClick={() => setAction("DRAFT")}
                      disabled={isLoading}
                    >
                      {isLoading && action === "DRAFT" && (
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      )}
                      Save Draft
                    </Button>
                    {/* TODO: Add Schedule button with date picker */}
                  </>
                ) : (
                  <>
                    <Button
                      type="submit"
                      onClick={() => setAction("SUBMIT_REVIEW")}
                      disabled={isLoading}
                    >
                      {isLoading && action === "SUBMIT_REVIEW" && (
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      )}
                      Submit for Review
                    </Button>
                    <Button
                      type="submit"
                      variant="secondary"
                      onClick={() => setAction("DRAFT")}
                      disabled={isLoading}
                    >
                      {isLoading && action === "DRAFT" && (
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      )}
                      Save Draft
                    </Button>
                  </>
                )}
              </div>
            </div>

            <div className="rounded-lg border p-4 space-y-4">
              <FormField
                control={form.control}
                name="categoryId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Category</FormLabel>
                    <Select
                      onValueChange={field.onChange}
                      defaultValue={field.value}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select a category" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {categories.map((category) => (
                          <SelectItem key={category.id} value={category.id}>
                            {category.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="rounded-lg border p-4 space-y-4">
              <FormField
                control={form.control}
                name="featuredImage"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Featured Image</FormLabel>
                    <FormControl>
                      <div className="flex flex-col gap-2">
                        <Input placeholder="Image URL (placeholder)" {...field} />
                        {field.value && (
                          <div className="relative aspect-video w-full overflow-hidden rounded-lg border bg-muted">
                             {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={field.value}
                              alt="Featured"
                              className="object-cover w-full h-full"
                            />
                          </div>
                        )}
                      </div>
                    </FormControl>
                    <FormDescription>
                      Enter an image URL for now. File upload coming soon.
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="rounded-lg border p-4 space-y-4">
              <h3 className="font-medium">SEO Settings</h3>
              <FormField
                control={form.control}
                name="seoTitle"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>SEO Title</FormLabel>
                    <FormControl>
                      <Input placeholder="SEO Title (defaults to title)" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="seoDescription"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>SEO Description</FormLabel>
                    <FormControl>
                      <Textarea placeholder="SEO Description" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="seoKeywords"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Keywords</FormLabel>
                    <FormControl>
                      <Input placeholder="keyword1, keyword2, ..." {...field} />
                    </FormControl>
                    <FormDescription>Comma separated keywords</FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="ogImage"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>OG Image</FormLabel>
                    <FormControl>
                      <Input placeholder="OG Image URL (defaults to featured)" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
          </div>
        </div>
      </form>
    </Form>
  );
}
