"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import BotMessage from "./BotMessage";
import { CHIPS, FALLBACK, NAV_ITEMS, intent, navReply, respond, type Action, type BotReply } from "@/lib/gugu";

type Msg = { id: number; role: "user"; text: string } | { id: number; role: "bot"; reply: BotReply };

export default function Overview() {
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const nextId = useRef(0);
  const scrollRef = useRef<HTMLDivElement>(null);

  const scrollDown = useCallback(() => {
    setTimeout(() => {
      const el = scrollRef.current;
      if (el) el.scrollTop = el.scrollHeight;
    }, 30);
  }, []);

  useEffect(() => {
    if (messages.length) scrollDown();
  }, [messages.length, scrollDown]);

  /** Adds an optional user bubble followed by Gugu's reply. */
  const post = useCallback((userText: string | null, reply: BotReply) => {
    const added: Msg[] = [];
    if (userText) added.push({ id: nextId.current++, role: "user", text: userText });
    added.push({ id: nextId.current++, role: "bot", reply });
    setMessages((m) => [...m, ...added]);
  }, []);

  const ask = useCallback((label: string, action: Action) => post(label, respond(action)), [post]);
  const openPage = useCallback((page: string) => post(null, navReply(page)), [post]);

  const send = () => {
    const t = input.trim();
    if (!t) return;
    setInput("");
    const action = intent(t);
    post(t, action ? respond(action) : FALLBACK);
  };

  const toggleTheme = () => {
    const root = document.documentElement;
    const cur =
      root.getAttribute("data-theme") ||
      (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
    const next = cur === "dark" ? "light" : "dark";
    root.setAttribute("data-theme", next);
    try {
      localStorage.setItem("gugu-theme", next);
    } catch {}
  };

  const showHero = messages.length === 0;

  return (
    <div className="app">
      <aside>
        <div className="logo">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/gugu-logo.png" alt="" />
          <span>
            GUGU <b>AI</b>
          </span>
        </div>
        <button className="nav on" onClick={() => setMessages([])}>
          Overview
        </button>
        {NAV_ITEMS.map((n) => (
          <button key={n} className="nav" onClick={() => openPage(n)}>
            {n}
          </button>
        ))}
        <div className="sp" />
        <button className="nav" onClick={() => openPage("Logout")}>
          Logout
        </button>
      </aside>

      <main>
        <header>
          <h1>Overview</h1>
          <div className="header-right">
            <span className="pill">
              <i className="dot" />
              Gugu is online
            </span>
            <button className="tg" onClick={toggleTheme} aria-label="Switch light or dark theme">
              ◐
            </button>
          </div>
        </header>

        <div id="scroll" ref={scrollRef}>
          <div className="col">
            {showHero && (
              <>
                <div className="hero">
                  <div className="hero-bird" role="img" aria-label="Gugu the bird">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src="/gugu-body.png" alt="" />
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img className="hd" src="/gugu-head.png" alt="" />
                  </div>
                  <i className="shadow" />
                  <p className="tag">Be patient. Strike when it counts.</p>
                </div>
                <div className="chips">
                  {CHIPS.map((c) => (
                    <button key={c.action} className="chip" onClick={() => ask(c.title, c.action)}>
                      <b>{c.title}</b>
                      <span>{c.sub}</span>
                    </button>
                  ))}
                </div>
              </>
            )}

            <div id="thread">
              {messages.map((m) =>
                m.role === "user" ? (
                  <div className="msg u" key={m.id}>
                    <div className="bub">{m.text}</div>
                  </div>
                ) : (
                  <BotMessage
                    key={m.id}
                    reply={m.reply}
                    onPick={(o) => ask(o.label, o.action)}
                    onNav={openPage}
                    onProgress={scrollDown}
                  />
                ),
              )}
            </div>
          </div>
        </div>

        <div className="bar">
          <div className="comp">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") send();
              }}
              placeholder="Ask GUGU… e.g. “I have an interview tomorrow”"
              autoComplete="off"
              aria-label="Message"
            />
            <button className="send" onClick={send} aria-label="Send">
              ↑
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
