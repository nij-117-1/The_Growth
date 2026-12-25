// src/app/(authenticated)/agent-builder/profile/page.tsx
/** The signed-in user's profile.md, shared by the agents that have "profile" on. */
import { UserRound } from "lucide-react";
import { loadProfile } from "@/features/agent-builder/actions/memory-actions";
import { ProfileEditor } from "@/features/agent-builder/components/memory/profile-editor";
import { PHONE_PAGE } from "@/features/agent-builder/components/phone-page";
import { PageHeader } from "@/features/common/components/page-header";

export const dynamic = "force-dynamic";

export default async function ProfilePage() {
  const profile = await loadProfile();

  return (
    <div className={PHONE_PAGE}>
      <PageHeader icon={UserRound} title="My profile" description="Tell your agents who you are once, instead of in every chat." />
      <ProfileEditor initial={profile} />
    </div>
  );
}
