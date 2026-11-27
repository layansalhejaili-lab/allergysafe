import { describe, expect, it } from "vitest";
import { DICTS } from "@/lib/i18n/dict";
import { socialPlatform } from "./social";
import { ExtractError } from "./types";
import { normalizeUrl } from "./url";

function codeOf(input: string): [string, string | undefined] | "ok" {
  try {
    normalizeUrl(input);
    return "ok";
  } catch (e) {
    return [(e as ExtractError).code, (e as ExtractError).detail];
  }
}

describe("F3: social media links", () => {
  it("stops TikTok links (full, short and mobile) with social_media/tiktok before downloading", () => {
    expect(codeOf("https://www.tiktok.com/@cook/video/7301234567890")).toEqual(["social_media", "tiktok"]);
    expect(codeOf("https://vm.tiktok.com/ZMabc123/")).toEqual(["social_media", "tiktok"]);
    expect(codeOf("m.tiktok.com/v/123.html")).toEqual(["social_media", "tiktok"]);
  });

  it("recognises other social platforms", () => {
    expect(codeOf("https://www.instagram.com/reel/Cabc/")).toEqual(["social_media", "instagram"]);
    expect(codeOf("https://youtu.be/abc123")).toEqual(["social_media", "youtube"]);
    expect(codeOf("https://www.youtube.com/shorts/abc")).toEqual(["social_media", "youtube"]);
    expect(codeOf("https://x.com/user/status/1")).toEqual(["social_media", "x"]);
    expect(codeOf("https://fb.watch/abc/")).toEqual(["social_media", "facebook"]);
    expect(socialPlatform("www.pinterest.co.uk")).toBe("pinterest");
    expect(socialPlatform("pin.it")).toBe("pinterest");
  });

  it("does not block recipe sites whose names merely contain a platform word", () => {
    expect(codeOf("https://www.bbcgoodfood.com/recipes/banana-bread")).toBe("ok");
    expect(codeOf("https://tiktokrecipes.example.com/pasta")).toBe("ok");
    expect(codeOf("https://notx.com/recipe")).toBe("ok");
    expect(socialPlatform("box.com")).toBeNull();
  });

  it("has a specific English and Arabic message for every platform key", () => {
    for (const key of ["tiktok", "instagram", "facebook", "youtube", "x", "snapchat", "threads", "pinterest"]) {
      for (const d of [DICTS.en, DICTS.ar]) {
        expect(d.error.social.platforms[key]).toBeTruthy();
      }
    }
    expect(DICTS.en.error.social.title("TikTok")).toBe("TikTok links can't be analyzed");
    expect(DICTS.ar.error.social.title("تيك توك")).toBe("لا يمكن تحليل روابط تيك توك");
    expect(DICTS.en.error.reasons.social_media).toBeDefined();
    expect(DICTS.ar.error.reasons.social_media).toBeDefined();
  });

  it("still reports malformed links as invalid_url", () => {
    expect(codeOf("htp:/broken-recipe-link")[0]).toBe("invalid_url");
  });
});

describe("F2: Arabic account creation label", () => {
  it("uses إنشاء حساب on the Welcome button and إنشاء الحساب on the form button", () => {
    expect(DICTS.ar.welcome.create).toBe("إنشاء حساب");
    expect(DICTS.ar.auth.submitCreate).toBe("إنشاء الحساب");
    expect(JSON.stringify(DICTS.ar.welcome)).not.toContain("إنشاء ملف\"");
  });
});
