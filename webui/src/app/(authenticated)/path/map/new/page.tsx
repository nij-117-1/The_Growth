import type { Metadata } from "next";
import { Plus } from "lucide-react";
import { PageHeader } from "@/features/common/components/page-header";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { SetupForm } from "@/features/path/map/components/SetupForm";

export const dynamic = "force-dynamic";
/** An AI draft searches the web and then calls the model. */
export const maxDuration = 300;

export const metadata: Metadata = { title: "New path | My Path" };

export default async function NewPathPage() {
  await validateIdentity();
  return (
    <>
      <SetPageTitle title="" />
      <div className="mx-auto w-full max-w-2xl space-y-5">
        <PageHeader icon={Plus} title="New path" description="Your other paths stay as they are." />
        <SetupForm canCancel />
      </div>
    </>
  );
}
