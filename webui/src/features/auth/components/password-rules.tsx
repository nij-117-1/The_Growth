/** Live checklist of the password rules. Each line also says whether it is met. */
import { Check, Circle } from "lucide-react";
import { PASSWORD_RULES } from "../lib/policy";
import { cn } from "@/lib/utils";

export function PasswordRules({ id, password }: { id: string; password: string }) {
  return (
    <ul id={id} className="grid gap-1 text-xs sm:grid-cols-2">
      {PASSWORD_RULES.map((rule) => {
        const met = rule.test(password);
        return (
          <li key={rule.label} className={cn("flex items-center gap-1.5", met ? "text-success" : "text-muted-foreground")}>
            {met ? <Check className="size-3" aria-hidden="true" /> : <Circle className="size-3" aria-hidden="true" />}
            {rule.label}
            <span className="sr-only">{met ? "(met)" : "(not met)"}</span>
          </li>
        );
      })}
    </ul>
  );
}
