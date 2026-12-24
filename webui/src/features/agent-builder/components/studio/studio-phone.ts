/** Phone layout pieces shared by the studio list and editor. */

/** Drops a Card's frame below md, where the page is the container. Also lets sticky bars work inside it. */
export const PHONE_FLAT_CARD = "max-md:overflow-visible max-md:rounded-none max-md:bg-transparent max-md:py-0 max-md:ring-0";

/** Ref callback: on a phone, bring a panel that just opened to the top of the screen. */
export function revealOnPhone(element: HTMLElement | null) {
  if (element && window.matchMedia("(max-width: 767.98px)").matches) element.scrollIntoView({ block: "start" });
}
