/** Invented practice messages. No real brands, and nothing is a clickable link (.example never resolves). */

export interface ScamPart {
  text: string;
  /** Set when this part is a warning sign: why. */
  clue?: string;
}

export interface ScamMessage {
  id: string;
  kind: "Email" | "Text message" | "Web page" | "Chat message";
  from: ScamPart;
  parts: ScamPart[];
  scam: boolean;
  explain: string;
}

export const MESSAGES: ScamMessage[] = [
  {
    id: "parcel-fee",
    kind: "Text message",
    from: { text: "+44 7700 900123", clue: "A delivery company message from an ordinary mobile number." },
    parts: [
      { text: "ParcelCo: we could not deliver your parcel." },
      { text: "Pay the 1.45 redelivery fee within 12 hours or it will be destroyed.", clue: "A tiny fee, a short deadline and a threat. The real aim is your card details." },
      { text: "parcelco-redeliver.example/pay", clue: "A link that asks for payment. Open the company's own app or site yourself instead." },
    ],
    scam: true,
    explain: "Small fees are used to collect card details, which are then used for much larger amounts.",
  },
  {
    id: "bank-locked",
    kind: "Email",
    from: { text: "Northgate Bank <security@northgate-verify.example>", clue: "The address is not the bank's usual one: extra words such as 'verify' are a warning sign." },
    parts: [
      { text: "Dear Valued Customer,", clue: "It does not use your name." },
      { text: "Unusual activity has locked your account." },
      { text: "Confirm your password and card number using the button below within 24 hours.", clue: "A bank does not ask you to send your password. The deadline is there to stop you thinking." },
      { text: "[Unlock my account]", clue: "A button hides where it really goes. Do not use it to sign in." },
    ],
    scam: true,
    explain: "Go to your bank through its own app, or ring the number printed on your card.",
  },
  {
    id: "new-number",
    kind: "Chat message",
    from: { text: "Unknown number", clue: "A number you do not know, claiming to be someone close to you." },
    parts: [
      { text: "Hi mum, I dropped my phone, this is my new number." },
      { text: "I can't get into my bank and I need to pay a bill today. Can you send 640? I'll pay you back tonight.", clue: "An urgent request for money, with a reason why you cannot check the usual way." },
      { text: "Please don't ring, the microphone is broken.", clue: "Stopping you from ringing stops you finding out." },
    ],
    scam: true,
    explain: "Ring the old number, or ask something only the real person would know. A family safe word helps.",
  },
  {
    id: "dentist",
    kind: "Text message",
    from: { text: "Elm Dental" },
    parts: [
      { text: "Reminder: your check-up is on Tuesday at 10:15." },
      { text: "To change it, ring us on the number on your appointment card." },
    ],
    scam: false,
    explain: "It asks for no money, password or click, and points you to a number you already have.",
  },
  {
    id: "virus-popup",
    kind: "Web page",
    from: { text: "win-security-alert.example", clue: "A random web address, not your security program." },
    parts: [
      { text: "WARNING! Your computer is infected with 5 viruses!", clue: "A web page cannot scan your computer. Alarm is the trick." },
      { text: "Do not close this window.", clue: "Closing it is exactly the right thing to do." },
      { text: "Call our support line now: 0000 000 000", clue: "Real security warnings do not ask you to ring a number. The caller will ask for remote access or payment." },
    ],
    scam: true,
    explain: "Close the tab or restart the browser. Never let an unexpected caller control your computer.",
  },
  {
    id: "prize",
    kind: "Email",
    from: { text: "Rewards Team <winner@gift-rewards.example>" },
    parts: [
      { text: "Congratulations! You have been selected to win a new phone.", clue: "A prize for something you never entered." },
      { text: "Just pay shipping and enter your card details to claim.", clue: "A real prize does not need your card." },
      { text: "Only 3 left! Offer ends in 10 minutes.", clue: "A countdown to rush you." },
    ],
    scam: true,
    explain: "If you did not enter, you did not win.",
  },
  {
    id: "code-request",
    kind: "Chat message",
    from: { text: "A friend's account" },
    parts: [
      { text: "Hey! I sent a 6-digit code to your phone by mistake." },
      { text: "Can you send it to me quickly?", clue: "A code sent to your phone signs into YOUR account. Never share it, even with a friend: their account may be taken over." },
    ],
    scam: true,
    explain: "Do not send the code. Tell your friend another way that their account may be compromised.",
  },
  {
    id: "library",
    kind: "Email",
    from: { text: "Town Library <notices@townlibrary.example>" },
    parts: [
      { text: "Hello Sam," },
      { text: "The book you reserved is ready to collect at the front desk until Friday." },
      { text: "No reply or payment is needed." },
    ],
    scam: false,
    explain: "It uses a name, asks for nothing and has no link to follow. If unsure, ask at the desk.",
  },
];

export const VERDICTS = ["Looks like a scam", "Looks genuine", "Not sure"] as const;

export const ACTIONS = [
  { id: "check", label: "Use no link or number in it. Check through an app, site or number I already know.", safe: true },
  { id: "open", label: "Open the link or ring the number in the message to check.", safe: false },
  { id: "reply", label: "Reply and ask whether it is real.", safe: false },
  { id: "do", label: "Do what it asks, to be on the safe side.", safe: false },
] as const;

/** Which warning signs were tapped, missed, and which tapped parts were not warning signs. */
export function reviewPicks(message: ScamMessage, picked: ReadonlySet<number>) {
  const all = [message.from, ...message.parts];
  const clues = all.flatMap((part, index) => (part.clue ? [{ index, text: part.text, clue: part.clue }] : []));
  return {
    found: clues.filter((clue) => picked.has(clue.index)),
    missed: clues.filter((clue) => !picked.has(clue.index)),
    extra: [...picked].filter((index) => all[index] && !all[index].clue).length,
  };
}
