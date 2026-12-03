/**
 * Gugu's scripted replies for the Overview assistant.
 * Everything the bot says lives here, so copy and flows can be edited
 * without touching the UI components.
 *
 * Text fields support **bold** markers.
 */

export type Action =
  | "interview"
  | "download"
  | "dl_win"
  | "dl_mac"
  | "dl_lin"
  | "keys"
  | "keyq"
  | "haveKey"
  | "free"
  | "plan"
  | "sub"
  | "start"
  | "resume"
  | "home";

export type Option = { label: string; action: Action; primary?: boolean };

export type Card = { kind: "download"; os: string } | { kind: "free" };

export type BotReply = {
  /** Streamed word by word. */
  text: string;
  /** Everything below appears once the text has finished streaming. */
  card?: Card;
  note?: string;
  para?: string;
  options?: Option[];
};

/* ---------- Config ---------- */

/** Prototype flag: set to true to show the "has a plan" download flow. */
export const HAS_PLAN = false;

export const APP_VERSION = "0.1.2";

export const NAV_ITEMS = [
  "App Preview",
  "Profile & Settings",
  "Sessions",
  "AI Instructions",
  "Resume / Documents",
  "Downloads",
  "Subscription",
] as const;

export const CHIPS: { action: Action; title: string; sub: string }[] = [
  { action: "interview", title: "I have an interview", sub: "Get set up and start practising" },
  { action: "keys", title: "Where do I add my API key?", sub: "Keys stay on your device" },
  { action: "free", title: "Show free API keys", sub: "Providers with free tiers" },
  { action: "download", title: "Download the desktop app", sub: "Windows, Mac or Linux" },
  { action: "plan", title: "Choose a plan", sub: "Unlock the desktop app" },
  { action: "resume", title: "Upload my resume", sub: "Keep it handy for sessions" },
];

export const FREE_PROVIDERS = [
  { name: "OpenRouter", blurb: "Free models, no card needed", url: "https://openrouter.ai/keys" },
  { name: "Google AI Studio (Gemini)", blurb: "Generous free tier", url: "https://aistudio.google.com/apikey" },
  { name: "Groq", blurb: "Fast free tier for open models", url: "https://console.groq.com/keys" },
  { name: "Cerebras", blurb: "Free developer tier", url: "https://cloud.cerebras.ai" },
  { name: "Deepgram (transcription)", blurb: "Free starting credit", url: "https://console.deepgram.com" },
];

/* ---------- Replies ---------- */

/**
 * Reply shown when a page in the sidebar is opened.
 * Swap this for router.push(...) once the real pages exist.
 */
export function navReply(page: string): BotReply {
  return { text: `Opening **${page}**… (link this to your real page route)` };
}

export const FALLBACK: BotReply = {
  text: "I can help with interviews, downloads, API keys (where to get and add them), your resume, or plans. What would you like?",
  options: [
    { label: "I have an interview", action: "interview" },
    { label: "Download the app", action: "download" },
    { label: "Show free API keys", action: "free" },
  ],
};

const OS_NAMES: Record<string, string> = { dl_win: "Windows", dl_mac: "Mac", dl_lin: "Linux" };

function downloadReply(os: string): BotReply {
  const reply: BotReply = {
    text: `Here’s the desktop app for **${os}**. Install it, sign in with this account, then add your API key in the app.`,
    card: { kind: "download", os },
  };
  if (HAS_PLAN) {
    reply.options = [
      { label: "I need an API key", action: "keyq" },
      { label: "Back to start", action: "home" },
    ];
  } else {
    reply.para = "The app needs a plan to run. **Do you have a plan yet?**";
    reply.options = [
      { label: "Choose a plan", action: "plan", primary: true },
      { label: "I need an API key", action: "keyq" },
      { label: "I’ll do it later", action: "home" },
    ];
  }
  return reply;
}

export function respond(action: Action): BotReply {
  switch (action) {
    case "interview":
      return {
        text: "Good luck! Getting ready takes two steps: **download the GUGU app**, then **add your API key inside the app**. Your keys are stored only on your device, so there’s nothing to enter on this website.",
        options: [
          { label: "Download the app", action: "download", primary: true },
          { label: "I need an API key", action: "keyq" },
        ],
      };
    case "download":
      return {
        text: "Happy to help. **Which computer will you use for your interview?**",
        options: [
          { label: "Windows", action: "dl_win", primary: true },
          { label: "Mac", action: "dl_mac" },
          { label: "Linux", action: "dl_lin" },
        ],
      };
    case "dl_win":
    case "dl_mac":
    case "dl_lin":
      return downloadReply(OS_NAMES[action]);
    case "keys":
      return {
        text: "API keys are added **inside the desktop app** and stored only on your device. Do you already have one?",
        options: [
          { label: "Yes, I have one", action: "haveKey", primary: true },
          { label: "No, show free options", action: "free" },
          { label: "Download the app", action: "download" },
        ],
      };
    case "keyq":
      return {
        text: "**Do you already have an API key?** You’ll paste it into the app, not on this website.",
        options: [
          { label: "Yes, I have one", action: "haveKey", primary: true },
          { label: "No, show free options", action: "free" },
        ],
      };
    case "haveKey":
      return {
        text: "Perfect. After you install the app, open its API key settings and paste the key there. It’s saved only on your device.",
        options: [
          { label: "Download the app", action: "download", primary: true },
          { label: "Back to start", action: "home" },
        ],
      };
    case "free":
      return {
        text: "No problem. Here are free options. Create a key, then paste it into the desktop app.",
        card: { kind: "free" },
        note: "Free tiers change often, so check each provider’s current limits.",
        options: [
          { label: "Download the app", action: "download", primary: true },
          { label: "Back to start", action: "home" },
        ],
      };
    case "plan":
      return {
        text: "Plans unlock the desktop app. Pick one that fits your interview schedule.",
        options: [{ label: "Open Subscription", action: "sub", primary: true }],
      };
    case "sub":
      return navReply("Subscription");
    case "start":
      return navReply("App Preview");
    case "resume":
      return navReply("Resume / Documents");
    case "home":
      return {
        text: "Anything else?",
        options: [
          { label: "I have an interview", action: "interview" },
          { label: "Download the app", action: "download" },
          { label: "Show free API keys", action: "free" },
        ],
      };
  }
}

/** Maps free-typed messages to a flow. Order matters: first match wins. */
export function intent(input: string): Action | null {
  const t = input.toLowerCase();
  if (/free/.test(t)) return "free";
  if (/interview/.test(t)) return "interview";
  if (/download|install|desktop/.test(t)) return "download";
  if (/key|api/.test(t)) return "keys";
  if (/plan|price|subscri/.test(t)) return "plan";
  if (/resume|cv/.test(t)) return "resume";
  if (/preview|practice|start/.test(t)) return "start";
  return null;
}

/* ---------- Rich text ---------- */

export type Token = { t: string; b: boolean };

/** Splits **bold** text into word tokens (with trailing spaces) for streaming. */
export function tokenize(text: string): Token[] {
  const tokens: Token[] = [];
  text.split(/(\*\*[^*]+\*\*)/).forEach((part) => {
    if (!part) return;
    const bold = part.startsWith("**") && part.endsWith("**");
    const body = bold ? part.slice(2, -2) : part;
    for (const w of body.match(/\s*\S+\s*|\s+/g) ?? []) tokens.push({ t: w, b: bold });
  });
  return tokens;
}
