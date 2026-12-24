// src/features/admin/components/PageForm.tsx
/**
 * Form component for page CRUD operations.
 * Handles validation, tag input, and supports both internal and external URLs.
 */

"use client";

import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { FormSection } from "@/components/ui/form-layout";
import { PageFormData } from "../actions/page-actions";
import { Loader2, X, Globe, Link as LinkIcon } from "lucide-react";

const formSchema = z.object({
  id: z.string().optional(),
  title: z.string().min(2, "Title must be at least 2 characters"),
  description: z.string().min(10, "Description must be at least 10 characters"),
  href: z.string().regex(/^(\/(?!\/)|https?:\/\/)\S*$/i, "Use a path starting with / or a full http(s) URL"),
  category: z.string().min(1, "Category is required"),
  tags: z.array(z.string()).min(1, "At least one tag is required"),
});

interface PageFormProps {
  initialData?: Partial<PageFormData>;
  onSubmit: (data: PageFormData) => Promise<{ success: boolean; error?: string }>;
  onCancel: () => void;
}

const SAVE_FAILED = "Could not save the page. Check the fields and try again.";

export function PageForm({ initialData, onSubmit, onCancel }: PageFormProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [tagInput, setTagInput] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

  const form = useForm<PageFormData>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      id: initialData?.id || "",
      title: initialData?.title || "",
      description: initialData?.description || "",
      href: initialData?.href || "",
      category: initialData?.category || "",
      tags: initialData?.tags || [],
    },
  });

  const { errors } = form.formState;
  const tags = useWatch({ control: form.control, name: "tags" }) ?? [];
  const href = useWatch({ control: form.control, name: "href" }) ?? "";
  const isExternal = href.startsWith("http");

  const addTag = () => {
    const newTag = tagInput.trim().toLowerCase().replace(/\s+/g, '-');
    if (!newTag) return;
    if (!tags.includes(newTag)) {
      form.setValue("tags", [...tags, newTag]);
    }
    setTagInput("");
  };

  const handleAddTag = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && tagInput.trim()) {
      e.preventDefault();
      addTag();
    }
  };

  const removeTag = (tagToRemove: string) => {
    form.setValue("tags", tags.filter((tag) => tag !== tagToRemove));
  };

  const handleSubmit = async (data: PageFormData) => {
    setIsSubmitting(true);
    setFormError(null);
    try {
      const result = await onSubmit(data);
      if (result.success) {
        onCancel();
      } else {
        setFormError(result.error ?? SAVE_FAILED);
      }
    } catch {
      setFormError(SAVE_FAILED);
    } finally {
      setIsSubmitting(false);
    }
  };

  const fieldError = (name: keyof PageFormData, id: string) =>
    errors[name] ? (
      <p id={id} className="text-sm text-destructive">{errors[name]?.message}</p>
    ) : null;

  return (
    <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-6">
      <FormSection title="Basics" description="How the page appears in navigation and search.">
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="title">Page Title *</Label>
            <Input
              id="title"
              className="max-lg:pointer-coarse:h-11"
              placeholder="e.g., SEO Analytics Tool"
              aria-invalid={!!errors.title}
              aria-describedby={errors.title ? "title-error" : undefined}
              {...form.register("title")}
            />
            {fieldError("title", "title-error")}
          </div>

          <div className="space-y-2">
            <Label htmlFor="category">Category *</Label>
            <Input
              id="category"
              className="max-lg:pointer-coarse:h-11"
              placeholder="e.g., Marketing"
              aria-invalid={!!errors.category}
              aria-describedby={errors.category ? "category-error" : undefined}
              {...form.register("category")}
            />
            {fieldError("category", "category-error")}
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="href" className="flex flex-wrap items-center gap-2">
            URL / Link *
            {isExternal ? (
              <span className="flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-xs text-primary">
                <Globe aria-hidden className="h-3 w-3" />
                External
              </span>
            ) : (
              <span className="flex items-center gap-1 rounded-full bg-success/10 px-2 py-0.5 text-xs text-success">
                <LinkIcon aria-hidden className="h-3 w-3" />
                Internal
              </span>
            )}
          </Label>
          <Input
            id="href"
            placeholder="https://analytics.example.com or /dashboard/analytics"
            aria-invalid={!!errors.href}
            aria-describedby={errors.href ? "href-hint href-error" : "href-hint"}
            className="font-mono text-base md:text-sm max-lg:pointer-coarse:h-11"
            {...form.register("href")}
          />
          {fieldError("href", "href-error")}
          <p id="href-hint" className="text-xs text-muted-foreground">
            Use a full URL (https://...) for external websites, or a path (/...) for internal pages.
          </p>
        </div>
      </FormSection>

      <FormSection title="Details" description="Shown on the page card and used by search.">
        <div className="space-y-2">
          <Label htmlFor="description">Description *</Label>
          <Textarea
            id="description"
            placeholder="Describe what this page does and who should use it..."
            rows={3}
            aria-invalid={!!errors.description}
            aria-describedby={errors.description ? "description-error" : undefined}
            className="resize-none"
            {...form.register("description")}
          />
          {fieldError("description", "description-error")}
        </div>

        <div className="space-y-3">
          <Label htmlFor="tag-input">
            Tags *
            <span className="text-sm font-normal text-muted-foreground">(Press Enter to add)</span>
          </Label>
          <div
            className="mb-3 flex min-h-10 flex-wrap gap-2 rounded-lg border border-border bg-muted/50 p-2"
            aria-live="polite"
          >
            {tags.length === 0 && (
              <span className="flex items-center px-2 text-sm italic text-muted-foreground">
                No tags added yet
              </span>
            )}
            {tags.map((tag) => (
              <span
                key={tag}
                className="inline-flex items-center gap-1 max-lg:max-w-full max-lg:break-all rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-sm max-lg:min-h-11 max-lg:py-0 max-lg:pr-0 font-medium text-primary animate-in fade-in zoom-in duration-200 motion-reduce:animate-none"
              >
                {tag}
                <button
                  type="button"
                  onClick={() => removeTag(tag)}
                  aria-label={`Remove tag ${tag}`}
                  className="shrink-0 rounded-full p-0.5 transition-colors hover:bg-background/60 hover:text-destructive focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring max-lg:flex max-lg:size-11 max-lg:items-center max-lg:justify-center"
                >
                  <X aria-hidden className="h-3 w-3" />
                </button>
              </span>
            ))}
          </div>
          <div className="flex gap-2">
            <Input
              id="tag-input"
              className="max-lg:pointer-coarse:h-11"
              placeholder="Type tag and press Enter..."
              enterKeyHint="enter"
              value={tagInput}
              onChange={(e) => setTagInput(e.target.value)}
              onKeyDown={handleAddTag}
              aria-invalid={!!errors.tags}
              aria-describedby={errors.tags ? "tags-error" : undefined}
            />
            <Button
              type="button"
              variant="outline"
              onClick={addTag}
              disabled={!tagInput.trim()}
              aria-label="Add tag"
              className="h-11 px-4 lg:hidden"
            >
              Add
            </Button>
          </div>
          {fieldError("tags", "tags-error")}
        </div>
      </FormSection>

      {/* Phones: the error and actions stay pinned to the bottom of the full-screen dialog. */}
      <div className="space-y-6 max-sm:sticky max-sm:bottom-0 max-sm:z-10 max-sm:-mx-4 max-sm:space-y-2 max-sm:bg-popover max-sm:px-4 max-sm:pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        {formError && (
          <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
            {formError}
          </p>
        )}

        <div className="flex gap-3 border-t border-border pt-6 max-sm:pt-3">
          <Button
            type="button"
            variant="outline"
            onClick={onCancel}
            className="h-11 flex-1 sm:h-8 sm:flex-none max-lg:pointer-coarse:h-11"
          >
            Cancel
          </Button>
          <Button
            type="submit"
            disabled={isSubmitting}
            aria-busy={isSubmitting}
            className="h-11 flex-1 gap-2 sm:h-8 sm:flex-none max-lg:pointer-coarse:h-11"
          >
            {isSubmitting && <Loader2 aria-hidden className="h-4 w-4 animate-spin motion-reduce:animate-none" />}
            {isSubmitting ? "Saving..." : initialData?.id ? "Update Page" : "Create Page"}
          </Button>
        </div>
      </div>
    </form>
  );
}
