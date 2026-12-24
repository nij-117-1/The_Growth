"use client";

/** Password change and "sign out other devices" for password accounts. */
import { useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { changeOwnPassword, signOutOtherSessions, type AccountResult } from "@/features/auth/actions/account";
import { passwordError } from "@/features/auth/lib/policy";
import { PasswordInput } from "@/features/auth/components/password-input";
import { PasswordRules } from "@/features/auth/components/password-rules";
import { FormMessage } from "@/features/auth/components/form-message";

export function AccountSecurity() {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [result, setResult] = useState<AccountResult | null>(null);
  const [sessionNote, setSessionNote] = useState<AccountResult | null>(null);
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  function submit(event: FormEvent) {
    event.preventDefault();
    const invalid = !current ? "Enter your current password." : passwordError(next);
    if (invalid) return setResult({ success: false, field: current ? "next" : "current", error: invalid });
    startTransition(async () => {
      const outcome = await changeOwnPassword(current, next);
      setResult(outcome);
      if (outcome.success) {
        setCurrent("");
        setNext("");
        router.refresh();
      }
    });
  }

  const field = result && !result.success ? result.field : undefined;

  return (
    <>
      <section aria-labelledby="password-heading" className="rounded-xl border border-border bg-card p-4 sm:p-5">
        <h2 id="password-heading" className="text-lg font-semibold">Password</h2>
        <p className="mb-4 text-sm text-muted-foreground">Changing it signs you out on your other devices.</p>
        <form onSubmit={submit} className="max-w-sm space-y-4">
          {result && (
            <FormMessage tone={result.success ? "success" : "error"}>
              {result.success ? "Password changed." : result.error}
            </FormMessage>
          )}
          <div className="space-y-2">
            <Label htmlFor="current-password">Current password</Label>
            <PasswordInput id="current-password" autoComplete="current-password" value={current} onChange={(e) => setCurrent(e.target.value)} aria-invalid={field === "current"} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="new-password">New password</Label>
            <PasswordInput id="new-password" autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} aria-invalid={field === "next"} aria-describedby="new-password-rules" />
            <PasswordRules id="new-password-rules" password={next} />
          </div>
          <Button type="submit" disabled={pending} className="h-11 w-full sm:h-9 sm:w-auto max-lg:pointer-coarse:h-11">
            {pending && <Loader2 className="size-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />}
            Change password
          </Button>
        </form>
      </section>

      <section aria-labelledby="sessions-heading" className="rounded-xl border border-border bg-card p-4 sm:p-5">
        <h2 id="sessions-heading" className="text-lg font-semibold">Sessions</h2>
        <p className="mb-4 text-sm text-muted-foreground">Lost a device or used a shared computer? End every other session. This one stays.</p>
        {sessionNote && (
          <div className="mb-3">
            <FormMessage tone={sessionNote.success ? "success" : "error"}>
              {sessionNote.success ? "Other devices are signed out." : sessionNote.error}
            </FormMessage>
          </div>
        )}
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="outline" disabled={pending} className="h-11 w-full sm:h-9 sm:w-auto max-lg:pointer-coarse:h-11">Sign out other devices</Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Sign out other devices?</AlertDialogTitle>
              <AlertDialogDescription>They will need your password to get back in.</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel className="h-11 sm:h-9 max-lg:pointer-coarse:h-11">Cancel</AlertDialogCancel>
              <AlertDialogAction className="h-11 sm:h-9 max-lg:pointer-coarse:h-11" onClick={() => startTransition(async () => setSessionNote(await signOutOtherSessions()))}>
                Sign them out
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </section>
    </>
  );
}
