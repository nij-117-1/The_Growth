/** Messages both dashboard modes show: refused admin page, password change, announcement. */
import Link from "next/link";
import { AnnouncementBanner } from "@/features/announcement/announcement-banner";
import { FormMessage } from "@/features/auth/components/form-message";

interface DashboardNoticesProps {
  denied: boolean;
  mustChangePassword: boolean;
  announcement: string | null;
}

export function DashboardNotices({ denied, mustChangePassword, announcement }: DashboardNoticesProps) {
  return (
    <>
      {denied && <FormMessage tone="info">That page is for admins. Ask one if you need access.</FormMessage>}
      {mustChangePassword && (
        <FormMessage tone="info">
          An admin set your password.{" "}
          <Link href="/settings/account" className="font-medium text-primary underline underline-offset-4 pointer-coarse:py-3.5">Change it now</Link>.
        </FormMessage>
      )}
      {announcement !== null && <AnnouncementBanner markdown={announcement} />}
    </>
  );
}
