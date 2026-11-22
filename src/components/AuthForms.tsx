"use client";
import Link from "next/link";
import { useActionState } from "react";
import { logIn, signUp, type FormState } from "@/lib/actions/auth";
import type { Dict } from "@/lib/i18n/dict";
import { AllergyFieldset, type AllergyOption } from "./AllergyFieldset";
import { PasswordField } from "./PasswordField";
import { SubmitButton } from "./SubmitButton";
import { Icon } from "./Icon";

type AuthText = Dict["auth"];

function FormMessage({ state, a, setupText }: { state: FormState; a: AuthText; setupText: string }) {
  if (state?.notice) {
    return (
      <div className="notice notice-ok" role="status">
        <Icon name="check" /> <span>{a.errors[state.notice as keyof AuthText["errors"]] ?? state.notice}</span>
      </div>
    );
  }
  const key = state?.errors?.form;
  if (!key) return null;
  const text = key === "setup" ? setupText : a.errors[key as keyof AuthText["errors"]] ?? a.errors.generic;
  return (
    <div className="notice notice-danger" role="alert" tabIndex={-1}>
      <Icon name="alert" /> <span>{text}</span>
    </div>
  );
}

const err = (a: AuthText, key?: string) => (key ? a.errors[key as keyof AuthText["errors"]] ?? a.errors.generic : undefined);

export function SignUpForm({ a, options, setupText }: { a: AuthText; options: AllergyOption[]; setupText: string }) {
  const [state, action] = useActionState(signUp, null);
  const v = state?.values ?? {};
  const e = state?.errors ?? {};
  return (
    <form action={action} className="stack" noValidate>
      <FormMessage state={state} a={a} setupText={setupText} />
      <div className="field">
        <label htmlFor="name">{a.name}</label>
        <span id="name-hint" className="hint">{a.nameHint}</span>
        <input id="name" name="name" className="input" autoComplete="nickname" required maxLength={60} defaultValue={v.name}
          aria-invalid={e.name ? true : undefined} aria-describedby={e.name ? "name-hint name-err" : "name-hint"} />
        {e.name && <span id="name-err" className="field-error">⚠ {err(a, e.name)}</span>}
      </div>
      <div className="field">
        <label htmlFor="email">{a.email}</label>
        <span id="email-hint" className="hint">{a.emailHint}</span>
        <input id="email" name="email" type="email" dir="ltr" className="input" autoComplete="email" required defaultValue={v.email}
          aria-invalid={e.email ? true : undefined} aria-describedby={e.email ? "email-hint email-err" : "email-hint"} />
        {e.email && <span id="email-err" className="field-error">⚠ {err(a, e.email)}</span>}
      </div>
      <PasswordField id="password" label={a.password} hint={a.passwordHint} error={err(a, e.password)} autoComplete="new-password" showText={a.show} hideText={a.hide} />
      <AllergyFieldset
        legend={a.allergies}
        hint={a.allergiesHint}
        options={options}
        selected={v.allergies ?? []}
        otherLabel={a.other}
        otherFieldLabel={a.otherLabel}
        otherHint={a.otherHint}
        otherOn={!!v.otherOn}
        other={v.other ?? ""}
        error={err(a, e.allergies)}
        otherError={err(a, e.other)}
      />
      <SubmitButton className="btn btn-primary btn-block">{a.submitCreate}</SubmitButton>
      <p className="small">
        {a.haveAccount} <Link href="/login">{a.submitLogin}</Link>
      </p>
    </form>
  );
}

export function LogInForm({ a, next, setupText }: { a: AuthText; next: string; setupText: string }) {
  const [state, action] = useActionState(logIn, null);
  const e = state?.errors ?? {};
  return (
    <form action={action} className="stack" noValidate>
      <FormMessage state={state} a={a} setupText={setupText} />
      <input type="hidden" name="next" value={next} />
      <div className="field">
        <label htmlFor="email">{a.email}</label>
        <input id="email" name="email" type="email" dir="ltr" className="input" autoComplete="email" required defaultValue={state?.values?.email}
          aria-invalid={e.email || e.form === "badLogin" ? true : undefined} aria-describedby={e.email ? "email-err" : undefined} />
        {e.email && <span id="email-err" className="field-error">⚠ {err(a, e.email)}</span>}
      </div>
      <PasswordField id="password" label={a.password} error={err(a, e.password)} autoComplete="current-password" showText={a.show} hideText={a.hide} />
      <SubmitButton className="btn btn-primary btn-block">{a.submitLogin}</SubmitButton>
      <p className="small">
        {a.noAccount} <Link href="/signup">{a.submitCreate}</Link>
      </p>
    </form>
  );
}
