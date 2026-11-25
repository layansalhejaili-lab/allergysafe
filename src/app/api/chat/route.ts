import { NextResponse } from "next/server";
import { z } from "zod";
import { analyzeIngredients } from "@/lib/allergens/analyze";
import { isAllergenId } from "@/lib/allergens/data";
import { ALLERGEN_BY_ID } from "@/lib/allergens/data";
import { aiModel, askRecipeQuestion, chatMode, ChatError } from "@/lib/chat";
import { enqueue, getItem } from "@/lib/wizard";
import { rateLimited, sameOrigin } from "@/lib/guard";
import type { Recipe } from "@/lib/recipe/types";

export const runtime = "nodejs";
export const maxDuration = 45;

const str = (max: number) => z.string().max(max);

/** The browser sends the locally saved recipe + allergy list (there is no server database). Names are never sent. */
const Body = z.object({
  recipe: z.object({
    title: str(300),
    siteName: str(200),
    sourceUrl: str(2048),
    yield: str(100).nullable().optional(),
    ingredients: z.array(str(400)).min(1).max(120),
    instructions: z.array(str(3000)).max(120),
  }),
  profile: z.object({
    allergies: z.array(str(30)).max(20),
    other: str(200),
    personalize: z.boolean(),
    rejectedSwaps: z.array(str(40)).max(60),
  }),
  preferences: z
    .array(z.object({ triggerKey: str(40), swapId: str(40).nullable(), customText: str(120).nullable(), enabled: z.boolean() }))
    .max(60),
  overrides: z.object({
    accepted: z.record(z.string(), str(40)).optional(),
    manualFlags: z.array(z.object({ index: z.number().int(), allergen: str(30) })).max(60).optional(),
    checked: z.array(z.number().int()).max(120).optional(),
  }),
  messages: z
    .array(z.object({ role: z.enum(["user", "assistant"]), text: z.string().trim().min(1).max(1500) }))
    .min(1)
    .max(24),
});

const HOURLY_LIMIT = Number(process.env.CHAT_HOURLY_LIMIT) > 0 ? Number(process.env.CHAT_HOURLY_LIMIT) : 60;
const fail = (status: number, error: string, detail?: string) => NextResponse.json({ error, ...(detail ? { detail } : {}) }, { status });

/** Wizard of Oz mode: the browser polls here until the study team member has answered. */
export async function GET(req: Request) {
  const id = new URL(req.url).searchParams.get("pending") ?? "";
  const item = getItem(id);
  if (!item) return fail(404, "gone");
  return item.answer ? NextResponse.json({ answer: item.answer }) : NextResponse.json({ waiting: true });
}

export async function POST(req: Request) {
  const mode = chatMode();
  if (mode === "off") return fail(503, "not_configured");
  if (!sameOrigin(req)) return fail(403, "forbidden");

  let body: z.infer<typeof Body>;
  try {
    body = Body.parse(await req.json());
  } catch {
    return fail(400, "bad_request");
  }
  if (body.messages[body.messages.length - 1].role !== "user") return fail(400, "bad_request");
  if (rateLimited("chat", req, HOURLY_LIMIT, 60 * 60 * 1000)) return fail(429, "limit");

  // Findings are recomputed on the server from the recipe text and allergy list.
  const manualFlags = (body.overrides.manualFlags ?? []).flatMap((f) => (isAllergenId(f.allergen) ? [{ index: f.index, allergen: f.allergen }] : []));
  const result = analyzeIngredients(body.recipe.ingredients, body.profile, body.preferences, { ...body.overrides, manualFlags });
  const recipe: Recipe = {
    ...body.recipe,
    yield: body.recipe.yield ?? null,
    totalTime: null,
    image: null,
    author: null,
    extractedWith: "json-ld",
    extractedAt: new Date().toISOString(),
  };
  if (mode === "wizard") {
    const pendingId = enqueue({
      history: body.messages,
      recipeTitle: recipe.title,
      sourceUrl: recipe.sourceUrl,
      allergies: result.activeAllergens.map((id) => ALLERGEN_BY_ID[id].name.en),
      unknownAllergies: result.unknownOther,
      ingredients: result.ingredients.map((i) => ({
        text: i.text,
        flags: i.flags.map((f) => `${ALLERGEN_BY_ID[f.allergen].name.en}: ${f.level === "check" ? "check label" : f.level === "manual" ? "flagged by user" : "likely"}`).join("; "),
      })),
      steps: recipe.instructions,
    });
    return NextResponse.json({ pendingId }, { status: 202 });
  }

  try {
    const answer = await askRecipeQuestion(recipe, result, body.messages);
    return NextResponse.json({ answer, model: aiModel() });
  } catch (e) {
    const kind = e instanceof ChatError ? e.kind : "upstream";
    return fail(kind === "rate_limited" ? 429 : kind === "not_configured" ? 503 : 502, kind, e instanceof ChatError ? e.detail : undefined);
  }
}
