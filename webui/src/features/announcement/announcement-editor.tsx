"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { saveAnnouncement } from "./actions";
import { AnnouncementBanner } from "./announcement-banner";

export function AnnouncementEditor({ initial }: { initial: string }) {
  const [text, setText] = useState(initial);
  const [saved, setSaved] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  function save(value: string) {
    startTransition(async () => {
      const result = await saveAnnouncement(value);
      if (!result.success) return setError(result.error);
      setError(null);
      setText(value.trim());
      setSaved(value.trim());
      toast.success(value.trim() ? "Announcement published." : "Announcement removed.");
      router.refresh();
    });
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Announcement</CardTitle>
        <CardDescription>Shown to everyone at the top of the dashboard. Markdown works: bold, lists and links.</CardDescription>
      </CardHeader>
      <CardContent className="grid gap-3">
        <Label htmlFor="announcement">Message</Label>
        <Textarea className="max-lg:pointer-coarse:text-base" id="announcement" rows={4} maxLength={2000} value={text} onChange={(e) => setText(e.target.value)} aria-describedby="announcement-count" />
        <p id="announcement-count" className="text-xs text-muted-foreground">{text.length} / 2000</p>
        {text.trim() && (
          <>
            <p className="text-sm font-medium">Preview</p>
            <AnnouncementBanner markdown={text} />
          </>
        )}
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      </CardContent>
      <CardFooter className="flex flex-col-reverse justify-between gap-2 sm:flex-row">
        <Button variant="outline" className="h-11 w-full sm:w-auto md:h-8 max-lg:pointer-coarse:h-11" disabled={pending || !saved} onClick={() => { if (window.confirm("Remove the announcement for everyone?")) save(""); }}>
          Remove
        </Button>
        <Button className="h-11 w-full sm:w-auto md:h-8 max-lg:pointer-coarse:h-11" disabled={pending || !text.trim() || text.trim() === saved} onClick={() => save(text)}>
          {pending ? "Saving..." : "Publish"}
        </Button>
      </CardFooter>
    </Card>
  );
}
