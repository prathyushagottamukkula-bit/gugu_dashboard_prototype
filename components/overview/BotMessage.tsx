"use client";

import { useEffect, useMemo, useState } from "react";
import UploadCard from "./UploadCard";
import {
  APP_KEYS_LINK,
  APP_VERSION,
  FREE_PROVIDERS,
  OPENAI_API_PROVIDER,
  PLANS,
  plain,
  tokenize,
  type Action,
  type BotReply,
  type Setup,
  type Token,
} from "@/lib/gugu";

const THINK_MS = 250; // "Gugu is thinking…" pause
const TOKEN_MS = 14; // delay between streamed words

/** Renders tokens, merging neighbours with the same weight into one node. */
function Rich({ tokens }: { tokens: Token[] }) {
  const groups: Token[] = [];
  for (const tk of tokens) {
    const last = groups[groups.length - 1];
    if (last && last.b === tk.b) last.t += tk.t;
    else groups.push({ ...tk });
  }
  return (
    <>
      {groups.map((g, i) => (g.b ? <b key={i}>{g.t}</b> : <span key={i}>{g.t}</span>))}
    </>
  );
}

type Props = {
  id: number;
  reply: BotReply;
  /** Live setup progress, so cards in older messages stay current. */
  setup: Setup;
  /** A button in the reply was chosen. A null label adds no user bubble. */
  onPick: (option: { label: string | null; action: Action }) => void;
  onResume: (fileName: string) => void;
  onProgress: () => void;
  /** Called with the full reply as plain text once it has finished, for screen readers. */
  onDone: (id: number, text: string) => void;
};

export default function BotMessage({ id, reply, setup, onPick, onResume, onProgress, onDone }: Props) {
  const tokens = useMemo(() => tokenize(reply.text), [reply.text]);
  // No pause and no typing effect when the device asks for reduced motion.
  const [instant] = useState(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const [phase, setPhase] = useState<"thinking" | "typing" | "done">(instant ? "done" : "thinking");
  const [count, setCount] = useState(instant ? tokens.length : 0);
  const [answered, setAnswered] = useState(false);

  useEffect(() => {
    if (instant) return;
    const t = setTimeout(() => setPhase("typing"), THINK_MS);
    return () => clearTimeout(t);
  }, [instant]);

  useEffect(() => {
    if (phase !== "typing") return;
    const iv = setInterval(() => setCount((c) => c + 1), TOKEN_MS);
    return () => clearInterval(iv);
  }, [phase]);

  useEffect(() => {
    if (phase === "typing" && count >= tokens.length) setPhase("done");
  }, [phase, count, tokens.length]);

  // Keep the thread pinned to the bottom while text streams in.
  useEffect(() => {
    onProgress();
  }, [phase, count, onProgress]);

  const done = phase === "done";

  useEffect(() => {
    if (done) onDone(id, plain(reply));
  }, [done, id, reply, onDone]);

  const planName = PLANS.find((p) => p.id === setup.plan)?.name;

  return (
    <div className="msg">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className={done ? "av" : "av think"} src="/gugu-logo.png" alt="" />
      <div className="bub">
        {phase === "thinking" ? (
          <span className="typing">Gugu is thinking…</span>
        ) : (
          <Rich tokens={tokens.slice(0, count)} />
        )}

        {done && reply.card?.kind === "download" && (
          <div className="card">
            <div className="free">
              <div>
                <b>GUGU AI for {reply.card.os}</b>
                <small>Latest version {APP_VERSION}</small>
              </div>
              <button className="link" onClick={() => onPick({ label: null, action: "downloaded" })}>
                Download ↓
              </button>
            </div>
            <div className="free">
              {planName ? (
                <div>
                  <b>{planName} plan active</b>
                  <small>The app is unlocked</small>
                </div>
              ) : (
                <>
                  <div>
                    <b>Plan needed</b>
                    <small>The app won’t run without one</small>
                  </div>
                  <button className="link" onClick={() => onPick({ label: "Choose a plan", action: "plan" })}>
                    Choose a plan
                  </button>
                </>
              )}
            </div>
            <button className="link more" onClick={() => onPick({ label: "Other platforms", action: "dl_pick" })}>
              Other platforms
            </button>
          </div>
        )}

        {done && reply.card?.kind === "free" && (
          <div className="card">
            {FREE_PROVIDERS.map((p) => (
              <div className="free" key={p.name}>
                <div>
                  <b>{p.name}</b>
                  <small>{p.blurb}</small>
                </div>
                <a href={p.url} target="_blank" rel="noopener noreferrer">
                  Get key ↗
                </a>
              </div>
            ))}
            <small className="provider-section-label">API with separate billing</small>
            <div className="free">
              <div>
                <b>{OPENAI_API_PROVIDER.name}</b>
                <small>{OPENAI_API_PROVIDER.blurb}</small>
              </div>
              <a href={OPENAI_API_PROVIDER.url} target="_blank" rel="noopener noreferrer">
                Get key ↗
              </a>
            </div>
          </div>
        )}

        {done && reply.card?.kind === "openApp" && (
          <div className="card">
            <div className="free">
              <div>
                <b>GUGU desktop app</b>
                <small>API key settings</small>
              </div>
              <a href={APP_KEYS_LINK}>Open the app ↗</a>
            </div>
          </div>
        )}

        {done && reply.card?.kind === "plans" && (
          <div className="plans">
            {PLANS.map((p) => {
              const current = p.id === setup.plan;
              return (
                <div className="card plan" key={p.id}>
                  <b>{p.name}</b>
                  <span className="price">{p.price}</span>
                  <small>{p.blurb}</small>
                  <button
                    className={current ? "opt" : "opt pri"}
                    disabled={current}
                    aria-label={current ? `${p.name}, current plan` : `Subscribe to ${p.name}`}
                    onClick={() => onPick({ label: `Subscribe to ${p.name}`, action: `sub_${p.id}` })}
                  >
                    {current ? "Current plan" : "Subscribe"}
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {done && reply.card?.kind === "upload" && <UploadCard current={setup.resume} onFile={onResume} />}

        {done && reply.note && <small className="note">{reply.note}</small>}

        {done && reply.options && (
          <div className="opts">
            {reply.options.map((o) => (
              <button
                key={o.action + o.label}
                className={o.primary ? "opt pri" : "opt"}
                disabled={answered}
                onClick={() => {
                  setAnswered(true);
                  onPick(o);
                }}
              >
                {o.label}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
