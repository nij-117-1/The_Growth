/** One hand-written scenario per bias, so a round can be played at once with no model and nothing sent. */
import type { BiasResponse, TargetBias } from "../types";

type Example = Omit<BiasResponse, "status">;

export const EXAMPLES: Record<TargetBias, Example> = {
  anchoring: {
    target_bias: "anchoring",
    scenario_setup:
      "A used bike is listed at 900. You know nothing else about this model yet. The seller says they could \"maybe\" go down to 750.\n\n**What do you think the bike is worth?**",
    intuitive_trap: "Something around 700 to 800. It feels like a fair discount.",
    rational_analysis:
      "The 900 told you nothing about the bike's value, but your estimate started there and moved only a little. The honest answer before checking is \"I don't know yet\". Recent sale prices of the same model are the evidence; the asking price is only the seller's wish.",
    real_world_application: "Write down your own estimate, or look up comparable prices, before you look at anyone's number.",
  },
  availability: {
    target_bias: "availability",
    scenario_setup:
      "This week you saw three dramatic videos of laptops catching fire. A friend asks what is most likely to destroy their laptop in the next year.\n\n**What do you tell them?**",
    intuitive_trap: "A battery fire, or something close to it. The pictures come to mind straight away.",
    rational_analysis:
      "How easily you remember something depends on how vivid and recent it is, not on how often it happens. Drops and spilled drinks are far more common than fires, but nobody shares a video of a slow keyboard failure.",
    real_world_application: "When an example jumps to mind, ask how many ordinary cases you never heard about.",
  },
  confirmation: {
    target_bias: "confirmation",
    scenario_setup:
      "You believe you work better with music on. To check, you plan to think back over your most productive days.\n\n**What would you look for to test the belief?**",
    intuitive_trap: "Good days when music was playing.",
    rational_analysis:
      "Looking only for good days with music can only agree with you. A test must be able to say no: compare good and bad days, with and without music. The days with music that went badly are the most informative ones.",
    real_world_application: "Before checking a belief, name the result that would change your mind, then look for it.",
  },
  sunk_cost: {
    target_bias: "sunk_cost",
    scenario_setup:
      "You paid 200 for a non-refundable weekend course. On the day you feel ill, and the first session showed the course teaches what you already know.\n\n**Do you go? Why?**",
    intuitive_trap: "Yes, otherwise the 200 is wasted.",
    rational_analysis:
      "The 200 is gone whether you go or stay. The only open question is which gives a better weekend from here: attending while ill to learn little, or resting. Past spending feels like a reason, but no choice can change it.",
    real_world_application: "Ask: if this had been free, would I still choose it today?",
  },
  framing: {
    target_bias: "framing",
    scenario_setup:
      "Plan A: \"90 out of 100 users keep their data.\" Plan B: \"Only 8 out of 100 users lose their data.\"\n\n**Which plan do you pick?**",
    intuitive_trap: "Plan A, because \"keep\" sounds safe and \"lose\" sounds risky.",
    rational_analysis:
      "Plan A loses 10 users in 100 and plan B loses 8, so B is better. The words chosen for each plan moved your feeling more than the numbers did.",
    real_world_application: "Rewrite both options in the same terms (both as losses, or both as gains) before comparing.",
  },
};
