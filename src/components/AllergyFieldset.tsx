"use client";
import { useState } from "react";

export type AllergyOption = { id: string; label: string };

export function AllergyFieldset(props: {
  legend: string;
  hint: string;
  options: AllergyOption[];
  selected: string[];
  otherLabel: string;
  otherFieldLabel: string;
  otherHint: string;
  otherOn: boolean;
  other: string;
  error?: string;
  otherError?: string;
}) {
  const [otherOn, setOtherOn] = useState(props.otherOn);
  return (
    <fieldset aria-describedby={props.error ? "allergy-err" : "allergy-hint"}>
      <legend className="legend">{props.legend}</legend>
      <span id="allergy-hint" className="hint">{props.hint}</span>
      <div className="checks">
        {props.options.map((o) => (
          <label key={o.id} className="check">
            <input type="checkbox" name="allergy" value={o.id} defaultChecked={props.selected.includes(o.id)} />
            <span>{o.label}</span>
          </label>
        ))}
        <label className="check">
          <input type="checkbox" name="otherOn" checked={otherOn} onChange={(e) => setOtherOn(e.target.checked)} aria-controls="other-field" aria-expanded={otherOn} />
          <span>{props.otherLabel}</span>
        </label>
      </div>
      {otherOn && (
        <div className="field" id="other-field">
          <label htmlFor="other">{props.otherFieldLabel}</label>
          <span id="other-hint" className="hint">{props.otherHint}</span>
          <input
            id="other"
            name="other"
            className="input"
            defaultValue={props.other}
            maxLength={200}
            aria-invalid={props.otherError ? true : undefined}
            aria-describedby={props.otherError ? "other-hint other-err" : "other-hint"}
          />
          {props.otherError && <span id="other-err" className="field-error">⚠ {props.otherError}</span>}
        </div>
      )}
      {props.error && <span id="allergy-err" className="field-error" role="alert">⚠ {props.error}</span>}
    </fieldset>
  );
}
