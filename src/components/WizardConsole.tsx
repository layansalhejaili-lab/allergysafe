"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { Icon } from "./Icon";

type Label = "from_recipe" | "suggestion" | "not_sure";
type Item = {
  id: string;
  createdAt: number;
  history: { role: "user" | "assistant"; text: string }[];
  recipeTitle: string;
  sourceUrl: string;
  allergies: string[];
  unknownAllergies: string[];
  ingredients: { text: string; flags: string }[];
  steps: string[];
};

const LABELS: { value: Label; text: string }[] = [
  { value: "from_recipe", text: "From the recipe (fact)" },
  { value: "suggestion", text: "Suggestion · unverified" },
  { value: "not_sure", text: "Not sure" },
];

const TEMPLATES: { label: Label; text: string }[] = [
  { label: "not_sure", text: "I can't tell from this recipe, because it doesn't name the brand. Check the full product label and any “may contain” warning." },
  { label: "suggestion", text: "A common swap is … This is unverified: check the label, cross-contact warnings and manufacturer information." },
  { label: "from_recipe", text: "The recipe lists … in ingredient … and uses it in step …" },
];

/**
 * Wizard of Oz console. A study team member reads the participant's question together with the
 * same recipe data and rule findings the AI would get, and replies in the same labelled format.
 * Answer only from the recipe shown here, never claim a product is safe, and say "Not sure" when unsure.
 */
export function WizardConsole({ authed, configured, mode }: { authed: boolean; configured: boolean; mode: string }) {
  const [ok, setOk] = useState(authed);
  const [pin, setPin] = useState("");
  const [loginError, setLoginError] = useState("");
  const [items, setItems] = useState<Item[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [parts, setParts] = useState<{ label: Label; text: string }[]>([{ label: "from_recipe", text: "" }]);
  const [status, setStatus] = useState("");
  const seen = useRef(new Set<string>());

  const poll = useCallback(async () => {
    const r = await fetch("/api/wizard/queue", { cache: "no-store" }).catch(() => null);
    if (!r) return;
    if (r.status === 401) return setOk(false);
    const d = (await r.json()) as { items: Item[] };
    setItems(d.items);
    const fresh = d.items.find((i) => !seen.current.has(i.id));
    if (fresh) {
      d.items.forEach((i) => seen.current.add(i.id));
      setStatus(`New question at ${new Date(fresh.createdAt).toLocaleTimeString()}`);
      setSelected((s) => s ?? fresh.id);
    }
  }, []);

  useEffect(() => {
    if (!ok) return;
    poll();
    const t = setInterval(poll, 2000);
    return () => clearInterval(t);
  }, [ok, poll]);

  async function login(e: React.FormEvent) {
    e.preventDefault();
    const r = await fetch("/api/wizard/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ pin }) });
    if (r.ok) {
      setOk(true);
      setLoginError("");
    } else setLoginError(r.status === 429 ? "Too many attempts. Wait a few minutes." : "Wrong PIN.");
  }

  async function send() {
    if (!selected) return;
    const clean = parts.filter((p) => p.text.trim());
    if (!clean.length) return setStatus("Write at least one part before sending.");
    const r = await fetch("/api/wizard/answer", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: selected, answer: { parts: clean, ingredient_numbers: [] } }),
    });
    setStatus(r.ok ? "Sent." : "Couldn't send (the question may have expired).");
    if (r.ok) {
      setParts([{ label: "from_recipe", text: "" }]);
      setSelected(null);
      poll();
    }
  }

  const item = items.find((i) => i.id === selected);

  return (
    <main id="main" className="public-main" style={{ paddingTop: 24 }}>
      <div className="container wide">
        <header className="page-head">
          <h1>Wizard of Oz console</h1>
          <p className="sub">
            For the study team only. Answer the participant's recipe question using only the recipe below. Never say a product is safe;
            label your own ideas as suggestions and use “Not sure” when the recipe doesn't say. Declare this method in M3 Part 2.
          </p>
          {mode !== "wizard" && (
            <div className="notice notice-warn small"><Icon name="info" /> <span>The chat is currently in “{mode}” mode, so participant questions will not arrive here. Set WIZARD_PIN (and CHAT_MODE=wizard if a Claude or Gemini key is also set) and restart.</span></div>
          )}
        </header>

        {!configured ? (
          <div className="notice notice-warn"><Icon name="info" /> <span>WIZARD_PIN is not set on the server. Add it to .env.local and restart.</span></div>
        ) : !ok ? (
          <form className="card" onSubmit={login} style={{ maxWidth: 420 }}>
            <div className="field">
              <label htmlFor="pin">Team PIN</label>
              <input id="pin" type="password" className="input" value={pin} onChange={(e) => setPin(e.target.value)} autoComplete="off" required />
            </div>
            {loginError && <p className="field-error" role="alert">⚠ {loginError}</p>}
            <button className="btn btn-primary" type="submit">Open console</button>
          </form>
        ) : (
          <div className="analysis-grid">
            <section className="stack" aria-label="Question">
              <p className="small muted" aria-live="polite">{status || "Waiting for questions… (checks every 2 seconds)"}</p>
              {!item ? (
                <div className="card empty"><Icon name="chat" size={36} /><p>No question selected.</p></div>
              ) : (
                <>
                  <div className="card">
                    <h2 style={{ fontSize: "1.1rem" }}><bdi>{item.recipeTitle}</bdi></h2>
                    <a href={item.sourceUrl} target="_blank" rel="noopener noreferrer" className="small" dir="ltr">{item.sourceUrl}</a>
                    <p className="small"><strong>Allergies:</strong> {item.allergies.join(", ") || "none"}{item.unknownAllergies.length ? ` · can't check: ${item.unknownAllergies.join(", ")}` : ""}</p>
                    <div className="stack" style={{ gap: 6 }}>
                      {item.history.map((m, i) => (
                        <div key={i} className={`msg ${m.role === "user" ? "msg-user" : "msg-bot"}`} style={{ maxWidth: "100%" }}><bdi>{m.text}</bdi></div>
                      ))}
                    </div>
                  </div>
                  <div className="card">
                    <h2 style={{ fontSize: "1rem" }}>Reply</h2>
                    {parts.map((p, i) => (
                      <div key={i} className="stack" style={{ gap: 6 }}>
                        <div className="row">
                          <label htmlFor={`lab-${i}`} className="small" style={{ fontWeight: 600 }}>Part {i + 1} label</label>
                          <select id={`lab-${i}`} className="select input" style={{ maxWidth: 260 }} value={p.label}
                            onChange={(e) => setParts(parts.map((x, j) => (j === i ? { ...x, label: e.target.value as Label } : x)))}>
                            {LABELS.map((l) => <option key={l.value} value={l.value}>{l.text}</option>)}
                          </select>
                          {parts.length > 1 && <button type="button" className="btn btn-quiet btn-sm" onClick={() => setParts(parts.filter((_, j) => j !== i))}>Remove part</button>}
                        </div>
                        <label htmlFor={`txt-${i}`} className="sr-only">Part {i + 1} text</label>
                        <textarea id={`txt-${i}`} className="input" rows={3} dir="auto" value={p.text} maxLength={1500}
                          onChange={(e) => setParts(parts.map((x, j) => (j === i ? { ...x, text: e.target.value } : x)))} />
                      </div>
                    ))}
                    <div className="row">
                      {parts.length < 4 && <button type="button" className="btn btn-quiet btn-sm" onClick={() => setParts([...parts, { label: "suggestion", text: "" }])}>Add part</button>}
                      {TEMPLATES.map((tp) => (
                        <button key={tp.label} type="button" className="btn btn-quiet btn-sm" onClick={() => setParts([...parts.filter((x) => x.text.trim()), tp].slice(0, 4))}>
                          + {LABELS.find((l) => l.value === tp.label)!.text}
                        </button>
                      ))}
                    </div>
                    <button type="button" className="btn btn-primary" onClick={send}><Icon name="send" /> Send to participant</button>
                  </div>
                </>
              )}
            </section>
            <aside className="stack">
              <div className="card">
                <h2 style={{ fontSize: "1rem" }}>Waiting ({items.length})</h2>
                {items.length === 0 && <p className="small muted">No questions waiting.</p>}
                {items.map((i) => (
                  <button key={i.id} type="button" className={`btn btn-sm ${i.id === selected ? "btn-secondary" : "btn-quiet"}`} style={{ justifyContent: "flex-start" }} onClick={() => setSelected(i.id)}>
                    <bdi>{i.history[i.history.length - 1]?.text.slice(0, 60)}</bdi>
                  </button>
                ))}
              </div>
              {item && (
                <div className="card">
                  <h2 style={{ fontSize: "1rem" }}>Recipe data (numbered)</h2>
                  <ol className="small" style={{ margin: 0, paddingInlineStart: "1.4em" }}>
                    {item.ingredients.map((g, k) => (
                      <li key={k}><bdi>{g.text}</bdi>{g.flags && <strong style={{ color: "var(--red)" }}> [{g.flags}]</strong>}</li>
                    ))}
                  </ol>
                  <h3 style={{ fontSize: "0.95rem" }}>Steps</h3>
                  <ol className="small" style={{ margin: 0, paddingInlineStart: "1.4em" }}>
                    {item.steps.map((st, k) => <li key={k}><bdi>{st}</bdi></li>)}
                  </ol>
                </div>
              )}
            </aside>
          </div>
        )}
      </div>
    </main>
  );
}
