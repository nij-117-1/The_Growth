import { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { ThemeSettingsPage } from "@/features/account/theme-settings/components/pages/ThemeSettingsPage";
import { loadThemePresetId } from "@/features/account/theme-settings/lib/storage";

export const metadata: Metadata = {
  title: "Appearance | Account",
  description: "Choose a colour theme and light or dark mode.",
};

export const dynamic = "force-dynamic";

export default async function ThemeSettingsRoutePage() {
  const presetId = await loadThemePresetId();
  return (
    <>
      <SetPageTitle title="Appearance" />
      <div className="mx-auto w-full max-w-3xl">
        <ThemeSettingsPage initialPresetId={presetId} />
      </div>
    </>
  );
}
