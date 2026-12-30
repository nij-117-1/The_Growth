/** A hand-written practice case. No AI writes it, so it works at once and without model keys. */
import type { DeductionCase } from "../types";

export const SAMPLE_CASE: DeductionCase = {
  title: "The late train",
  scraps: [
    { source: "Ticket machine receipt", text: "Tue 14 Mar, 18:02. Single to Riverside. Paid by card ending 4417." },
    { source: "Text message from Dana", text: "Running late again, sorry! Meet you at Riverside?" },
    { source: "Café receipt", text: "Tue 14 Mar, 17:40. Flat white and croissant. Paid in cash." },
    { source: "Lost property note", text: "Black umbrella, folded, found on platform 2. Tue 14 Mar, 18:20." },
    { source: "Office badge log", text: "Sam's badge: out at 17:15 on Tue 14 Mar, Level 3 stairwell." },
    { source: "Weather alert", text: "Tue 14 Mar: heavy rain from 17:00 to 19:00 across the city." },
    { source: "Calendar entry", text: "Wed 15 Mar, 09:00. Team review, room 2." },
    { source: "Ticket machine receipt", text: "Mon 13 Mar, 18:05. Single to Riverside. Paid by card ending 4417." },
  ],
  claims: [
    {
      claim: "Sam left the office before 17:30 on Tuesday.",
      why: "The badge log shows Sam's exit at 17:15. That one scrap is enough.",
      verdict: "Proven",
      proof: [4],
    },
    {
      claim: "Sam took the 18:02 train to Riverside on Tuesday.",
      why: "The ticket and Dana's text point the same way. Someone else could still have used the card, so this is Likely, not Proven.",
      verdict: "Likely",
      proof: [0, 1],
    },
    {
      claim: "The black umbrella on platform 2 belonged to Sam.",
      why: "Nothing ties the umbrella to Sam. A found item is not proof of ownership.",
      verdict: "Not shown",
      proof: [],
    },
    {
      claim: "The card ending 4417 paid for a train ticket on both Monday and Tuesday.",
      why: "Both ticket receipts show that card and a single to Riverside.",
      verdict: "Proven",
      proof: [0, 7],
    },
  ],
};
