import { NextResponse } from "next/server";
import { z } from "zod";
import { rateLimited, sameOrigin } from "@/lib/guard";
import { extractRecipe } from "@/lib/recipe/extract";

export const runtime = "nodejs";
/** Extraction can take up to ~15 s (12 s fetch timeout + parsing). */
export const maxDuration = 30;

const Body = z.object({ url: z.string().max(2048) });

/** Fetches and parses the real recipe from a submitted URL. Returns the recipe or a typed error code; never a sample. */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return NextResponse.json({ ok: false, code: "network", detail: "origin" }, { status: 403 });
  if (rateLimited("extract", req, 30, 60_000)) return NextResponse.json({ ok: false, code: "network", detail: "rate_limited" }, { status: 429 });
  let url: string;
  try {
    url = Body.parse(await req.json()).url;
  } catch {
    return NextResponse.json({ ok: false, code: "invalid_url" }, { status: 400 });
  }
  const result = await extractRecipe(url);
  return NextResponse.json(result, { status: 200 });
}
