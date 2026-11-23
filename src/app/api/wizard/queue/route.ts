import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { cookieOk, pending } from "@/lib/wizard";

export const dynamic = "force-dynamic";

/** Questions waiting for the wizard (oldest first). */
export async function GET() {
  if (!cookieOk((await cookies()).get("wizard")?.value)) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  return NextResponse.json({ items: pending() });
}
