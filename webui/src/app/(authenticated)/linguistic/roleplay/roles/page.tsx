import { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { RoleplayRolesPage } from "@/features/linguistic/roleplay/components/pages/RoleplayRolesPage";

export const metadata: Metadata = {
  title: "Roleplay Roles | Linguistic",
  description: "Save your own characters for Roleplay Chat and practise with them again.",
};

export default function RoleplayRolesRoutePage() {
  return (
    <>
      <SetPageTitle title="Roleplay Roles" />
      <RoleplayRolesPage />
    </>
  );
}
