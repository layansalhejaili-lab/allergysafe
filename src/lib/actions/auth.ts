"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { isAllergenId, PRIMARY_ALLERGENS } from "../allergens/data";
import { supabaseConfigured } from "../supabase/config";
import { createClient } from "../supabase/server";

export type FormState = {
  errors?: Partial<Record<"name" | "email" | "password" | "allergies" | "other" | "form", string>>;
  notice?: string;
  values?: { name?: string; email?: string; allergies?: string[]; otherOn?: boolean; other?: string };
} | null;

/** Error keys map to translated messages in the client (auth.errors.*). */
const emailSchema = z.string().trim().toLowerCase().email().max(200);

function safeNext(next: FormDataEntryValue | null): string {
  const n = typeof next === "string" ? next : "";
  return n.startsWith("/") && !n.startsWith("//") && !n.startsWith("/\\") ? n : "/analyze";
}

function readAllergyFields(formData: FormData) {
  const allergies = formData.getAll("allergy").map(String).filter((a) => isAllergenId(a) && (PRIMARY_ALLERGENS as string[]).includes(a));
  const otherOn = formData.get("otherOn") === "on";
  const other = otherOn ? String(formData.get("other") ?? "").trim().slice(0, 200) : "";
  return { allergies, otherOn, other };
}

export async function signUp(_prev: FormState, formData: FormData): Promise<FormState> {
  if (!supabaseConfigured) return { errors: { form: "setup" } };
  const name = String(formData.get("name") ?? "").trim().slice(0, 60);
  const emailRaw = String(formData.get("email") ?? "");
  const password = String(formData.get("password") ?? "");
  const { allergies, otherOn, other } = readAllergyFields(formData);
  const values = { name, email: emailRaw.trim(), allergies, otherOn, other };

  const errors: NonNullable<FormState>["errors"] = {};
  if (!name) errors.name = "nameRequired";
  const email = emailSchema.safeParse(emailRaw);
  if (!email.success) errors.email = "emailInvalid";
  if (password.length < 8) errors.password = "passwordShort";
  if (otherOn && !other) errors.other = "otherRequired";
  if (!allergies.length && !other) errors.allergies = "noAllergy";
  if (Object.keys(errors).length) return { errors: { ...errors, form: "fixBelow" }, values };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email: email.data!,
    password,
    options: { data: { display_name: name, allergies, other_allergies: other } },
  });
  if (error) {
    const code = error.code ?? "";
    if (code === "user_already_exists" || code === "email_exists") return { errors: { email: "exists", form: "exists" }, values };
    if (code === "weak_password") return { errors: { password: "passwordShort", form: "fixBelow" }, values };
    if (error.status === 429 || code.includes("rate_limit")) return { errors: { form: "rateLimit" }, values };
    if (code === "email_address_invalid") return { errors: { email: "emailInvalid", form: "fixBelow" }, values };
    console.error("signUp failed", error.status, code);
    return { errors: { form: "generic" }, values };
  }
  if (!data.session) return { notice: "confirmEmail", values };
  revalidatePath("/", "layout");
  redirect("/analyze?welcome=1");
}

export async function logIn(_prev: FormState, formData: FormData): Promise<FormState> {
  if (!supabaseConfigured) return { errors: { form: "setup" } };
  const emailRaw = String(formData.get("email") ?? "");
  const password = String(formData.get("password") ?? "");
  const values = { email: emailRaw.trim() };
  const email = emailSchema.safeParse(emailRaw);
  if (!email.success) return { errors: { email: "emailInvalid", form: "fixBelow" }, values };
  if (!password) return { errors: { password: "passwordShort", form: "fixBelow" }, values };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email: email.data, password });
  if (error) {
    const code = error.code ?? "";
    if (code === "email_not_confirmed") return { notice: "confirmEmail", values };
    if (error.status === 429 || code.includes("rate_limit")) return { errors: { form: "rateLimit" }, values };
    if (error.status === 400 || code === "invalid_credentials") return { errors: { form: "badLogin" }, values };
    console.error("logIn failed", error.status, code);
    return { errors: { form: "generic" }, values };
  }
  revalidatePath("/", "layout");
  redirect(safeNext(formData.get("next")));
}

export async function logOut() {
  if (supabaseConfigured) {
    const supabase = await createClient();
    await supabase.auth.signOut();
  }
  revalidatePath("/", "layout");
  redirect("/?loggedout=1");
}

export type AccountState = { ok?: boolean; errors?: Partial<Record<"name" | "email" | "allergies" | "other" | "form", string>>; emailPending?: boolean } | null;

export async function updateAccount(_prev: AccountState, formData: FormData): Promise<AccountState> {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) redirect("/login?next=/account");
  const name = String(formData.get("name") ?? "").trim().slice(0, 60);
  const emailRaw = String(formData.get("email") ?? "");
  const { allergies, otherOn, other } = readAllergyFields(formData);
  const personalize = formData.get("personalize") === "on";

  const errors: NonNullable<AccountState>["errors"] = {};
  if (!name) errors.name = "nameRequired";
  const email = emailSchema.safeParse(emailRaw);
  if (!email.success) errors.email = "emailInvalid";
  if (otherOn && !other) errors.other = "otherRequired";
  if (!allergies.length && !other) errors.allergies = "noAllergy";
  if (Object.keys(errors).length) return { errors: { ...errors, form: "fixBelow" } };

  const { error } = await supabase
    .from("profiles")
    .update({ display_name: name, allergies, other_allergies: other, personalize })
    .eq("id", auth.user.id);
  if (error) {
    console.error("profile update failed", error.code);
    return { errors: { form: "generic" } };
  }
  let emailPending = false;
  if (email.data !== (auth.user.email ?? "").toLowerCase()) {
    const { error: e2 } = await supabase.auth.updateUser({ email: email.data });
    if (e2) return { errors: { email: e2.code === "email_exists" ? "exists" : "emailInvalid", form: "fixBelow" } };
    emailPending = true;
  }
  revalidatePath("/", "layout");
  return { ok: true, emailPending };
}
