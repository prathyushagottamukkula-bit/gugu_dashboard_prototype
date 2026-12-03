"use client";

import { useEffect, useMemo, useState } from "react";
import { APP_VERSION, FREE_PROVIDERS, tokenize, type BotReply, type Option, type Token } from "@/lib/gugu";

const THINK_MS = 650; // "Gugu is thinking…" pause
const TOKEN_MS = 28; // delay between streamed words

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
  reply: BotReply;
  onPick: (option: Option) => void;
  onNav: (page: string) => void;
  onProgress: () => void;
};

export default function BotMessage({ reply, onPick, onNav, onProgress }: Props) {
  const tokens = useMemo(() => tokenize(reply.text), [reply.text]);
  const [phase, setPhase] = useState<"thinking" | "typing" | "done">("thinking");
  const [count, setCount] = useState(0);
  const [answered, setAnswered] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setPhase("typing"), THINK_MS);
    return () => clearTimeout(t);
  }, []);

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
  const paraTokens = useMemo(() => (reply.para ? tokenize(reply.para) : []), [reply.para]);

  return (
    <div className="msg">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className={done ? "av" : "av think"} src="/gugu-logo.png" alt="Gugu" />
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
              <a
                href="#"
                onClick={(e) => {
                  e.preventDefault();
                  onNav("Downloads");
                }}
              >
                Download ↗
              </a>
            </div>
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
          </div>
        )}

        {done && reply.note && <small className="note">{reply.note}</small>}

        {done && reply.para && (
          <p className="para">
            <Rich tokens={paraTokens} />
          </p>
        )}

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
