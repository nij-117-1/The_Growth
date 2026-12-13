// src/app/page.tsx
/**
 * Root route. The authenticated layout redirects anonymous users to /login.
 */
import { redirect } from "next/navigation";

export default function HomePage() {
  redirect("/dashboard");
}
