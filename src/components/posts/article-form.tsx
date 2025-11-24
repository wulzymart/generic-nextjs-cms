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
import { renderToHTMLString, renderToMarkdown, renderToReactElement } from '@tiptap/static-renderer'
import { Article } from "@/server/actions/articles";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { createArticle, updateArticle } from "@/server/actions/articles";
import { Loader2, Check, ChevronsUpDown, X, Image as ImageIcon, Upload } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { FileSelector } from "@/components/file-manager/file-selector";
import { FileUploader } from "@/components/file-manager/file-uploader";
import { localAdapter } from "@/adapters/local-adapter";
import { Editor, extensions } from "@/components/editor/editor";
import { FileItem } from "@/types/file-manager/file-manager-types";

import { Calendar } from "@/components/ui/calendar";
import { format } from "date-fns";
import { CalendarIcon } from "lucide-react";

const formSchema = z.object({
  title: z.string().min(2, {
    message: "Title must be at least 2 characters.",
  }),
  slug: z.string().min(2, {
    message: "Slug must be at least 2 characters.",
  }),
  content: z.any(),
  excerpt: z.string().optional(),
  categoryIds: z.array(z.string()),
  featuredImage: z.string().optional(),
  seoTitle: z.string().optional(),
  seoDescription: z.string().optional(),
  seoKeywords: z.string().optional(),
  ogImage: z.string().optional(),
  scheduledAt: z.date().optional(),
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
  const [isSelectorOpen, setIsSelectorOpen] = useState(false);
  const [isUploaderOpen, setIsUploaderOpen] = useState(false);
  const [uploadedFiles, setUploadedFiles] = useState<FileItem[]>([]);

  const handleImageSelect = (files: string[]) => {
    // FileSelector returns array of paths/urls. 
    // Since we want the URL, and FileSelector usually returns paths or IDs depending on implementation,
    // let's assume it returns the full URL or path we can use.
    // Based on FileSelector implementation, it calls onSelect with string[].
    if (files.length > 0) {
        // We need to ensure we get a usable URL. 
        // If the selector returns just the path, we might need to prepend /api/media
        // But let's assume the selector returns what we need or we can just use the path.
        // Actually, looking at FileSelector, it passes file.url or file.path.
        // Let's update the form value.
        form.setValue("featuredImage", files[0], { shouldDirty: true });
        setIsSelectorOpen(false);
    }
  };

  const handleUploadComplete = (files?: FileItem[]) => {
    if (files && files.length > 0) {
      form.setValue("featuredImage", files[0].url, { shouldDirty: true });
      setIsUploaderOpen(false);
      toast.success("Image uploaded and selected");
    }
  };

  const getDefaultContent = () => {
    if (!initialData?.content) return "";
    try {
      const parsed = JSON.parse(initialData.content);
      if (parsed && typeof parsed === "object" && parsed.type === "doc") {
        return parsed;
      }
    } catch (e) {
      // Not JSON, return as string
    }
    return initialData.content;
  };

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      title: initialData?.title || "",
      slug: initialData?.slug || "",
      content: getDefaultContent(),
      excerpt: initialData?.excerpt || "",
      categoryIds: initialData?.categories?.map((c) => c.category.id) || [],
      featuredImage: initialData?.featuredImage || "",
      seoTitle: initialData?.seoTitle || "",
      seoDescription: initialData?.seoDescription || "",
      seoKeywords: initialData?.seoKeywords?.join(", ") || "",
      ogImage: initialData?.ogImage || "",
      scheduledAt: initialData?.scheduledAt ? new Date(initialData.scheduledAt) : undefined,
    },
  });
  const content = form.watch("content");

  async function onSubmit(values: z.infer<typeof formSchema>) {
    setIsLoading(true);
    try {
      const contentToSave = typeof values.content === "object" ? JSON.stringify(values.content) : values.content;
      const data = { ...values, content: contentToSave, action };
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
    <>
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          <div className="col-span-2 space-y-4">
            <FormField
              control={form.control}
              name="title"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Title <span className="text-destructive">*</span></FormLabel>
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
                  <FormLabel>Slug <span className="text-destructive">*</span></FormLabel>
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
                    <FormLabel>Content <span className="text-destructive">*</span></FormLabel>
                    <FormControl>
                      <Editor 
                        value={field.value} 
                        onChange={field.onChange} 
                        placeholder="Write your article content here..."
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
                    
                    <div className="pt-4 border-t mt-2">
                      <FormField
                        control={form.control}
                        name="scheduledAt"
                        render={({ field }) => (
                          <FormItem className="flex flex-col">
                            <FormLabel>Schedule Publish</FormLabel>
                            <Popover>
                              <PopoverTrigger asChild>
                                <FormControl>
                                  <Button
                                    variant={"outline"}
                                    className={cn(
                                      "w-full pl-3 text-left font-normal",
                                      !field.value && "text-muted-foreground"
                                    )}
                                  >
                                    {field.value ? (
                                      format(field.value, "PPP")
                                    ) : (
                                      <span>Pick a date</span>
                                    )}
                                    <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                                  </Button>
                                </FormControl>
                              </PopoverTrigger>
                              <PopoverContent className="w-auto p-0" align="start">
                                <Calendar
                                  mode="single"
                                  selected={field.value}
                                  onSelect={field.onChange}
                                  disabled={(date) =>
                                    date < new Date()
                                  }
                                  initialFocus
                                />
                              </PopoverContent>
                            </Popover>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <Button
                        type="submit"
                        variant="outline"
                        className="w-full mt-2"
                        onClick={() => setAction("SCHEDULE")}
                        disabled={isLoading || !form.getValues("scheduledAt")}
                      >
                        {isLoading && action === "SCHEDULE" && (
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        )}
                        Schedule
                      </Button>
                    </div>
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
                name="categoryIds"
                render={({ field }) => (
                  <FormItem className="flex flex-col">
                    <FormLabel>Categories <span className="text-destructive">*</span></FormLabel>
                    <Popover>
                      <PopoverTrigger asChild>
                        <FormControl>
                          <Button
                            variant="outline"
                            role="combobox"
                            className={cn(
                              "w-full justify-between",
                              !field.value?.length && "text-muted-foreground"
                            )}
                          >
                            {field.value?.length > 0
                              ? `${field.value.length} selected`
                              : "Select categories"}
                            <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                          </Button>
                        </FormControl>
                      </PopoverTrigger>
                      <PopoverContent className="w-[200px] p-0">
                        <Command>
                          <CommandInput placeholder="Search category..." />
                          <CommandList>
                            <CommandEmpty>No category found.</CommandEmpty>
                            <CommandGroup>
                              {categories.map((category) => (
                                <CommandItem
                                  value={category.name}
                                  key={category.id}
                                  onSelect={() => {
                                    const current = field.value || [];
                                    const isSelected = current.includes(category.id);
                                    if (isSelected) {
                                      form.setValue(
                                        "categoryIds",
                                        current.filter((id) => id !== category.id)
                                      );
                                    } else {
                                      form.setValue("categoryIds", [...current, category.id]);
                                    }
                                  }}
                                >
                                  <Check
                                    className={cn(
                                      "mr-2 h-4 w-4",
                                      field.value?.includes(category.id)
                                        ? "opacity-100"
                                        : "opacity-0"
                                    )}
                                  />
                                  {category.name}
                                </CommandItem>
                              ))}
                            </CommandGroup>
                          </CommandList>
                        </Command>
                      </PopoverContent>
                    </Popover>
                    <div className="flex flex-wrap gap-2 mt-2">
                      {field.value?.map((catId) => {
                        const category = categories.find((c) => c.id === catId);
                        return category ? (
                          <Badge key={catId} variant="secondary" className="mr-1">
                            {category.name}
                            <button
                              className="ml-1 ring-offset-background rounded-full outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
                              onKeyDown={(e) => {
                                if (e.key === "Enter") {
                                  const current = field.value || [];
                                  form.setValue(
                                    "categoryIds",
                                    current.filter((id) => id !== catId)
                                  );
                                }
                              }}
                              onMouseDown={(e) => {
                                e.preventDefault();
                                e.stopPropagation();
                              }}
                              onClick={() => {
                                const current = field.value || [];
                                form.setValue(
                                  "categoryIds",
                                  current.filter((id) => id !== catId)
                                );
                              }}
                            >
                              <X className="h-3 w-3 text-muted-foreground hover:text-foreground" />
                            </button>
                          </Badge>
                        ) : null;
                      })}
                    </div>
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
                        <div className="grid grid-cols-2">
                          <Button type="button" variant="outline" onClick={() => setIsUploaderOpen(true)}>Upload</Button>
                          <Button type="button" variant="outline" onClick={() => setIsSelectorOpen(true)}>Select</Button>
                        </div>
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

      <Dialog open={isSelectorOpen} onOpenChange={setIsSelectorOpen}>
        <DialogContent className="max-w-4xl h-[80vh] flex flex-col">
            <DialogHeader>
                <DialogTitle>Select Featured Image</DialogTitle>
            </DialogHeader>
            <div className="flex-1 min-h-0 overflow-hidden">
                <FileSelector 
                    storageAdapter={localAdapter}
                    onSelect={handleImageSelect}
                    fileTypes={["image/jpeg", "image/png", "image/webp", "image/gif"]}
                    rootFolder="/"
                    className="h-full"
                />
            </div>
        </DialogContent>
      </Dialog>

      <Dialog open={isUploaderOpen} onOpenChange={setIsUploaderOpen}>
        <DialogContent className="sm:max-w-md">
            <DialogHeader>
                <DialogTitle>Upload Featured Image</DialogTitle>
            </DialogHeader>
            <FileUploader 
                storageAdapter={localAdapter}
                onUploadComplete={handleUploadComplete}
                allowedFileTypes={["image/jpeg", "image/png", "image/webp", "image/gif"]}
                uploadedFiles={uploadedFiles}
            />
        </DialogContent>
      </Dialog>
    </>
  );
}
