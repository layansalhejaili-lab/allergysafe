import type { ChatStrings } from "@/components/ChatPanel";
import type { Dict } from "./dict";

export function chatStringsFor(t: Dict, model: string, mode: "ai" | "wizard" | "off" = "ai"): ChatStrings {
  const c = t.chat;
  return {
    title: c.title, intro: c.intro, examples: c.examples, placeholder: c.placeholder, label: c.label, send: c.send,
    sending: c.sending, close: c.close, clear: c.clear, you: c.you, assistant: c.assistant, fromRecipe: c.fromRecipe,
    suggestion: c.suggestion, notSure: c.notSure, wrong: c.wrong, wrongLabel: c.wrongLabel, wrongSend: c.wrongSend,
    cancel: c.cancel, edit: c.edit, retry: c.retry, error: c.error, notConfigured: c.notConfigured, limit: c.limit, busy: c.busy,
    modelNote: mode === "wizard" ? c.prototypeNote : model.startsWith("gemini") ? c.modelGemini(friendlyModel(model)) : c.model(friendlyModel(model)), correctionPrefix: c.correctionPrefix, open: t.analysis.chatOpen,
  };
}

/** "claude-haiku-5-5" → "Claude Haiku 5.5", "gemini-3.5-flash-lite" → "Gemini 3.5 Flash-Lite" for display. */
export function friendlyModel(id: string): string {
  if (id.includes("+")) return id.split("+").map(friendlyModel).join(" / ");
  const g = /^gemini-(\d+(?:\.\d+)?)-([a-z0-9-]+)$/.exec(id);
  if (g) return `Gemini ${g[1]} ${g[2].split("-").map((w) => w[0].toUpperCase() + w.slice(1)).join("-")}`;
  const m = /^claude-([a-z]+)-(\d+)(?:-(\d+))?$/.exec(id);
  if (!m) return id;
  return `Claude ${m[1][0].toUpperCase()}${m[1].slice(1)} ${m[2]}${m[3] ? `.${m[3]}` : ""}`;
}
