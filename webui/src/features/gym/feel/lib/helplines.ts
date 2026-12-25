/** Crisis lines, checked December 2026 against the services' public listings. Re-check yearly. */
export const HELPLINES = [
  { country: "United States", name: "988 Suicide & Crisis Lifeline (call or text)", number: "988", emergency: "911" },
  { country: "Canada", name: "9-8-8 Suicide Crisis Helpline (call or text)", number: "988", emergency: "911" },
  { country: "United Kingdom and Ireland", name: "Samaritans", number: "116 123", emergency: "999 (112 in Ireland)" },
  { country: "India", name: "Tele-MANAS", number: "14416", emergency: "112" },
  { country: "Australia", name: "Lifeline", number: "13 11 14", emergency: "000" },
  { country: "New Zealand", name: "Need to talk? (call or text)", number: "1737", emergency: "111" },
] as const;

export const HELP_DIRECTORY = "https://findahelpline.com";
