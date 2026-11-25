"use client";
/**
 * PROTOTYPE LOCAL PROFILES (not authentication).
 *
 * Everything an AllergySafe user saves — profiles, recipe history and replacement
 * preferences — lives in this browser's localStorage on this device only. There are no
 * passwords or emails, nothing is sent to a server, and anyone using the same browser can
 * open these profiles. This was a deliberate M3 team decision (22 Nov 2026) for a hi-fi
 * usability prototype; see README "Local profiles".
 */
import { useSyncExternalStore } from "react";
import type { Overrides, PreferenceInput } from "./allergens/analyze";
import type { Recipe } from "./recipe/types";

export interface Profile {
  id: string;
  name: string;
  allergies: string[];
  other: string;
  personalize: boolean;
  rejectedSwaps: string[];
  createdAt: string;
  updatedAt: string;
}

export type RecipeText = { title: string; ingredients: string[]; instructions: string[]; engine?: string };

export interface StoredAnalysis {
  id: string;
  recipe: Recipe;
  /** Machine translations of the recipe text, cached per interface language (display only). */
  translations?: Partial<Record<"en" | "ar", RecipeText>>;
  allergiesSnapshot: string[];
  otherSnapshot: string;
  summary: { likely: number; check: number };
  overrides: Overrides;
  createdAt: string;
}

export interface StoredPreference extends PreferenceInput {
  id: string;
  ingredientLabel: string;
  createdAt: string;
}

interface ProfileData {
  analyses: StoredAnalysis[];
  preferences: StoredPreference[];
}

export interface DB {
  version: 1;
  activeId: string | null;
  profiles: Profile[];
  data: Record<string, ProfileData>;
}

const KEY = "allergysafe.v1";
const MAX_HISTORY = 40;
const EMPTY: DB = { version: 1, activeId: null, profiles: [], data: {} };

let memoryFallback: string | null = null;
let storageWorks: boolean | null = null;
let cachedRaw: string | null | undefined;
let cachedDb: DB = EMPTY;
const listeners = new Set<() => void>();

function readRaw(): string | null {
  try {
    const v = window.localStorage.getItem(KEY);
    storageWorks = true;
    return v;
  } catch {
    storageWorks = false;
    return memoryFallback;
  }
}

function writeRaw(raw: string) {
  try {
    window.localStorage.setItem(KEY, raw);
    storageWorks = true;
  } catch {
    storageWorks = false;
    memoryFallback = raw;
  }
}

function parse(raw: string | null): DB {
  if (!raw) return EMPTY;
  try {
    const db = JSON.parse(raw) as DB;
    if (db?.version !== 1 || !Array.isArray(db.profiles)) return EMPTY;
    return { ...EMPTY, ...db, data: db.data ?? {} };
  } catch {
    return EMPTY;
  }
}

function getSnapshot(): DB {
  const raw = readRaw();
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cachedDb = parse(raw);
  }
  return cachedDb;
}

function subscribe(fn: () => void) {
  listeners.add(fn);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) fn();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(fn);
    window.removeEventListener("storage", onStorage);
  };
}

function update(change: (db: DB) => DB) {
  const next = change(structuredClone(getSnapshot()));
  writeRaw(JSON.stringify(next));
  listeners.forEach((l) => l());
}

const newId = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
const now = () => new Date().toISOString();

function withActive(db: DB, fn: (p: Profile, d: ProfileData) => void): DB {
  const p = db.profiles.find((x) => x.id === db.activeId);
  if (!p) return db;
  db.data[p.id] ??= { analyses: [], preferences: [] };
  fn(p, db.data[p.id]);
  p.updatedAt = now();
  return db;
}

// ---------- hook ----------

/** null on the server and during the first render, so hydration matches. */
export function useDB(): DB | null {
  return useSyncExternalStore(subscribe, getSnapshot, () => null);
}

export function useActive() {
  const db = useDB();
  if (!db) return { ready: false as const, db: null, profile: null, data: null };
  const profile = db.profiles.find((p) => p.id === db.activeId) ?? null;
  const data = profile ? db.data[profile.id] ?? { analyses: [], preferences: [] } : null;
  return { ready: true as const, db, profile, data };
}

export function storageAvailable(): boolean {
  if (storageWorks === null) readRaw();
  return storageWorks !== false;
}

// ---------- profiles ----------

export function createProfile(input: { name: string; allergies: string[]; other: string }): string {
  const id = newId();
  update((db) => {
    db.profiles.push({ id, ...input, personalize: true, rejectedSwaps: [], createdAt: now(), updatedAt: now() });
    db.data[id] = { analyses: [], preferences: [] };
    db.activeId = id;
    return db;
  });
  return id;
}

export function setActiveProfile(id: string | null) {
  update((db) => ({ ...db, activeId: id && db.profiles.some((p) => p.id === id) ? id : null }));
}

export function updateProfile(changes: Partial<Pick<Profile, "name" | "allergies" | "other" | "personalize">>) {
  update((db) => withActive(db, (p) => Object.assign(p, changes)));
}

export function deleteActiveProfile() {
  update((db) => {
    const id = db.activeId;
    if (!id) return db;
    db.profiles = db.profiles.filter((p) => p.id !== id);
    delete db.data[id];
    db.activeId = null;
    return db;
  });
}

// ---------- history ----------

export function addAnalysis(a: Omit<StoredAnalysis, "id" | "createdAt" | "overrides">): string {
  const id = newId();
  update((db) =>
    withActive(db, (_p, d) => {
      d.analyses.unshift({ ...a, id, overrides: {}, createdAt: now() });
      d.analyses = d.analyses.slice(0, MAX_HISTORY);
    }),
  );
  return id;
}

export function updateOverrides(analysisId: string, change: (o: Overrides) => Overrides) {
  update((db) =>
    withActive(db, (_p, d) => {
      const a = d.analyses.find((x) => x.id === analysisId);
      if (a) a.overrides = change(a.overrides ?? {});
    }),
  );
}

export function setTranslation(analysisId: string, locale: "en" | "ar", text: RecipeText) {
  update((db) =>
    withActive(db, (_p, d) => {
      const a = d.analyses.find((x) => x.id === analysisId);
      if (a) a.translations = { ...(a.translations ?? {}), [locale]: text };
    }),
  );
}

export function deleteAnalysis(analysisId: string) {
  update((db) => withActive(db, (_p, d) => void (d.analyses = d.analyses.filter((x) => x.id !== analysisId))));
}

// ---------- preferences ----------

export function savePreference(p: { triggerKey: string; swapId: string | null; customText: string | null; ingredientLabel: string }) {
  update((db) =>
    withActive(db, (_prof, d) => {
      d.preferences = d.preferences.filter((x) => x.triggerKey !== p.triggerKey);
      d.preferences.unshift({ id: newId(), ...p, enabled: true, createdAt: now() });
    }),
  );
}

export function removePreference(idOrTrigger: { id?: string; triggerKey?: string }) {
  update((db) =>
    withActive(db, (_p, d) => {
      d.preferences = d.preferences.filter((x) => (idOrTrigger.id ? x.id !== idOrTrigger.id : x.triggerKey !== idOrTrigger.triggerKey));
    }),
  );
}

export function setPreferenceEnabled(id: string, enabled: boolean) {
  update((db) => withActive(db, (_p, d) => d.preferences.forEach((x) => x.id === id && (x.enabled = enabled))));
}

export function rejectSwap(swapId: string) {
  update((db) =>
    withActive(db, (p, d) => {
      if (!p.rejectedSwaps.includes(swapId)) p.rejectedSwaps.push(swapId);
      d.preferences = d.preferences.filter((x) => x.swapId !== swapId);
    }),
  );
}

export function restoreSwap(swapId: string) {
  update((db) => withActive(db, (p) => void (p.rejectedSwaps = p.rejectedSwaps.filter((s) => s !== swapId))));
}
