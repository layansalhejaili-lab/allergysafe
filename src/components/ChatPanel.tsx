"use client";
import { useEffect, useId, useRef, useState } from "react";
import { Icon } from "./Icon";

export type ChatStrings = {
  title: string; intro: string; examples: string[]; placeholder: string; label: string; send: string; sending: string;
  close: string; clear: string; you: string; assistant: string; fromRecipe: string; suggestion: string; notSure: string;
  wrong: string; wrongLabel: string; wrongSend: string; cancel: string; edit: string; retry: string; error: string;
  notConfigured: string; limit: string; busy: string; modelNote: string; correctionPrefix: string; open: string;
};

type Part = { label: "from_recipe" | "suggestion" | "not_sure"; text: string };
type Msg =
  | { id: number; role: "user"; text: string }
  | { id: number; role: "assistant"; parts: Part[] }
  | { id: number; role: "error"; kind: string };

let nextId = 1;

/**
 * Conversational AI layer (text). Desktop: always-visible side panel. Phone: opened from a
 * floating button as a full-screen sheet. Every answer is labelled as recipe fact,
 * unverified suggestion or "not sure", and every answer can be corrected, edited or retried.
 */
/** What the server needs to ground answers: the saved recipe, allergy list and swap choices (never the name). */
export type ChatContext = Record<string, unknown>;

export function ChatPanel({ context, s, enabled }: { context: () => ChatContext; s: ChatStrings; enabled: boolean }) {
  const [open, setOpen] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [correcting, setCorrecting] = useState<number | null>(null);
  const [correction, setCorrection] = useState("");
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const fabRef = useRef<HTMLButtonElement>(null);
  const logRef = useRef<HTMLDivElement>(null);
  const titleId = useId();

  useEffect(() => {
    logRef.current?.scrollTo({ top: logRef.current.scrollHeight });
  }, [msgs, busy]);

  useEffect(() => {
    if (!open) return;
    inputRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closePanel();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  function closePanel() {
    setOpen(false);
    fabRef.current?.focus();
  }

  const label = (l: Part["label"]) => (l === "from_recipe" ? s.fromRecipe : l === "suggestion" ? s.suggestion : s.notSure);

  function historyFrom(list: Msg[]) {
    return list
      .filter((m): m is Extract<Msg, { role: "user" | "assistant" }> => m.role !== "error")
      .map((m) => (m.role === "user" ? { role: "user" as const, text: m.text } : { role: "assistant" as const, text: m.parts.map((p) => `[${p.label}] ${p.text}`).join("\n") }));
  }

  /** Wizard of Oz mode: poll until a study team member answers (up to 3 minutes). */
  async function waitForAnswer(id: string): Promise<{ answer?: { parts: Part[] }; error?: string }> {
    const deadline = Date.now() + 180_000;
    while (Date.now() < deadline) {
      await new Promise((r) => setTimeout(r, 1500));
      const r = await fetch(`/api/chat?pending=${encodeURIComponent(id)}`, { cache: "no-store" }).catch(() => null);
      if (!r) continue;
      const d = await r.json().catch(() => ({}));
      if (d.answer) return d;
      if (r.status === 404) return { error: "upstream" };
    }
    return { error: "timeout" };
  }

  async function send(list: Msg[]) {
    setMsgs(list);
    setBusy(true);
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...context(), messages: historyFrom(list) }),
      });
      let data = await res.json().catch(() => ({}));
      if (res.status === 202 && data.pendingId) data = await waitForAnswer(data.pendingId);
      if (!data.answer) {
        setMsgs([...list, { id: nextId++, role: "error", kind: data.error ?? "upstream" }]);
      } else {
        setMsgs([...list, { id: nextId++, role: "assistant", parts: data.answer.parts }]);
      }
    } catch {
      setMsgs([...list, { id: nextId++, role: "error", kind: "network" }]);
    } finally {
      setBusy(false);
    }
  }

  function submit(text: string) {
    const q = text.trim();
    if (!q || busy || !enabled) return;
    setInput("");
    send([...msgs.filter((m) => m.role !== "error"), { id: nextId++, role: "user", text: q }]);
  }

  function sendCorrection() {
    const c = correction.trim();
    if (!c) return;
    setCorrecting(null);
    setCorrection("");
    send([...msgs.filter((m) => m.role !== "error"), { id: nextId++, role: "user", text: `${s.correctionPrefix} ${c}` }]);
  }

  function editLast() {
    const lastUser = [...msgs].reverse().find((m) => m.role === "user") as Extract<Msg, { role: "user" }> | undefined;
    if (!lastUser) return;
    setMsgs(msgs.slice(0, msgs.indexOf(lastUser)));
    setInput(lastUser.text);
    inputRef.current?.focus();
  }

  function retry() {
    send(msgs.filter((m) => m.role !== "error"));
  }

  const lastAssistantId = [...msgs].reverse().find((m) => m.role === "assistant")?.id;

  return (
    <>
      <button ref={fabRef} type="button" className="btn chat-fab" onClick={() => setOpen(true)} aria-expanded={open} aria-controls="chat-panel">
        <Icon name="chat" /> {s.open}
      </button>
      <section id="chat-panel" className={`chat-panel ${open ? "is-open" : ""}`} aria-labelledby={titleId} role="region">
        <div className="chat-head">
          <h2 id={titleId} style={{ fontSize: "1.05rem" }}>{s.title}</h2>
          <div className="row" style={{ gap: 6 }}>
            {msgs.length > 0 && (
              <button type="button" className="btn btn-quiet btn-sm" onClick={() => { setMsgs([]); setCorrecting(null); }}>
                {s.clear}
              </button>
            )}
            <button type="button" className="icon-btn chat-close" onClick={closePanel} aria-label={s.close} title={s.close}>
              <Icon name="x" />
            </button>
          </div>
        </div>

        <div className="chat-log" ref={logRef} aria-live="polite" aria-busy={busy}>
          {!enabled && (
            <div className="notice notice-warn small"><Icon name="info" /> <span>{s.notConfigured}</span></div>
          )}
          {msgs.length === 0 && (
            <div className="stack" style={{ gap: 10 }}>
              <p className="small muted">{s.intro}</p>
              {enabled && (
                <div className="examples">
                  {s.examples.map((ex) => (
                    <button key={ex} type="button" onClick={() => submit(ex)}>{ex}</button>
                  ))}
                </div>
              )}
            </div>
          )}
          {msgs.map((m) => {
            if (m.role === "user") {
              return (
                <div key={m.id} className="msg msg-user">
                  <span className="sr-only">{s.you}: </span>
                  <bdi>{m.text}</bdi>
                </div>
              );
            }
            if (m.role === "error") {
              return (
                <div key={m.id} className="msg msg-bot" role="alert">
                  <div className="part part-not_sure">
                    <span className="part-label">⚠</span>
                    <span>{m.kind === "limit" ? s.limit : m.kind === "not_configured" ? s.notConfigured : m.kind === "rate_limited" ? s.busy : s.error}</span>
                  </div>
                  <div className="msg-tools">
                    {m.kind !== "limit" && m.kind !== "not_configured" && <button type="button" onClick={retry}><Icon name="refresh" size={14} /> {s.retry}</button>}
                    <button type="button" onClick={editLast}><Icon name="edit" size={14} /> {s.edit}</button>
                  </div>
                </div>
              );
            }
            return (
              <div key={m.id} className="msg msg-bot">
                <span className="sr-only">{s.assistant}: </span>
                {m.parts.map((p, i) => (
                  <div key={i} className={`part part-${p.label}`}>
                    <span className="part-label">{label(p.label)}</span>
                    <span><bdi>{p.text}</bdi></span>
                  </div>
                ))}
                {m.id === lastAssistantId && !busy && (
                  <div className="msg-tools">
                    <button type="button" onClick={() => setCorrecting(m.id)} aria-expanded={correcting === m.id}>
                      <Icon name="alert" size={14} /> {s.wrong}
                    </button>
                    <button type="button" onClick={editLast}><Icon name="edit" size={14} /> {s.edit}</button>
                    <button type="button" onClick={retry}><Icon name="refresh" size={14} /> {s.retry}</button>
                  </div>
                )}
                {correcting === m.id && (
                  <div className="stack" style={{ gap: 6 }}>
                    <label htmlFor={`corr-${m.id}`} className="small" style={{ fontWeight: 600 }}>{s.wrongLabel}</label>
                    <textarea id={`corr-${m.id}`} className="input" value={correction} onChange={(e) => setCorrection(e.target.value)} maxLength={600} autoFocus />
                    <div className="row" style={{ gap: 6 }}>
                      <button type="button" className="btn btn-primary btn-sm" onClick={sendCorrection} disabled={!correction.trim()}>{s.wrongSend}</button>
                      <button type="button" className="btn btn-quiet btn-sm" onClick={() => setCorrecting(null)}>{s.cancel}</button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
          {busy && (
            <div className="msg msg-bot row" role="status"><span className="spinner" aria-hidden="true" /> {s.sending}</div>
          )}
        </div>

        <form className="chat-form" onSubmit={(e) => { e.preventDefault(); submit(input); }}>
          <label htmlFor="chat-input" className="sr-only">{s.label}</label>
          <div className="row">
            <textarea
              id="chat-input"
              ref={inputRef}
              className="input"
              rows={1}
              placeholder={s.placeholder}
              value={input}
              maxLength={1500}
              disabled={!enabled}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                  e.preventDefault();
                  submit(input);
                }
              }}
            />
            <button type="submit" className="btn btn-primary" disabled={!enabled || busy || !input.trim()} aria-label={s.send}>
              <Icon name="send" className="flip" />
            </button>
          </div>
          {enabled && <p className="small muted">{s.modelNote}</p>}
        </form>
      </section>
    </>
  );
}
