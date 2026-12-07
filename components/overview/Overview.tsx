"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import BotMessage from "./BotMessage";
import {
  FALLBACK,
  FREE_PROVIDERS,
  PLANS,
  greeting,
  intent,
  respond,
  setupAfter,
  type Action,
  type BotReply,
  type PlanId,
} from "@/lib/gugu";
import {
  THEME_KEY,
  getClient,
  markVisited,
  saveSetup,
  subscribe,
  type ClientState,
} from "@/lib/client";

type Msg = { id: number; role: "user"; text: string } | { id: number; role: "bot"; reply: BotReply };
type Session = {
  id: string;
  name: string;
  company: string;
  role: string;
  type: string;
  createdAt: string;
  status: "active" | "completed";
  duration?: string;
  rating?: string;
};

const SESSION_KEY = "gugu-sessions";
const PROFILE_KEY = "gugu-profile";
const REMOTE_KEY = "gugu-remote-code";
const MODEL_KEY = "gugu-selected-model";
const MOBILE = "(max-width: 720px)";

const CHAT_MODELS = [
  { id: "auto", name: "Auto" },
  { id: "gemini", name: "Gemini" },
  { id: "mistral", name: "Mistral" },
  { id: "openrouter", name: "OpenRouter" },
];

const ICON = {
  width: 20,
  height: 20,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": true,
} as const;

function readSessions(): Session[] {
  try {
    const value = JSON.parse(localStorage.getItem(SESSION_KEY) ?? "[]");
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
}

function readProfile() {
  try {
    const value = JSON.parse(localStorage.getItem(PROFILE_KEY) ?? "null");
    if (value && typeof value === "object") {
      return {
        name: typeof value.name === "string" ? value.name : "Prathyusha Gottamukkula",
        email: typeof value.email === "string" ? value.email : "prathyushagottamukkula@gmail.com",
        mobile: typeof value.mobile === "string" ? value.mobile : "7899926546",
        countryCode: typeof value.countryCode === "string" ? value.countryCode : "+91",
        designation: typeof value.designation === "string" ? value.designation : "",
        linkedin: typeof value.linkedin === "string" ? value.linkedin : "",
        loginMethod: typeof value.loginMethod === "string" ? value.loginMethod : "Google",
        hasPassword: value.hasPassword === true,
      };
    }
  } catch {}
  return {
    name: "Prathyusha Gottamukkula",
    email: "prathyushagottamukkula@gmail.com",
    mobile: "7899926546",
    countryCode: "+91",
    designation: "",
    linkedin: "",
    loginMethod: "Google",
    hasPassword: false,
  };
}

export default function Overview() {
  const client = useSyncExternalStore<ClientState | null>(subscribe, getClient, () => null);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [modal, setModal] = useState<"session" | "subscription" | "profile" | "past" | "remote" | null>(null);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [profile, setProfile] = useState(readProfile);
  const [remoteCode, setRemoteCode] = useState("");
  const [remoteStatus, setRemoteStatus] = useState<"disconnected" | "waiting" | "connected">("disconnected");
  const [joinCode, setJoinCode] = useState("");
  const [joinStatus, setJoinStatus] = useState("");
  const [chatModel, setChatModel] = useState("auto");
  const [sessionForm, setSessionForm] = useState({
    name: "",
    company: "",
    role: "",
    type: "Technical interview",
  });
  const nextId = useRef(0);
  const scrollRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    markVisited();
    setSessions(readSessions());
    try {
      setRemoteCode(localStorage.getItem(REMOTE_KEY) ?? "");
      const savedModel = localStorage.getItem(MODEL_KEY);
      if (CHAT_MODELS.some((model) => model.id === savedModel)) setChatModel(savedModel ?? "auto");
    } catch {}
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    closeRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuOpen(false);
    };
    const mq = window.matchMedia(MOBILE);
    const onResize = () => {
      if (!mq.matches) setMenuOpen(false);
    };
    document.addEventListener("keydown", onKey);
    mq.addEventListener("change", onResize);
    return () => {
      document.removeEventListener("keydown", onKey);
      mq.removeEventListener("change", onResize);
      menuButtonFocus();
    };
  }, [menuOpen]);

  const menuButtonFocus = () => menuRef.current?.focus();

  const scrollDown = useCallback(() => {
    setTimeout(() => {
      const el = scrollRef.current;
      if (el) el.scrollTop = el.scrollHeight;
    }, 30);
  }, []);

  useEffect(() => {
    if (messages.length) scrollDown();
  }, [messages.length, scrollDown]);

  const post = useCallback((userText: string | null, reply: BotReply) => {
    const added: Msg[] = [];
    if (userText) added.push({ id: nextId.current++, role: "user", text: userText });
    added.push({ id: nextId.current++, role: "bot", reply });
    setMessages((current) => [...current, ...added]);
  }, []);

  const ask = useCallback(
    (label: string | null, action: Action) => {
      if (!client) return;
      if (action === "createSession") {
        setModal("session");
        return;
      }
      if (action === "pastSessions") {
        setModal("past");
        return;
      }
      if (action === "currentSession") {
        const current = sessions.find((session) => session.status === "active");
        if (current) {
          post(label, {
            text: `Your active session is **${current.name}** for ${current.company || "your interview"}. Open GUGU on your desktop to continue.`,
          });
        } else {
          post(label, {
            text: "There is no active session yet.",
            options: [{ label: "Create a session", action: "createSession", primary: true }],
          });
        }
        return;
      }
      const setup = setupAfter(client.setup, action);
      if (setup !== client.setup) saveSetup(setup);
      post(label, respond(action, { setup, os: client.os }));
      scrollDown();
    },
    [client, post, scrollDown, sessions],
  );

  const send = () => {
    const text = input.trim();
    if (!text) return;
    setInput("");
    const action = intent(text);
    if (action) ask(text, action);
    else post(text, FALLBACK);
  };

  const toggleTheme = () => {
    const root = document.documentElement;
    const current =
      root.getAttribute("data-theme") ||
      (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
    const next = current === "dark" ? "light" : "dark";
    root.setAttribute("data-theme", next);
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch {}
  };

  const setupComplete = !!client?.setup.app && !!client?.setup.added && !!client?.setup.plan;
  const planName = PLANS.find((plan) => plan.id === client?.setup.plan)?.name ?? "Free";
  const activeSession = sessions.find((session) => session.status === "active");
  const pastSessions = sessions.filter((session) => session.status === "completed");

  const createSession = (event: React.FormEvent) => {
    event.preventDefault();
    const session: Session = {
      id: crypto.randomUUID(),
      name: sessionForm.name.trim(),
      company: sessionForm.company.trim(),
      role: sessionForm.role.trim(),
      type: sessionForm.type,
      createdAt: new Date().toISOString(),
      status: "active",
    };
    const next = [session, ...sessions.map((item) => ({ ...item, status: "completed" as const }))];
    setSessions(next);
    localStorage.setItem(SESSION_KEY, JSON.stringify(next));
    setModal(null);
    setSessionForm({ name: "", company: "", role: "", type: "Technical interview" });
    post(null, {
      text: `**${session.name}** is ready. Open the GUGU desktop app and start the interview from your synced session.`,
      options: [{ label: "View current session", action: "start", primary: true }],
    });
  };

  const completeSession = () => {
    if (!activeSession) return;
    const next = sessions.map((session) =>
      session.id === activeSession.id ? { ...session, status: "completed" as const } : session,
    );
    setSessions(next);
    localStorage.setItem(SESSION_KEY, JSON.stringify(next));
  };

  const generateRemoteCode = () => {
    const code = String(Math.floor(100000000 + Math.random() * 900000000));
    setRemoteCode(code);
    setRemoteStatus("waiting");
    localStorage.setItem(REMOTE_KEY, code);
  };

  const copyRemoteCode = async () => {
    if (!remoteCode) return;
    try {
      await navigator.clipboard.writeText(remoteCode);
      setJoinStatus("Code copied.");
    } catch {
      setJoinStatus(`Share this code: ${remoteCode}`);
    }
  };

  const choosePlan = (plan: PlanId) => {
    if (!client) return;
    const setup = setupAfter(client.setup, `sub_${plan}`);
    saveSetup(setup);
    setModal(null);
  };

  const saveProfile = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const next = {
      name: String(data.get("name") ?? ""),
      email: String(data.get("email") ?? ""),
      countryCode: String(data.get("countryCode") ?? "+91"),
      mobile: String(data.get("mobile") ?? ""),
      designation: String(data.get("designation") ?? ""),
      linkedin: String(data.get("linkedin") ?? ""),
      loginMethod: profile.loginMethod,
      hasPassword: String(data.get("password") ?? "").length > 0 || profile.hasPassword,
    };
    setProfile(next);
    localStorage.setItem(PROFILE_KEY, JSON.stringify(next));
    setModal(null);
  };

  return (
    <div className={menuOpen ? "app menu-open" : "app"}>
      <aside id="sidebar" aria-label="Main menu">
        <div className="logo">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/gugu-logo.png" alt="" />
          <span>GUGU <b>AI</b></span>
          <button ref={closeRef} className="icon close" onClick={() => setMenuOpen(false)} aria-label="Close menu">
            <svg {...ICON}><path d="M6 6l12 12M18 6L6 18" /></svg>
          </button>
        </div>
        <button className="nav on" aria-current="page" onClick={() => setMenuOpen(false)}>
          <span className="nav-label"><svg {...ICON}><rect x="4" y="4" width="6" height="6" /><rect x="14" y="4" width="6" height="6" /><rect x="4" y="14" width="6" height="6" /><rect x="14" y="14" width="6" height="6" /></svg>Overview</span>
        </button>

        <div className="sidebar-spacer" />
        <div className="plan-mini">
          <div>
            <small>Current plan</small>
            <b>{planName} Plan</b>
          </div>
          <button onClick={() => setModal("subscription")}>Upgrade</button>
        </div>
        <div className="account">
          <button className="account-button" onClick={() => setAccountOpen((open) => !open)} aria-expanded={accountOpen}>
            <span className="avatar">{profile.name.split(" ").map((part: string) => part[0]).join("").slice(0, 2)}</span>
            <span><b>{profile.name}</b><small>Account</small></span>
            <svg {...ICON}><path d="m8 10 4 4 4-4" /></svg>
          </button>
          {accountOpen && (
            <div className="account-menu">
              <button onClick={() => { setAccountOpen(false); setModal("profile"); }}>Profile &amp; Settings</button>
              <button onClick={() => { setAccountOpen(false); setModal("subscription"); }}>Subscription</button>
              <button onClick={() => { setAccountOpen(false); setMessages([]); }}>Logout</button>
            </div>
          )}
        </div>
      </aside>
      <div className="scrim" onClick={() => setMenuOpen(false)} />

      <main inert={menuOpen}>
        <header>
          <div className="header-left">
            <button ref={menuRef} className="icon menu" onClick={() => setMenuOpen(true)} aria-label="Open menu">
              <svg {...ICON}><path d="M4 7h16M4 12h16M4 17h16" /></svg>
            </button>
            <h1>Overview</h1>
          </div>
          <button className="icon tg" onClick={toggleTheme} title="Switch theme" aria-label="Switch theme">
            <svg {...ICON} className="moon"><path d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5a8.5 8.5 0 1 0 11 11z" /></svg>
            <svg {...ICON} className="sun"><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></svg>
          </button>
        </header>

        <div id="scroll" ref={scrollRef}>
          <div className="workspace">
            <section className="chat-hero" aria-labelledby="chat-heading">
              <div className="chat-bird" role="img" aria-label="GUGU AI assistant">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/gugu-body.png" alt="" />
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img className="chat-bird-head" src="/gugu-head.png" alt="" />
              </div>
              <h2 id="chat-heading">{greeting(client?.setup ?? null).hello} How can I help?</h2>
              <p>Ask about interviews, setup, API keys or plans.</p>
              <div className="quick-questions">
                <button onClick={() => ask("I have an interview", "interview")}><b>I have an interview</b><span>Get set up and start practising</span></button>
                <button onClick={() => ask("Where do I add my API key?", "keys")}><b>Where do I add my API key?</b><span>Keys stay on your device</span></button>
                <button onClick={() => ask("Show free API key providers", "free")}><b>Show free API keys</b><span>Providers with free-tier options</span></button>
                <button onClick={() => ask("Download the desktop app", "download")}><b>Download the desktop app</b><span>Windows, Mac or Linux</span></button>
                <button onClick={() => setModal("subscription")}><b>Choose a plan</b><span>View available plans</span></button>
                <button onClick={() => ask("Upload my resume", "resume")}><b>Upload my resume</b><span>Keep it handy for sessions</span></button>
              </div>
            </section>

            {setupComplete ? (
              <section className="setup-complete">
                <span aria-hidden="true">✓</span>
                <div>
                  <b>Setup complete</b>
                  <small>{planName} plan · Desktop app ready</small>
                </div>
                <div className="setup-complete-actions">
                  <button className="primary" onClick={() => setModal("session")}>Create a session</button>
                  <button onClick={() => setModal("past")}>Past sessions</button>
                </div>
              </section>
            ) : (
              <section className="setup-section">
                <div className="section-heading">
                  <div><small>Get started</small><h2>Set up GUGU AI</h2></div>
                  <span>{[client?.setup.app, client?.setup.added, client?.setup.plan].filter(Boolean).length}/3</span>
                </div>
                <div className="setup-grid">
                  <article className={client?.setup.app ? "setup-card done" : "setup-card"}>
                    <span className="step-number">{client?.setup.app ? "✓" : "1"}</span>
                    <div><b>Download desktop app</b><p>Install GUGU AI on your Windows, Mac or Linux computer.</p></div>
                    <button onClick={() => ask("Download the desktop app", "download")}>{client?.setup.app ? "Downloaded" : "Download app"}</button>
                  </article>
                  <article className={client?.setup.added ? "setup-card done" : "setup-card"}>
                    <span className="step-number">{client?.setup.added ? "✓" : "2"}</span>
                    <div><b>Add API key in desktop app</b><p>Open Settings → API Keys. Your key stays locally on your device.</p></div>
                    <button onClick={() => ask("How do I add my API key?", "keys")}>View instructions</button>
                  </article>
                  <article className={client?.setup.plan ? "setup-card done" : "setup-card"}>
                    <span className="step-number">{client?.setup.plan ? "✓" : "3"}</span>
                    <div><b>Choose a plan</b><p>Select Free, Monthly, Quarterly or Annual access.</p></div>
                    <button onClick={() => setModal("subscription")}>{client?.setup.plan ? "Change plan" : "Choose plan"}</button>
                  </article>
                </div>
              </section>
            )}

            <section className="feature-grid">
              <article className="feature-card interview-card">
                <div className="feature-icon interview-icon">
                  <Image src="/interview-copilot-icon.png" alt="Interview Copilot" width={512} height={512} />
                </div>
                <div className="feature-copy">
                  <small>Interview Copilot</small>
                  <p>Your real-time interview companion. Create a session, connect your desktop app, and get AI assistance during your interview.</p>
                </div>
                <div className="feature-actions">
                  <button className="primary" onClick={() => setModal("session")}>Create a session</button>
                  <button onClick={() => activeSession ? post(null, { text: `Your active session is **${activeSession.name}** for ${activeSession.company || "your interview"}. Open GUGU on your desktop to continue.`, options: [{ label: "Complete session", action: "home" }] }) : post(null, { text: "There is no active session yet. Create one to sync it with the GUGU desktop app.", options: [{ label: "Create a session", action: "interview", primary: true }] })}>
                    Current session{activeSession ? ` · ${activeSession.name}` : ""}
                  </button>
                  <button onClick={() => setModal("past")}>Past sessions{pastSessions.length ? ` · ${pastSessions.length}` : ""}</button>
                </div>
              </article>

              <article className="feature-card screen-card">
                <div className="feature-icon shadow-icon">
                  <Image src="/shadow-friend-icon.png" alt="Shadow Friend" width={512} height={512} />
                </div>
                <div className="feature-copy">
                  <small>Shadow Friend</small>
                  <p>Connect with a trusted shadow friend who can remotely view your screen and help during your interview.</p>
                </div>
                <div className="screen-status">
                  <span className={remoteStatus === "connected" ? "status-dot online" : "status-dot"} />
                  {remoteStatus === "connected" ? "Connection active" : remoteStatus === "waiting" ? "Waiting for approval" : "Not connected"}
                </div>
                <button className="primary" onClick={() => setModal("remote")}>
                  {remoteStatus === "connected" ? "Manage connection" : "Connect Shadow Friend"}
                </button>
              </article>
            </section>

            {messages.length > 0 && (
              <section className="assistant-panel">
                <div className="assistant-heading">
                  <div><span className="assistant-avatar">G</span><b>Gugu AI</b></div>
                  <button onClick={() => setMessages([])}>Clear</button>
                </div>
                <div className="thread">
                  {messages.map((message) =>
                    message.role === "user" ? (
                      <div className="msg u" key={message.id}><div className="bub">{message.text}</div></div>
                    ) : (
                      client && <BotMessage key={message.id} id={message.id} reply={message.reply} setup={client.setup} onPick={(option) => ask(option.label, option.action)} onResume={() => {}} onProgress={scrollDown} onDone={() => {}} />
                    ),
                  )}
                </div>
              </section>
            )}
          </div>
        </div>

        <div className="bar">
          <div className="comp">
            <select
              className="model-select"
              value={chatModel}
              onChange={(event) => {
                const next = event.target.value;
                setChatModel(next);
                try {
                  localStorage.setItem(MODEL_KEY, next);
                } catch {}
              }}
              aria-label="AI model"
            >
              {CHAT_MODELS.map((model) => (
                <option key={model.id} value={model.id}>{model.name}</option>
              ))}
            </select>
            <input value={input} onChange={(event) => setInput(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") send(); }} placeholder="Ask GUGU AI a question..." aria-label="Message GUGU AI" />
            <button className="send" onClick={send} aria-label="Send">↑</button>
          </div>
        </div>
      </main>

      {modal === "session" && (
        <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setModal(null); }}>
          <form className="modal" onSubmit={createSession}>
            <div className="modal-heading"><div><small>Interview Copilot</small><h2>Create a session</h2></div><button type="button" className="icon" onClick={() => setModal(null)}>×</button></div>
            <label>Session name<input required value={sessionForm.name} onChange={(event) => setSessionForm({ ...sessionForm, name: event.target.value })} placeholder="Product interview practice" /></label>
            <div className="form-grid">
              <label>Company name<input required value={sessionForm.company} onChange={(event) => setSessionForm({ ...sessionForm, company: event.target.value })} placeholder="Company" /></label>
              <label>Job role<input required value={sessionForm.role} onChange={(event) => setSessionForm({ ...sessionForm, role: event.target.value })} placeholder="Product Manager" /></label>
            </div>
            <label>Interview type<select value={sessionForm.type} onChange={(event) => setSessionForm({ ...sessionForm, type: event.target.value })}><option>Technical interview</option><option>Behavioral interview</option><option>System design</option><option>HR interview</option><option>General practice</option></select></label>
            <div className="modal-actions"><button type="button" onClick={() => setModal(null)}>Cancel</button><button className="primary" type="submit">Create & sync session</button></div>
            <small className="integration-note">Session details are stored locally in this prototype. Backend syncing requires a session API.</small>
          </form>
        </div>
      )}

      {modal === "subscription" && (
        <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setModal(null); }}>
          <section className="modal subscription-modal">
            <div className="modal-heading"><div><small>Subscription</small><h2>Choose your plan</h2></div><button className="icon" onClick={() => setModal(null)}>×</button></div>
            <div className="plan-grid">
              {PLANS.map((plan) => (
                <article className={plan.id === client?.setup.plan ? "plan-card current" : "plan-card"} key={plan.id}>
                  <b>{plan.name}</b><strong>{plan.price}<small>{plan.id === "free" ? "" : plan.id === "monthly" ? "/month" : plan.id === "quarterly" ? "/quarter" : "/year"}</small></strong>
                  <p>{plan.blurb}</p>
                  <button disabled={plan.id === client?.setup.plan} onClick={() => choosePlan(plan.id)}>{plan.id === client?.setup.plan ? "Current plan" : plan.id === "free" ? "Choose Free" : "Choose plan"}</button>
                </article>
              ))}
            </div>
            <small className="integration-note">Razorpay checkout will open here in the live dashboard. No payment is processed in this prototype.</small>
          </section>
        </div>
      )}

      {modal === "profile" && (
        <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setModal(null); }}>
          <form className="modal settings-modal" onSubmit={saveProfile}>
            <div className="settings-heading">
              <h2>Profile &amp; Settings</h2>
              <span className={profile.name && profile.email && profile.mobile ? "setup-badge" : "setup-badge incomplete"}>
                {profile.name && profile.email && profile.mobile ? "Setup complete" : "Setup incomplete"}
              </span>
              <button type="button" className="icon" onClick={() => setModal(null)}>×</button>
            </div>
            <div className="settings-layout">
              <section className="settings-account">
                <div className="settings-section-heading">
                  <h3>Account</h3>
                  <span>Required</span>
                </div>
                <label>Full name *<input name="name" required defaultValue={profile.name} /></label>
                <label>Email *<input name="email" type="email" required defaultValue={profile.email} /><small className="verified">Verified</small></label>
                <label>Mobile number *
                  <div className="phone-field">
                    <select name="countryCode" defaultValue={profile.countryCode} aria-label="Country code">
                      <option value="+91">🇮🇳 +91</option>
                      <option value="+1">🇺🇸 +1</option>
                      <option value="+44">🇬🇧 +44</option>
                      <option value="+61">🇦🇺 +61</option>
                    </select>
                    <input name="mobile" required inputMode="tel" defaultValue={profile.mobile} />
                  </div>
                </label>
                <div className="form-grid">
                  <label>Designation<select name="designation" defaultValue={profile.designation}><option value="">Choose your designation</option><option>Student</option><option>Software Engineer</option><option>Product Manager</option><option>Designer</option><option>Other</option></select></label>
                  <label>LinkedIn URL<input name="linkedin" type="url" defaultValue={profile.linkedin} placeholder="https://linkedin.com/in/your-name" /></label>
                </div>
              </section>

              <div className="settings-side">
                <section className="settings-password">
                  <div className="settings-section-heading">
                    <h3>Password</h3>
                    <span>{profile.hasPassword ? "Set" : "Optional"}</span>
                  </div>
                  {profile.loginMethod === "Google" ? (
                    <p>You logged in with <b>{profile.loginMethod}</b>. You can optionally set a password for email and password login.</p>
                  ) : (
                    <p>Login method: <b>{profile.loginMethod}</b>. Use your current password or change it below.</p>
                  )}
                  <label className="password-label">New password (optional)<input name="password" type="password" minLength={8} placeholder="Set a password" autoComplete="new-password" /></label>
                  {profile.loginMethod === "Google" && <small>Keeping Google login is recommended. A password is not required.</small>}
                  {profile.hasPassword && <button type="button" className="password-reset" onClick={() => setModal(null)}>Change password</button>}
                </section>

                <section className="settings-checklist">
                  <div className="settings-section-heading">
                    <h3>Setup checklist</h3>
                    <span>{[profile.name, profile.email, profile.mobile].filter((value) => value).length} / 3</span>
                  </div>
                  <ul>
                    <li className={profile.name ? "ok" : ""}><i>✓</i>Full name</li>
                    <li className={profile.email ? "ok" : ""}><i>✓</i>Email</li>
                    <li className={profile.mobile ? "ok" : ""}><i>✓</i>Mobile number</li>
                  </ul>
                  <button className="primary full" type="submit">Save &amp; continue</button>
                </section>
              </div>
            </div>
          </form>
        </div>
      )}

      {modal === "past" && (
        <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setModal(null); }}>
          <section className="modal sessions-modal">
            <div className="sessions-heading">
              <div><h2>Sessions</h2><p>Every interview session from the desktop app, synced to your account.</p></div>
              <button className="primary" onClick={() => { setModal("session"); }}>+ Create session</button>
            </div>
            {pastSessions.length ? (
              <div className="sessions-table">
                <div className="sessions-row sessions-head"><b>Title</b><b>Date</b><b>Duration</b><b>Rating</b><b></b></div>
                {pastSessions.map((session) => (
                  <div className="sessions-row" key={session.id}>
                    <b>{session.name}</b>
                    <span>{new Date(session.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })}</span>
                    <span>{session.duration ?? "Not available"}</span>
                    <span>{session.rating ?? "Not rated"}</span>
                    <button onClick={() => { setModal(null); post(null, { text: `Opening **${session.name}**. Transcript and review details will appear here when session data is synced.`, options: [{ label: "Back to start", action: "home" }] }); }}>Open ›</button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="sessions-empty">
                <div><b>No completed sessions</b><p>Create a session to start your next interview.</p></div>
                <button onClick={() => setModal("session")}>Create session</button>
              </div>
            )}
            {activeSession && <button className="primary complete-session" onClick={completeSession}>Complete current session</button>}
          </section>
        </div>
      )}

      {modal === "remote" && (
        <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setModal(null); }}>
          <section className="modal remote-modal">
            <div className="modal-heading"><div><small>Shadow Friend</small><h2>Connection</h2></div><button className="icon" onClick={() => setModal(null)}>×</button></div>
            <div className="remote-owner">
              <b>Computer owner</b>
              <p>Open GUGU desktop app → Settings → Remote Screen, then create a nine-digit code.</p>
              {remoteCode ? <div className="code-row"><strong>{remoteCode}</strong><button onClick={copyRemoteCode}>Copy</button></div> : <button className="primary" onClick={generateRemoteCode}>Generate connection code</button>}
              {remoteStatus !== "disconnected" && <button className="disconnect" onClick={() => { setRemoteStatus("disconnected"); setJoinStatus(""); }}>Disconnect</button>}
            </div>
            <div className="remote-join">
              <b>Shadow Friend</b>
              <p>Enter the nine-digit code shared by the computer owner.</p>
              <div className="join-row"><input value={joinCode} maxLength={9} inputMode="numeric" onChange={(event) => setJoinCode(event.target.value.replace(/\D/g, ""))} placeholder="123 456 789" /><button onClick={() => setJoinStatus(joinCode.length === 9 ? "Connection request sent. Waiting for desktop approval." : "Enter a valid nine-digit code.")}>Request connection</button></div>
              {joinStatus && <small role="status">{joinStatus}</small>}
            </div>
            <small className="integration-note">The existing desktop remote-screen approval and nine-digit code mechanism must be connected through the remote-screen API.</small>
          </section>
        </div>
      )}
    </div>
  );
}
