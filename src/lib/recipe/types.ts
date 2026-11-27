export interface Recipe {
  title: string;
  ingredients: string[];
  instructions: string[];
  /** Section headings keyed by the index of the first instruction in that section. */
  instructionSections?: Record<string, string>;
  yield: string | null;
  totalTime: string | null;
  image: string | null;
  author: string | null;
  siteName: string;
  sourceUrl: string;
  /** json-ld / microdata: standard recipe data. page-headings: read from "Ingredients"/"المكونات" headings and the list under them. */
  extractedWith: "json-ld" | "microdata" | "page-headings";
  extractedAt: string;
}

export type ExtractErrorCode =
  | "invalid_url"
  | "social_media"
  | "private_address"
  | "not_found"
  | "blocked"
  | "unreachable"
  | "timeout"
  | "not_html"
  | "too_large"
  | "not_recipe"
  | "incomplete"
  | "network";

export class ExtractError extends Error {
  constructor(
    public code: ExtractErrorCode,
    public detail?: string,
  ) {
    super(`${code}${detail ? `: ${detail}` : ""}`);
  }
}

export type ExtractResult = { ok: true; recipe: Recipe } | { ok: false; code: ExtractErrorCode; detail?: string };
