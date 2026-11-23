import "server-only";
import { createHash, timingSafeEqual } from "node:crypto";
import type { Answer, ChatTurn } from "./chat";

/**
 * DISCLOSED WIZARD OF OZ for the conversational layer (allowed by the M3 brief if declared in Part 2).
 * When no Claude API key is available, participant questions are queued here and a study team member
 * answers them from /wizard. The queue lives in server memory, so it works when the participant's
 * laptop and the wizard use the same running server (npm run dev / npm start on the study laptop).
 * It is NOT reliable on serverless hosting (each instance has its own memory).
 */
export interface WizardItem {
  id: string;
  createdAt: number;
  history: ChatTurn[];
  recipeTitle: string;
  sourceUrl: string;
  allergies: string[];
  unknownAllergies: string[];
  ingredients: { text: string; flags: string }[];
  steps: string[];
  answer?: Answer;
  answeredAt?: number;
}

const g = globalThis as unknown as { __wizardQueue?: Map<string, WizardItem> };
const queue = (g.__wizardQueue ??= new Map());
const TTL = 60 * 60 * 1000;

function prune() {
  const now = Date.now();
  for (const [k, v] of queue) if (now - v.createdAt > TTL) queue.delete(k);
}

export function enqueue(item: Omit<WizardItem, "id" | "createdAt">): string {
  prune();
  const id = crypto.randomUUID();
  queue.set(id, { ...item, id, createdAt: Date.now() });
  return id;
}

export function pending(): WizardItem[] {
  prune();
  return [...queue.values()].filter((x) => !x.answer).sort((a, b) => a.createdAt - b.createdAt);
}

export function answerItem(id: string, answer: Answer): boolean {
  const item = queue.get(id);
  if (!item || item.answer) return false;
  item.answer = answer;
  item.answeredAt = Date.now();
  return true;
}

export function getItem(id: string): WizardItem | undefined {
  return queue.get(id);
}

// ---------- console access (PIN) ----------

const digest = (s: string) => createHash("sha256").update(`allergysafe-wizard:${s}`).digest("hex");

export function wizardToken(): string | null {
  const pin = process.env.WIZARD_PIN?.trim();
  return pin ? digest(pin) : null;
}

export function pinMatches(pin: string): boolean {
  const expected = process.env.WIZARD_PIN?.trim();
  if (!expected) return false;
  const a = Buffer.from(digest(pin));
  const b = Buffer.from(digest(expected));
  return a.length === b.length && timingSafeEqual(a, b);
}

export function cookieOk(cookieValue: string | undefined): boolean {
  const t = wizardToken();
  if (!t || !cookieValue) return false;
  const a = Buffer.from(cookieValue);
  const b = Buffer.from(t);
  return a.length === b.length && timingSafeEqual(a, b);
}
