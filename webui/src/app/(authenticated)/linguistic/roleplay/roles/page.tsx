import { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { RoleplayRolesPage } from "@/features/linguistic/roleplay/components/pages/RoleplayRolesPage";

export const metadata: Metadata = {
  title: "Roleplay Roles | Linguistic",
  description: "Management page for saving, editing and deleting the personas used in Roleplay Chat.",
};

export default function RoleplayRolesRoutePage() {
  return (
    <>
      <SetPageTitle title="Roleplay Roles" />
      <RoleplayRolesPage />
    </>
  );
}
