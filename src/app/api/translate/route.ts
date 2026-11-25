import { NextResponse } from "next/server";
import { z } from "zod";
import { ChatError } from "@/lib/chat";
import { rateLimited, sameOrigin } from "@/lib/guard";
import { translateRecipe } from "@/lib/translate";

export const runtime = "nodejs";
export const maxDuration = 60;

const Body = z.object({
  target: z.enum(["en", "ar"]),
  recipe: z.object({
    title: z.string().max(300),
    ingredients: z.array(z.string().max(400)).min(1).max(120),
    instructions: z.array(z.string().max(3000)).max(120),
  }),
});

export async function POST(req: Request) {
  if (!sameOrigin(req)) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  if (rateLimited("translate", req, 30, 60 * 60 * 1000)) return NextResponse.json({ error: "limit" }, { status: 429 });
  let body: z.infer<typeof Body>;
  try {
    body = Body.parse(await req.json());
  } catch {
    return NextResponse.json({ error: "bad_request" }, { status: 400 });
  }
  try {
    return NextResponse.json({ translation: await translateRecipe(body.recipe, body.target) });
  } catch (e) {
    const kind = e instanceof ChatError ? e.kind : "upstream";
    const detail = e instanceof ChatError ? e.detail : undefined;
    return NextResponse.json({ error: kind, ...(detail ? { detail } : {}) }, { status: kind === "not_configured" ? 503 : kind === "rate_limited" ? 429 : 502 });
  }
}
