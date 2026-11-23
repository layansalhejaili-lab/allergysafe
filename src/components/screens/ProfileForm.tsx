"use client";
import { useState } from "react";
import { PRIMARY_ALLERGENS } from "@/lib/allergens/data";
import { allergenName } from "@/lib/i18n/format";
import { useI18n } from "../I18nProvider";
import { AllergyFieldset } from "../AllergyFieldset";
import { Icon } from "../Icon";

export type ProfileValues = { name: string; allergies: string[]; other: string };
type Errors = Partial<Record<"name" | "allergies" | "other" | "form", string>>;

/** Shared by A1 (create) and A3 (edit). Validates name and at least one allergy. */
export function ProfileForm({ initial, submitLabel, onSubmit, success }: {
  initial: ProfileValues;
  submitLabel: string;
  onSubmit: (v: ProfileValues) => void;
  success?: string | null;
}) {
  const { t, locale } = useI18n();
  const a = t.auth;
  const [errors, setErrors] = useState<Errors>({});
  const options = PRIMARY_ALLERGENS.map((id) => ({ id, label: allergenName(id, locale) }));

  function handle(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const name = String(fd.get("name") ?? "").trim().slice(0, 60);
    const allergies = fd.getAll("allergy").map(String).filter((x) => (PRIMARY_ALLERGENS as string[]).includes(x));
    const otherOn = fd.get("otherOn") === "on";
    const other = otherOn ? String(fd.get("other") ?? "").trim().slice(0, 200) : "";
    const next: Errors = {};
    if (!name) next.name = a.errors.nameRequired;
    if (otherOn && !other) next.other = a.errors.otherRequired;
    if (!allergies.length && !other) next.allergies = a.errors.noAllergy;
    if (Object.keys(next).length) {
      setErrors({ ...next, form: a.errors.fixBelow });
      const first = next.name ? "name" : next.other ? "other" : null;
      if (first) document.getElementById(first)?.focus();
      return;
    }
    setErrors({});
    onSubmit({ name, allergies, other });
  }

  return (
    <form className="stack" noValidate onSubmit={handle}>
      {errors.form && <div className="notice notice-danger" role="alert"><Icon name="alert" /> <span>{errors.form}</span></div>}
      {success && !errors.form && <div className="notice notice-ok" role="status"><Icon name="check" /> <span>{success}</span></div>}
      <div className="field">
        <label htmlFor="name">{a.name}</label>
        <span id="name-hint" className="hint">{a.nameHint}</span>
        <input id="name" name="name" className="input" autoComplete="nickname" required maxLength={60} defaultValue={initial.name}
          aria-invalid={errors.name ? true : undefined} aria-describedby={errors.name ? "name-hint name-err" : "name-hint"} />
        {errors.name && <span id="name-err" className="field-error">⚠ {errors.name}</span>}
      </div>
      <AllergyFieldset
        legend={a.allergies}
        hint={a.allergiesHint}
        options={options}
        selected={initial.allergies}
        otherLabel={a.other}
        otherFieldLabel={a.otherLabel}
        otherHint={a.otherHint}
        otherOn={!!initial.other}
        other={initial.other}
        error={errors.allergies}
        otherError={errors.other}
      />
      <button type="submit" className="btn btn-primary btn-block">{submitLabel}</button>
    </form>
  );
}
