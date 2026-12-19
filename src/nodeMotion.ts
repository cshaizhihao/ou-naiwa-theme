import type { MouseEvent } from "react";

type HomeOrigin = { sid: string; scrollY: number; offset: number; href: string };
let origin: HomeOrigin | undefined;
let returning = false;
let returnPending = false;

function plainClick(event: MouseEvent<HTMLAnchorElement>) {
  return !event.defaultPrevented && event.button === 0 &&
    !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
}

export function captureNodeOrigin(event: MouseEvent<HTMLAnchorElement>, sid: string) {
  if (!plainClick(event)) return;
  const card = event.currentTarget.closest<HTMLElement>("[data-node-sid]");
  const anchor = card?.closest<HTMLElement>(".pulse-cell") ?? card;
  const ds = window.DStatusTheme;
  // homeQuery can update the address bar without publishing a new route value.
  // Rebuild only the SDK-supported public filters, never authorization params.
  const search = new URL(window.location.href).searchParams;
  const status = search.get("status");
  origin = {
    sid, scrollY: window.scrollY,
    offset: anchor?.getBoundingClientRect().top ?? 0,
    href: ds.router.href("home", { query: {
      ...(status === "all" || status === "online" || status === "offline" ? { status } : {}),
      expiry: search.get("expiry") ?? undefined,
      region: search.get("region") ?? undefined,
      group: search.get("group") ?? undefined,
    } })
  };
  returning = false;
  returnPending = false;
  document.querySelector(".node-travel-selected")?.classList.remove("node-travel-selected");
  // Set before the SDK captures the old view. Names must match in both snapshots.
  event.currentTarget.closest(".node-travel")?.classList.add("node-travel-selected");
}

export function nodeTravelClass(sid: string) {
  return origin?.sid === sid ? "node-travel node-travel-selected" : "node-travel";
}

export function rememberNodeReturn(event: MouseEvent<HTMLAnchorElement>) {
  if (plainClick(event) && origin) {
    returning = true;
    returnPending = true;
  }
}

export function homeReturnHref(fallback: string) {
  return origin?.href ?? fallback;
}

// SDK already restores native Back/Forward scrolling. Only the explicit return
// link needs a position correction. Both paths may highlight the original card.
export function takeHomeReturn() {
  if (!origin || !returnPending) return undefined;
  const result = { ...origin, restore: returning };
  returning = false;
  returnPending = false;
  return result;
}

export function markHomeHistoryReturn() {
  returning = false;
  returnPending = Boolean(origin);
}
