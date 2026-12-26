/** Client-safe assistant types. */
export interface Recommendation {
  picks: { title: string; href: string; area: string; why: string }[];
  /** A follow-up question when the request was vague. Empty otherwise. */
  question: string;
  byAi: boolean;
  /** Why the AI was not used. Empty when it was. */
  notice: string;
  /** The words suggest danger: show help lines instead of pages. */
  urgent: boolean;
}
