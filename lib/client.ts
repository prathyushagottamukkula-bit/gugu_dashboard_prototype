/**
 * Per-browser state for the Overview: setup progress, the detected OS and
 * whether this is a returning visit. It lives in localStorage until a real
 * account backs it, so the server never has it. Components read it with
 * useSyncExternalStore(subscribe, getClient, () => null) and render the
 * parts that depend on it only once it is known.
 */
import { EMPTY_SETUP, PLANS, nextStep, type Os, type Setup } from "./gugu";

export const SETUP_KEY = "gugu-setup";
export const VISIT_KEY = "gugu-visited";
export const THEME_KEY = "gugu-theme";

export type ClientState = {
  setup: Setup;
  os: Os | null;
  returning: boolean;
  /** Setup was already finished when this page loaded, so the setup strip stays away. */
  wasSetUp: boolean;
};

let state: ClientState | null = null;
const listeners = new Set<() => void>();

function readSetup(): Setup {
  try {
    const raw = JSON.parse(localStorage.getItem(SETUP_KEY) ?? "null");
    if (raw && typeof raw === "object")
      return {
        plan: PLANS.find((p) => p.id === raw.plan)?.id ?? null,
        app: raw.app === true,
        key: raw.key === true,
        added: raw.added === true,
        resume: typeof raw.resume === "string" && raw.resume ? raw.resume : null,
      };
  } catch {}
  return EMPTY_SETUP;
}

/** Desktop OS of this browser, or null on phones, tablets and anything unrecognised. */
function detectOs(): Os | null {
  const uaData = (navigator as Navigator & { userAgentData?: { platform?: string; mobile?: boolean } })
    .userAgentData;
  if (uaData?.mobile) return null;
  const s = `${uaData?.platform ?? ""} ${navigator.platform ?? ""} ${navigator.userAgent}`.toLowerCase();
  if (/android|iphone|ipad|ipod|cros/.test(s)) return null;
  if (/windows|win32|win64/.test(s)) return "Windows";
  // iPadOS reports itself as a Mac, but has a touch screen.
  if (/mac/.test(s)) return navigator.maxTouchPoints > 1 ? null : "Mac";
  if (/linux|x11/.test(s)) return "Linux";
  return null;
}

function hasVisited(): boolean {
  try {
    return localStorage.getItem(VISIT_KEY) !== null;
  } catch {
    return false;
  }
}

/** Browser only. The same object is returned until the setup changes. */
export function getClient(): ClientState {
  if (!state) {
    const setup = readSetup();
    state = { setup, os: detectOs(), returning: hasVisited(), wasSetUp: nextStep(setup) === null };
  }
  return state;
}

export function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function saveSetup(setup: Setup) {
  state = { ...getClient(), setup };
  try {
    localStorage.setItem(SETUP_KEY, JSON.stringify(setup));
  } catch {}
  listeners.forEach((l) => l());
}

/** Makes the next page load a returning visit. This one keeps its first-visit hero. */
export function markVisited() {
  getClient();
  try {
    localStorage.setItem(VISIT_KEY, "1");
  } catch {}
}
