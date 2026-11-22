"use client";
import { useEffect, useState } from "react";
import { Icon } from "./Icon";

const YEAR = 60 * 60 * 24 * 365;
function setCookie(name: string, value: string) {
  document.cookie = `${name}=${value}; path=/; max-age=${YEAR}; samesite=lax`;
}

function currentDark(): boolean {
  const attr = document.documentElement.dataset.theme;
  if (attr === "dark") return true;
  if (attr === "light") return false;
  return window.matchMedia("(prefers-color-scheme: dark)").matches;
}

/** Dark mode switch. Stores a non-sensitive display cookie so the server renders the same theme. */
export function ThemeSwitch({ label, compact = false }: { label: string; compact?: boolean }) {
  const [dark, setDark] = useState(false);
  useEffect(() => setDark(currentDark()), []);
  const toggle = () => {
    const next = !dark;
    setDark(next);
    document.documentElement.dataset.theme = next ? "dark" : "light";
    setCookie("theme", next ? "dark" : "light");
  };
  if (compact) {
    return (
      <button type="button" className="icon-btn" onClick={toggle} aria-pressed={dark} aria-label={label} title={label}>
        <Icon name={dark ? "sun" : "moon"} />
      </button>
    );
  }
  return (
    <label className="switch">
      <span>{label}</span>
      <input type="checkbox" role="switch" checked={dark} onChange={toggle} />
    </label>
  );
}

/** A− / A+ controls. Scales the whole interface (rem-based) between 90% and 160%. */
export function TextSizeControls({ smaller, larger, label }: { smaller: string; larger: string; label: string }) {
  const [step, setStep] = useState(0);
  useEffect(() => setStep(Number(document.documentElement.dataset.fs ?? "0") || 0), []);
  const apply = (next: number) => {
    const v = Math.max(-1, Math.min(4, next));
    setStep(v);
    document.documentElement.dataset.fs = String(v);
    setCookie("fs", String(v));
  };
  const pct = [90, 100, 112, 125, 140, 160][step + 1];
  return (
    <div className="group" role="group" aria-label={label}>
      <button type="button" className="icon-btn" onClick={() => apply(step - 1)} disabled={step <= -1} aria-label={smaller} title={smaller}>
        <span aria-hidden="true" style={{ fontWeight: 700 }}>A−</span>
      </button>
      <span className="small muted ltr" aria-live="polite" style={{ minWidth: "3.5em", textAlign: "center" }}>
        {pct}%
      </span>
      <button type="button" className="icon-btn" onClick={() => apply(step + 1)} disabled={step >= 4} aria-label={larger} title={larger}>
        <span aria-hidden="true" style={{ fontWeight: 700, fontSize: "1.15em" }}>A+</span>
      </button>
    </div>
  );
}
