// src/features/admin/components/PageDialog.tsx
/**
 * Dialog wrapper for the Page Form.
 * Manages modal state for create/edit operations.
 */

"use client";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { PageForm } from "./PageForm";
import { Page } from "@/features/pages/types/page";
import { PageFormData } from "../actions/page-actions";

interface PageDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  page?: Page | null;
  onSubmit: (data: PageFormData) => Promise<{ success: boolean; error?: string }>;
  mode: "create" | "edit";
}

export function PageDialog({ 
  open, 
  onOpenChange, 
  page, 
  onSubmit, 
  mode 
}: PageDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto max-lg:max-h-[90dvh] max-sm:top-0 max-sm:left-0 max-sm:h-dvh max-sm:max-h-dvh max-sm:max-w-full max-sm:translate-x-0 max-sm:translate-y-0 max-sm:content-start max-sm:rounded-none max-sm:overscroll-contain max-sm:scroll-pb-32 max-sm:pt-[max(1rem,env(safe-area-inset-top))] max-sm:pr-[max(1rem,env(safe-area-inset-right))] max-sm:pb-0 max-sm:pl-[max(1rem,env(safe-area-inset-left))] max-sm:[&>[data-slot=dialog-close]]:top-[max(0.5rem,env(safe-area-inset-top))]">
        <DialogHeader className="max-sm:pr-10">
          <DialogTitle>
            {mode === "create" ? "Add New Page" : "Edit Page"}
          </DialogTitle>
          <DialogDescription>
            {mode === "create" 
              ? "Create a new dashboard page or external link. All fields are required." 
              : "Update the page details. Changes will reflect immediately on the dashboard."}
          </DialogDescription>
        </DialogHeader>
        
        <PageForm
          initialData={page || undefined}
          onSubmit={onSubmit}
          onCancel={() => onOpenChange(false)}
        />
      </DialogContent>
    </Dialog>
  );
}