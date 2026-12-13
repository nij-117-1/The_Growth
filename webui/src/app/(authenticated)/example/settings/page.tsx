// src/app/(authenticated)/example/settings/page.tsx
/**
 * Example settings page. Shows how a nested subapp route reads the signed-in
 * user from the auth guard.
 */
import { Settings } from "lucide-react";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { PageHeader } from "@/features/common/components/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";

export default async function ExampleSettingsPage() {
  const identity = await validateIdentity();

  return (
    <div className="space-y-6">
      <PageHeader icon={Settings} title="Settings" description="Account details for the signed-in user." />

      <Card className="max-w-xl">
        <CardHeader>
          <CardTitle>Account</CardTitle>
          <CardDescription>Read from the auth guard on the server.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="username">Username</Label>
            <Input id="username" value={identity.username} readOnly />
          </div>
          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input id="email" value={identity.email} readOnly />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
