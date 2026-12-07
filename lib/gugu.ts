/**
 * Gugu's scripted replies for the Overview assistant.
 * Everything the bot says lives here, so copy and flows can be edited
 * without touching the UI components.
 *
 * Text fields support **bold** markers.
 */

export type Os = "Windows" | "Mac" | "Linux";

export type PlanId = "free" | "monthly" | "quarterly" | "annual";

export type Action =
  | "interview"
  | "createSession"
  | "currentSession"
  | "pastSessions"
  | "download"
  | "dl_pick"
  | "dl_win"
  | "dl_mac"
  | "dl_lin"
  | "downloaded"
  | "keys"
  | "keyq"
  | "haveKey"
  | "keyAdded"
  | "free"
  | "plan"
  | `sub_${PlanId}`
  | "start"
  | "resume"
  | "resumeAdded"
  | "home";

export type Option = { label: string; action: Action; primary?: boolean };

/** Cards read live setup progress, so an old card never shows stale plan or resume status. */
export type Card =
  | { kind: "download"; os: Os }
  | { kind: "free" }
  | { kind: "openApp" }
  | { kind: "plans" }
  | { kind: "upload" };

export type BotReply = {
  /** Streamed word by word. */
  text: string;
  /** Everything below appears once the text has finished streaming. */
  card?: Card;
  note?: string;
  options?: Option[];
};

/**
 * What this person has done so far. Kept in the browser (see lib/client.ts)
 * until a real account backs it.
 */
export type Setup = {
  /** The plan they chose. */
  plan: PlanId | null;
  /** Pressed Download for the desktop app. */
  app: boolean;
  /** Has an API key, paid or free. */
  key: boolean;
  /** Says the key is added in the desktop app. */
  added: boolean;
  /** File name of the uploaded resume. */
  resume: string | null;
};

export const EMPTY_SETUP: Setup = { plan: null, app: false, key: false, added: false, resume: null };

/** What Gugu knows about the person when it answers. */
export type Context = { setup: Setup; os: Os | null };

/* ---------- Config ---------- */

/** Stand-in for the signed-in user's first name. Leave empty to greet with "Welcome back". */
export const USER_NAME = "Prathyusha";

export const APP_VERSION = "0.1.2";

/**
 * Opens the desktop app at its API key settings.
 * Placeholder: replace with the link the desktop app registers.
 */
export const APP_KEYS_LINK = "gugu://api-keys";

/** Placeholder plans: swap in the real names, prices and descriptions. */
export const PLANS: { id: PlanId; name: string; price: string; blurb: string }[] = [
  { id: "free", name: "Free", price: "₹0", blurb: "Desktop access with your own API key" },
  { id: "monthly", name: "Monthly", price: "₹1", blurb: "One month of desktop access" },
  { id: "quarterly", name: "Quarterly", price: "₹1", blurb: "Three months of desktop access" },
  { id: "annual", name: "Annual", price: "₹1", blurb: "One year of desktop access" },
];

/**
 * The setup journey shown in the strip at the top of the page, in order.
 * `cta` is the label of the strip's button. Choosing a plan and uploading a
 * resume are separate from these steps.
 */
export type Step = { id: "app" | "key" | "added"; label: string; cta: string; action: Action };

export const STEPS: Step[] = [
  { id: "app", label: "Download app", cta: "Download the app", action: "download" },
  { id: "key", label: "Get API key", cta: "Get an API key", action: "keyq" },
  { id: "added", label: "Add key in app", cta: "Add key in the app", action: "keys" },
];

export const isDone = (setup: Setup, id: Step["id"]) => setup[id];

export const doneCount = (setup: Setup) => STEPS.filter((s) => isDone(setup, s.id)).length;

export const nextStep = (setup: Setup) => STEPS.find((s) => !isDone(setup, s.id)) ?? null;

/** Greeting beside the small bird on returning visits. The status is empty until progress has loaded. */
export function greeting(setup: Setup | null): { hello: string; status: string } {
  const hello = USER_NAME ? `Hi ${USER_NAME},` : "Welcome back,";
  if (!setup) return { hello, status: "" };
  const done = doneCount(setup);
  return { hello, status: done === STEPS.length ? "how can I help?" : `${done} of ${STEPS.length} setup steps done` };
}

/**
 * Setup progress after a chat action; returns the same object when nothing
 * changes. The resume is recorded by the upload card (see Overview.tsx).
 * Nothing is charged, downloaded or uploaded yet, and the key steps go by
 * what the person says: connect these to checkout, the installers, the
 * desktop app and the account when they exist.
 */
export function setupAfter(setup: Setup, action: Action): Setup {
  const plan = PLANS.find((p) => action === `sub_${p.id}`);
  const next: Setup = {
    ...setup,
    plan: plan?.id ?? setup.plan,
    app: setup.app || action === "downloaded",
    key: setup.key || action === "haveKey" || action === "keyAdded",
    added: setup.added || action === "keyAdded",
  };
  const changed = (Object.keys(next) as (keyof Setup)[]).some((k) => next[k] !== setup[k]);
  return changed ? next : setup;
}

export const NAV_ITEMS = [
  "App Preview",
  "Profile & Settings",
  "Sessions",
  "AI Instructions",
  "Resume / Documents",
  "Downloads",
  "Subscription",
] as const;

export const CHIPS: { action: Action; title: string; sub: string; primary?: boolean }[] = [
  { action: "interview", title: "I have an interview", sub: "Get set up and start practising", primary: true },
  { action: "keys", title: "Where do I add my API key?", sub: "Keys stay on your device" },
  { action: "free", title: "Show free API keys", sub: "Providers with free tiers" },
  { action: "download", title: "Download the desktop app", sub: "Windows, Mac or Linux" },
  { action: "plan", title: "Choose a plan", sub: "Unlock the desktop app" },
  { action: "resume", title: "Upload my resume", sub: "Keep it handy for sessions" },
];

export const FREE_PROVIDERS = [
  { name: "Google Gemini", blurb: "Free-tier allowance; usage limits apply", url: "https://aistudio.google.com/apikey" },
  { name: "Mistral", blurb: "Developer trial credit may be available", url: "https://console.mistral.ai/" },
  { name: "OpenRouter", blurb: "Free models vary; availability can change", url: "https://openrouter.ai/keys" },
  { name: "Groq", blurb: "Fast free tier for open models", url: "https://console.groq.com/keys" },
];

export const OPENAI_API_PROVIDER = {
  name: "OpenAI API (ChatGPT)",
  blurb: "API billing is separate from ChatGPT; promotional credits may be available to eligible accounts.",
  url: "https://platform.openai.com/api-keys",
};

/* ---------- Replies ---------- */

/**
 * Reply shown when a page in the sidebar is opened.
 * Swap this for router.push(...) once the real pages exist.
 */
export function navReply(page: string): BotReply {
  return { text: `Opening **${page}**…` };
}

export const FALLBACK: BotReply = {
  text: "I can help with interviews, downloads, API keys (where to get and add them), your resume, or plans. What would you like?",
  options: [
    { label: "I have an interview", action: "interview" },
    { label: "Download the app", action: "download" },
    { label: "Show free API keys", action: "free" },
  ],
};

const BACK: Option = { label: "Back to start", action: "home" };
const NEED_KEY: Option = { label: "I need an API key", action: "keyq" };

/** Offers the next unfinished setup step, so every finished step leads somewhere. */
function nextOptions(setup: Setup): Option[] {
  const next = nextStep(setup);
  return next ? [{ label: next.cta, action: next.action, primary: true }, BACK] : [BACK];
}

const planName = (setup: Setup) => PLANS.find((p) => p.id === setup.plan)?.name;

/** The plan requirement is stated before the download, and again on the card. */
function downloadReply(os: Os, setup: Setup): BotReply {
  return {
    text: setup.plan
      ? `Here’s the desktop app for **${os}**. Install it, sign in with this account, then add your API key in the app.`
      : `The desktop app needs a **plan** to run, and you don’t have one yet. You can still install GUGU for **${os}** now: sign in with this account, then add your API key in the app.`,
    card: { kind: "download", os },
    options: setup.key ? [BACK] : [NEED_KEY, BACK],
  };
}

/** Where keys go: the desktop app. Links to it once the app has been downloaded. */
function addKeyReply(setup: Setup, lead = ""): BotReply {
  const text = `${lead} API keys are added **inside the GUGU desktop app**, not on this website, and they stay on your device.`.trim();
  if (!setup.app)
    return {
      text,
      options: [{ label: "Download the app", action: "download", primary: true }, ...(setup.key ? [] : [NEED_KEY]), BACK],
    };
  return {
    text: `${text} Once the app is installed, open its API key settings and paste your key there.`,
    card: { kind: "openApp" },
    note: "If the app doesn’t open, start GUGU from your computer and go to its API key settings.",
    options: [
      ...(setup.key ? [] : [{ ...NEED_KEY, primary: true }]),
      ...(setup.added ? [] : [{ label: "I’ve added my key", action: "keyAdded" as const, primary: setup.key }]),
      BACK,
    ],
  };
}

/** A paid key finishes the step; otherwise Gugu shows the free ones. */
function keyQuestion(lead = ""): BotReply {
  return {
    text: `${lead} **Do you already have a paid API key?** If not, I’ll show you free ones.`.trim(),
    options: [
      { label: "Yes, I have a key", action: "haveKey", primary: true },
      { label: "No, show free keys", action: "free" },
    ],
  };
}

/** Leads into the next unfinished setup step, after an optional opening sentence. */
function stepReply(setup: Setup, lead = ""): BotReply {
  switch (nextStep(setup)?.id) {
    case "app":
      return {
        text: `${lead} Next, **download the GUGU app**.`.trim(),
        options: [{ label: "Download the app", action: "download", primary: true }, BACK],
      };
    case "key":
      return keyQuestion(lead);
    case "added":
      return addKeyReply(setup, lead);
    default:
      return {
        text: `${lead} **You’re all set.** Open the GUGU app when your interview starts.`.trim(),
        // Choosing a plan is not a setup step, but the app does not run without one.
        ...(setup.plan
          ? { options: [BACK] }
          : {
              note: "The desktop app needs a plan to run. Choose one whenever you’re ready.",
              options: [{ label: "Choose a plan", action: "plan" }, BACK],
            }),
      };
  }
}

/** Asked only when the browser can't tell us the OS, or the user wants another platform. */
function pickOsReply(setup: Setup): BotReply {
  return {
    text: `${setup.plan ? "Happy to help." : "Heads up: the desktop app needs a **plan** to run."} **Which computer will you use for your interview?**`,
    options: [
      { label: "Windows", action: "dl_win", primary: true },
      { label: "Mac", action: "dl_mac" },
      { label: "Linux", action: "dl_lin" },
    ],
  };
}

const STEP_SAY: Record<Step["id"], string> = {
  app: "**download the GUGU app**",
  key: "**get an API key**",
  added: "**add the key inside the app**",
};

/** The main journey: names what is left to do and starts with the next step. */
function interviewReply(setup: Setup): BotReply {
  const todo = STEPS.filter((s) => !isDone(setup, s.id));
  if (!todo.length) {
    return {
      text: "Your setup is complete. **Would you like to create a new interview session or open your past sessions?**",
      options: [
        { label: "Create a session", action: "createSession", primary: true },
        { label: "Past sessions", action: "pastSessions" },
        { label: "Current session", action: "currentSession" },
      ],
    };
  }
  return {
    text: `Good luck! To get ready, ${todo.map((s) => STEP_SAY[s.id]).join(", then ")}. Your keys are stored only on your device, so there’s nothing to enter on this website.`,
    options: [
      { label: todo[0].cta, action: todo[0].action, primary: true },
      ...(setup.key || todo[0].id === "key" ? [] : [NEED_KEY]),
    ],
  };
}

/** `ctx.setup` is the progress after `action` has been applied (see setupAfter). */
export function respond(action: Action, ctx: Context): BotReply {
  const { setup } = ctx;
  switch (action) {
    case "interview":
      return interviewReply(setup);
    case "createSession":
      return {
        text: "Let’s create your interview session. Add the session name, company, role and interview type.",
        options: [{ label: "Create a session", action: "createSession", primary: true }],
      };
    case "pastSessions":
      return {
        text: "Your completed interview sessions and available transcripts are listed in **Past sessions**.",
        options: [{ label: "View past sessions", action: "pastSessions", primary: true }],
      };
    case "currentSession":
      return {
        text: "I’ll check whether you have a current interview session.",
        options: [{ label: "Check current session", action: "currentSession", primary: true }],
      };
    case "download":
      return ctx.os ? downloadReply(ctx.os, setup) : pickOsReply(setup);
    case "dl_pick":
      return pickOsReply(setup);
    case "dl_win":
      return downloadReply("Windows", setup);
    case "dl_mac":
      return downloadReply("Mac", setup);
    case "dl_lin":
      return downloadReply("Linux", setup);
    case "downloaded":
      return stepReply(setup, navReply("Downloads").text);
    case "keys":
      return addKeyReply(setup);
    case "keyq":
      return keyQuestion();
    case "haveKey":
      return stepReply(setup, "Perfect, that’s your key sorted.");
    case "keyAdded":
      return stepReply(setup, "Great, your key is added.");
    case "free":
      return {
        text: "No problem. Here are free options. Create a key with any of them, then tell me when you have it.",
        card: { kind: "free" },
        note: "Free tiers change often, so check each provider’s current limits.",
        options: [{ label: "I’ve got a key", action: "haveKey", primary: true }, BACK],
      };
    case "plan":
      return {
        text: setup.plan
          ? `You’re on the **${planName(setup)}** plan, so the desktop app is unlocked. You can switch plans below.`
          : "Plans unlock the desktop app. Pick one that fits your interview schedule.",
        card: { kind: "plans" },
        options: setup.plan ? nextOptions(setup) : [{ label: "I’ll do it later", action: "home" }],
      };
    case "sub_free":
    case "sub_monthly":
    case "sub_quarterly":
    case "sub_annual":
      return {
        text: `You’re on the **${planName(setup)}** plan, so the desktop app is unlocked.`,
        options: nextOptions(setup),
      };
    case "start":
      return navReply("App Preview");
    case "resume":
      return {
        text: setup.resume
          ? `Your resume **${setup.resume}** is on file. Add a new one to replace it.`
          : "Add your resume here so it’s handy during your sessions.",
        card: { kind: "upload" },
        options: [{ label: "I’ll do it later", action: "home" }],
      };
    case "resumeAdded":
      return {
        text: setup.resume
          ? `**${setup.resume}** is ready for your sessions.`
          : "Your resume is ready for your sessions.",
        options: nextOptions(setup),
      };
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

/** A finished reply as plain text, for the screen reader announcement. */
export function plain(reply: BotReply): string {
  const choices = reply.options?.length ? `Choices: ${reply.options.map((o) => o.label).join(", ")}.` : "";
  return [reply.text, reply.note, choices].filter(Boolean).join(" ").replace(/\*\*/g, "");
}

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
