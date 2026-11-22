"use client";
import { useState } from "react";

export function PasswordField(props: {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  autoComplete: string;
  showText: string;
  hideText: string;
}) {
  const [show, setShow] = useState(false);
  const describedBy = [props.hint ? `${props.id}-hint` : "", props.error ? `${props.id}-err` : ""].filter(Boolean).join(" ") || undefined;
  return (
    <div className="field">
      <label htmlFor={props.id}>{props.label}</label>
      {props.hint && <span id={`${props.id}-hint`} className="hint">{props.hint}</span>}
      <div className="pw-wrap">
        <input
          id={props.id}
          name="password"
          type={show ? "text" : "password"}
          className="input ltr"
          dir="ltr"
          autoComplete={props.autoComplete}
          required
          minLength={8}
          aria-invalid={props.error ? true : undefined}
          aria-describedby={describedBy}
        />
        <button type="button" className="pw-toggle" onClick={() => setShow((s) => !s)} aria-pressed={show} aria-controls={props.id}>
          {show ? props.hideText : props.showText}
        </button>
      </div>
      {props.error && <span id={`${props.id}-err`} className="field-error">⚠ {props.error}</span>}
    </div>
  );
}
