import { redirect } from "next/navigation";

/** The tool now lives in Chat as an agent. */
export default function Page() {
  redirect("/chat/agents?agent=builtin-language-explorer");
}
