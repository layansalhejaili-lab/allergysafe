"use server";
import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";

/** Switches EN ⇄ AR. Works without JavaScript because it is a form action. */
export async function setLocale(formData: FormData) {
  const lang = formData.get("lang") === "ar" ? "ar" : "en";
  (await cookies()).set("lang", lang, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
  revalidatePath("/", "layout");
}
