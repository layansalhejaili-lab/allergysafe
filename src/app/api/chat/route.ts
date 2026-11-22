import { NextResponse } from "next/server";
import { z } from "zod";
import { analyzeIngredients } from "@/lib/allergens/analyze";
import { askRecipeQuestion, chatConfigured, ChatError, CHAT_MODEL } from "@/lib/chat";
import { getAnalysis, getPreferences, getProfile } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";
import { supabaseConfigured } from "@/lib/supabase/config";

export const runtime = "nodejs";
export const maxDuration = 45;

const Body = z.object({
  analysisId: z.string().uuid(),
  messages: z
    .array(z.object({ role: z.enum(["user", "assistant"]), text: z.string().trim().min(1).max(1500) }))
    .min(1)
    .max(24),
});

const HOURLY_LIMIT = Number(process.env.CHAT_HOURLY_LIMIT) > 0 ? Number(process.env.CHAT_HOURLY_LIMIT) : 40;

const fail = (status: number, error: string) => NextResponse.json({ error }, { status });

export async function POST(req: Request) {
  if (!chatConfigured()) return fail(503, "not_configured");
  if (!supabaseConfigured) return fail(503, "not_configured");

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return fail(401, "unauthenticated");

  let body: z.infer<typeof Body>;
  try {
    body = Body.parse(await req.json());
  } catch {
    return fail(400, "bad_request");
  }
  if (body.messages[body.messages.length - 1].role !== "user") return fail(400, "bad_request");

  // Per-account rate limit (rows hold no message text).
  const since = new Date(Date.now() - 60 * 60 * 1000).toISOString();
  const { count } = await supabase.from("chat_events").select("id", { count: "exact", head: true }).gte("created_at", since);
  if ((count ?? 0) >= HOURLY_LIMIT) return fail(429, "limit");

  const analysis = await getAnalysis(body.analysisId);
  if (!analysis) return fail(404, "not_found");
  const [profile, prefs] = await Promise.all([getProfile(), getPreferences()]);
  if (!profile) return fail(401, "unauthenticated");

  await supabase.from("chat_events").insert({ user_id: auth.user.id });

  const result = analyzeIngredients(analysis.recipe.ingredients, profile, prefs, analysis.overrides);
  try {
    const answer = await askRecipeQuestion(analysis.recipe, result, body.messages);
    return NextResponse.json({ answer, model: CHAT_MODEL });
  } catch (e) {
    const kind = e instanceof ChatError ? e.kind : "upstream";
    return fail(kind === "rate_limited" ? 429 : kind === "not_configured" ? 503 : 502, kind);
  }
}
