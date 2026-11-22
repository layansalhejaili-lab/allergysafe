"use client";
import { useActionState } from "react";
import { updateAccount } from "@/lib/actions/auth";
import type { Dict } from "@/lib/i18n/dict";
import { AllergyFieldset, type AllergyOption } from "./AllergyFieldset";
import { Icon } from "./Icon";
import { SubmitButton } from "./SubmitButton";

type Props = {
  a: Dict["auth"];
  acc: Dict["account"];
  options: AllergyOption[];
  initial: { name: string; email: string; allergies: string[]; other: string; personalize: boolean };
};

/** A3 profile form. Updated allergies affect every later analysis (and re-opened ones). */
export function AccountForm({ a, acc, options, initial }: Props) {
  const [state, action] = useActionState(updateAccount, null);
  const e = state?.errors ?? {};
  const msg = (k?: string) => (k ? a.errors[k as keyof Dict["auth"]["errors"]] ?? a.errors.generic : undefined);
  return (
    <form action={action} className="stack">
      {state?.ok && (
        <div className="notice notice-ok" role="status">
          <Icon name="check" /> <span>{acc.saved}{state.emailPending ? ` ${acc.emailChange}` : ""}</span>
        </div>
      )}
      {e.form && (
        <div className="notice notice-danger" role="alert"><Icon name="alert" /> <span>{msg(e.form)}</span></div>
      )}
      <div className="field">
        <label htmlFor="name">{a.name}</label>
        <input id="name" name="name" className="input" defaultValue={initial.name} maxLength={60} required autoComplete="nickname"
          aria-invalid={e.name ? true : undefined} aria-describedby={e.name ? "name-err" : undefined} />
        {e.name && <span id="name-err" className="field-error">⚠ {msg(e.name)}</span>}
      </div>
      <div className="field">
        <label htmlFor="email">{a.email}</label>
        <span id="email-hint" className="hint">{acc.emailChange}</span>
        <input id="email" name="email" type="email" dir="ltr" className="input" defaultValue={initial.email} required autoComplete="email"
          aria-invalid={e.email ? true : undefined} aria-describedby={e.email ? "email-hint email-err" : "email-hint"} />
        {e.email && <span id="email-err" className="field-error">⚠ {msg(e.email)}</span>}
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
        error={msg(e.allergies)}
        otherError={msg(e.other)}
      />
      <div className="stack" style={{ gap: 4 }}>
        <label className="switch">
          <span style={{ fontWeight: 600 }}>{acc.personalize}</span>
          <input type="checkbox" role="switch" name="personalize" defaultChecked={initial.personalize} aria-describedby="pers-hint" />
        </label>
        <span id="pers-hint" className="hint">{acc.personalizeHint}</span>
      </div>
      <SubmitButton className="btn btn-primary">{acc.save}</SubmitButton>
    </form>
  );
}
