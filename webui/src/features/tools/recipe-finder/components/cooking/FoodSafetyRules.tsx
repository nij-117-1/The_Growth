/** Fixed food safety rules (US: FoodSafety.gov / USDA). Written text, never AI output. */
export const FOOD_SAFETY_SOURCE = "https://www.foodsafety.gov/food-safety-charts/safe-minimum-internal-temperatures";

const RULES = [
  "Wash hands with soap for 20 seconds before cooking and after touching raw meat, poultry, fish or eggs.",
  "Keep raw meat, poultry and fish away from ready-to-eat food. Do not reuse their board or plate without washing it.",
  "Poultry (whole, pieces or minced): 74°C / 165°F. Minced beef, pork or lamb and sausages: 71°C / 160°F.",
  "Whole cuts of beef, pork or lamb: 63°C / 145°F, then rest 3 minutes. Fish: 63°C / 145°F.",
  "Eggs: cook until white and yolk are firm. Egg dishes: 71°C / 160°F.",
  "Colour is not a reliable test. Use a food thermometer in the thickest part.",
  "Put leftovers in the fridge (4°C / 40°F or colder) within 2 hours, or 1 hour above 32°C / 90°F.",
  "Eat fridge leftovers within 3 to 4 days, or freeze them. Reheat to 74°C / 165°F.",
  "Thaw meat in the fridge, not on the counter.",
];

export function FoodSafetyRules({ open = false }: { open?: boolean }) {
  return (
    <details className="rounded-lg border border-destructive/40 px-4" open={open || undefined}>
      <summary className="min-h-11 cursor-pointer py-3 text-sm font-semibold outline-none focus-visible:ring-2 focus-visible:ring-ring">Food safety rules</summary>
      <ul className="list-disc space-y-1 pb-3 pl-5 text-sm">
        {RULES.map((rule) => <li key={rule}>{rule}</li>)}
      </ul>
      <p className="pb-3 text-xs text-muted-foreground">
        US figures from <a className="underline" href={FOOD_SAFETY_SOURCE} target="_blank" rel="noreferrer">FoodSafety.gov</a>. Your country&apos;s food agency may give different advice. Take extra care when cooking for babies, older or pregnant people, or anyone with a weak immune system.
      </p>
    </details>
  );
}
