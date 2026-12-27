import { redirect } from "next/navigation";

/** The Testing Portal was split into separate pages. Old links land on MCQs. */
export default function TestingPortalRoutePage() {
  redirect("/test-yourself/mcq");
}
