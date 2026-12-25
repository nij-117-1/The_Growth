// src/features/tools/reminders/components/AlertStatus.tsx
"use client";

import { Bell, BellOff, BellRing } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { requestNotifyPermission, showBrowserNotification, type NotifyPermission } from "../lib/browser-notify";

const HEADLINE: Record<NotifyPermission, string> = {
  granted: "System notifications are on",
  default: "System notifications are not on yet",
  denied: "System notifications are blocked. Allow them for this site in your browser settings.",
  unsupported: "This browser cannot show system notifications, so alerts appear on this page only.",
};

interface AlertStatusProps {
  permission: NotifyPermission;
  onPermissionChange: () => void;
}

/** Says plainly when a reminder can and cannot reach the user, and lets them check it. */
export function AlertStatus({ permission, onPermissionChange }: AlertStatusProps) {
  const Icon = permission === "granted" ? BellRing : permission === "default" ? Bell : BellOff;

  async function allow() {
    await requestNotifyPermission();
    onPermissionChange();
  }

  function test() {
    const shown = showBrowserNotification("Test reminder", "This is how a reminder reaches you.");
    toast("Test reminder", {
      description: shown
        ? "Also sent as a system notification. If you did not see it, check your device's notification settings."
        : "Shown on this page only. No system notification was sent.",
    });
  }

  return (
    <section aria-label="How alerts reach you" className="flex flex-col gap-3 rounded-xl border p-4 sm:flex-row sm:items-center">
      <Icon aria-hidden className="hidden size-5 shrink-0 text-muted-foreground sm:block" />
      <div className="min-w-0 flex-1 space-y-1 text-sm">
        <p role="status" className="font-medium">{HEADLINE[permission]}</p>
        <p className="text-muted-foreground">
          Reminders fire on any page while this app is open in a tab. A background tab is fine, though it can run a
          minute late. Closing every tab of the app, or a sleeping device, stops them. For bedtime or teeth, use the calendar button on a reminder to add it to your phone or computer calendar.
        </p>
      </div>
      <div className="flex flex-col gap-2 sm:flex-row">
        {permission === "default" ? (
          <Button variant="outline" className="h-11 md:h-8" onClick={() => void allow()}>
            Allow notifications
          </Button>
        ) : null}
        <Button variant="ghost" className="h-11 md:h-8" onClick={test}>
          Send a test
        </Button>
      </div>
    </section>
  );
}
