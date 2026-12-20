import { redirect } from "next/navigation";

// Legacy route. The A-to-Z main-points overview (expand only the points you want) now lives in
// Key Points, which also keeps its saved drafts under the old "learning.explainer.atozpointer.v1" key.
export default function Redirect() {
  redirect("/learning/key-points");
}
