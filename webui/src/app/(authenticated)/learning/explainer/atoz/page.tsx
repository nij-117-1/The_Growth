import { redirect } from "next/navigation";

// Legacy route. The A-to-Z course (chapters from beginner to expert) now lives in Course Builder,
// which also keeps its saved drafts under the old "learning.explainer.atoz.v1" key.
export default function Redirect() {
  redirect("/learning/course-builder");
}
