import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { z } from "zod";
import { AnswerSchema } from "@/lib/chat";
import { answerItem, cookieOk } from "@/lib/wizard";

const Body = z.object({ id: z.string().uuid(), answer: AnswerSchema });

/** The wizard's reply, using the same labelled format as the AI (recipe fact / suggestion / not sure). */
export async function POST(req: Request) {
  if (!cookieOk((await cookies()).get("wizard")?.value)) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  let body: z.infer<typeof Body>;
  try {
    body = Body.parse(await req.json());
  } catch {
    return NextResponse.json({ error: "bad_request" }, { status: 400 });
  }
  const parts = body.answer.parts.map((p) => ({ ...p, text: p.text.trim().slice(0, 1500) })).filter((p) => p.text);
  if (!parts.length) return NextResponse.json({ error: "empty" }, { status: 400 });
  return answerItem(body.id, { parts, ingredient_numbers: [] })
    ? NextResponse.json({ ok: true })
    : NextResponse.json({ error: "gone" }, { status: 404 });
}
