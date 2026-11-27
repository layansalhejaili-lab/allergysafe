/**
 * Social media and video sites. Their posts are videos or captions, not recipe pages with
 * standard recipe data, so AllergySafe stops before downloading and explains what to paste instead.
 * (Usability study finding F3: unsupported TikTok and other social media links.)
 */
const SOCIAL_HOSTS: [string, string][] = [
  ["tiktok.com", "tiktok"],
  ["instagram.com", "instagram"],
  ["instagr.am", "instagram"],
  ["facebook.com", "facebook"],
  ["fb.com", "facebook"],
  ["fb.watch", "facebook"],
  ["youtube.com", "youtube"],
  ["youtu.be", "youtube"],
  ["x.com", "x"],
  ["twitter.com", "x"],
  ["snapchat.com", "snapchat"],
  ["threads.net", "threads"],
  ["threads.com", "threads"],
  ["pinterest.com", "pinterest"],
  ["pin.it", "pinterest"],
];

/** Returns the platform key ("tiktok", "instagram", …) when the host is a social media site, else null. */
export function socialPlatform(hostname: string): string | null {
  const h = hostname.toLowerCase().replace(/\.$/, "");
  for (const [domain, key] of SOCIAL_HOSTS) {
    if (h === domain || h.endsWith(`.${domain}`)) return key;
  }
  // Country versions such as pinterest.co.uk or facebook.com.sa
  if (/(^|\.)pinterest\.[a-z.]+$/.test(h)) return "pinterest";
  return null;
}
