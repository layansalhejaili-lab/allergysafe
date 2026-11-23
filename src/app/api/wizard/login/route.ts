import { NextResponse } from "next/server";
import { rateLimited } from "@/lib/guard";
import { pinMatches, wizardToken } from "@/lib/wizard";

/** Wizard console sign-in with the WIZARD_PIN from the server environment. */
export async function POST(req: Request) {
  if (rateLimited("wizard-login", req, 10, 10 * 60 * 1000)) return NextResponse.json({ ok: false, error: "limit" }, { status: 429 });
  const { pin } = (await req.json().catch(() => ({}))) as { pin?: string };
  if (!wizardToken()) return NextResponse.json({ ok: false, error: "not_configured" }, { status: 503 });
  if (!pin || !pinMatches(String(pin))) return NextResponse.json({ ok: false, error: "wrong_pin" }, { status: 401 });
  const res = NextResponse.json({ ok: true });
  res.cookies.set("wizard", wizardToken()!, { httpOnly: true, sameSite: "strict", path: "/", maxAge: 60 * 60 * 8 });
  return res;
}
