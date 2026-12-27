import { redirect } from "next/navigation";

export default function Redirect() {
  redirect("/learn/knowledge-map?tool=skills");
}
