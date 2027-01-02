"use client";

/** The level of one subskill: the difficulty to practise next. Set by hand here, or by a coach proposal. */
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { toast } from "sonner";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { SUBSKILL_LEVELS, type SubskillLevel } from "@/features/user-data/lib/skill-index";
import { setSubskillLevelV2 } from "../lib/actions";
import { LEVEL_LABEL } from "../lib/coach-rules";

const NOT_SET = "none";

export function LevelSelect({ skillId, subskillId, name, level }: { skillId: string; subskillId: string; name: string; level: SubskillLevel | null }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function choose(value: string) {
    startTransition(async () => {
      const result = await setSubskillLevelV2(skillId, subskillId, value === NOT_SET ? null : value).catch(() => ({
        ok: false as const,
        error: "Could not save. Please try again.",
      }));
      if (!result.ok) toast.error(result.error);
      router.refresh();
    });
  }

  return (
    <Select value={level ?? NOT_SET} onValueChange={choose} disabled={pending}>
      <SelectTrigger aria-label={`Level for ${name}`} className="h-11 w-36 shrink-0 lg:h-9">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={NOT_SET}>No level</SelectItem>
        {SUBSKILL_LEVELS.map((item) => (
          <SelectItem key={item} value={item}>{LEVEL_LABEL[item]}</SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
