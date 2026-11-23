// Builds offline/AllergySafe-offline-demo.html: one self-contained file (JS + CSS inlined)
// that runs the real AllergySafe screens without a server. Run: npm run build:offline
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import * as esbuild from "esbuild";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..");
const src = path.join(root, "src");
const out = path.join(here, "AllergySafe-offline-demo.html");

// Live-site modules that need the server → offline stand-ins.
const REPLACE = {
  [path.join(src, "components/LangToggle.tsx")]: path.join(here, "shims/LangToggle.tsx"),
  [path.join(src, "components/I18nProvider.tsx")]: path.join(here, "shims/I18nProvider.tsx"),
  [path.join(src, "components/screens/useAnalyzeUrl.ts")]: path.join(here, "shims/useAnalyzeUrl.ts"),
};
const PACKAGES = {
  "next/link": path.join(here, "shims/next-link.tsx"),
  "next/navigation": path.join(here, "shims/next-navigation.ts"),
};

function resolveFile(base) {
  for (const ext of ["", ".tsx", ".ts", "/index.tsx", "/index.ts"]) {
    const p = base + ext;
    if (existsSync(p) && !p.endsWith("/") && (ext || /\.(tsx?|json|css)$/.test(p))) return p;
  }
  return null;
}

const offlinePlugin = {
  name: "allergysafe-offline",
  setup(build) {
    build.onResolve({ filter: /^next\/(link|navigation)$/ }, (args) => ({ path: PACKAGES[args.path] }));
    build.onResolve({ filter: /^(@\/|\.\.?\/)/ }, (args) => {
      const base = args.path.startsWith("@/") ? path.join(src, args.path.slice(2)) : path.resolve(args.resolveDir, args.path);
      const file = resolveFile(base);
      if (!file) return undefined;
      return { path: REPLACE[file] ?? file };
    });
    build.onResolve({ filter: /^next\// }, (args) => ({ errors: [{ text: `${args.path} isn't available offline (imported by ${args.importer})` }] }));
  },
};

const result = await esbuild.build({
  entryPoints: [path.join(here, "main.tsx")],
  bundle: true,
  write: false,
  minify: true,
  format: "iife",
  platform: "browser",
  target: ["es2020", "safari15"],
  jsx: "automatic",
  define: { "process.env.NODE_ENV": '"production"' },
  legalComments: "none",
  logLevel: "warning",
  logOverride: { "unsupported-directive": "silent" },
  plugins: [offlinePlugin],
});
const js = result.outputFiles[0].text.replace(/<\/script/gi, "<\\/script");

const cssSource = readFileSync(path.join(src, "app/globals.css"), "utf8") + "\n" + readFileSync(path.join(here, "offline.css"), "utf8");
const css = (await esbuild.transform(cssSource, { loader: "css", minify: true })).code.replace(/<\/style/gi, "<\\/style");

const html = `<!doctype html>
<html lang="en" dir="ltr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="robots" content="noindex">
<meta name="description" content="AllergySafe offline demo file (AI418 M3, team MindLink). Educational prototype; it cannot confirm that any food is safe.">
<title>AllergySafe (offline demo)</title>
<link rel="icon" href="data:image/svg+xml,${encodeURIComponent(readFileSync(path.join(src, "app/icon.svg"), "utf8"))}">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@400;500;600;700&family=Outfit:wght@400;500;600;700&display=swap">
<style>${css}</style>
</head>
<body>
<div id="root"></div>
<noscript>AllergySafe needs JavaScript. Open this file in Chrome, Edge, Safari or Firefox.</noscript>
<script>${js}</script>
</body>
</html>
`;
writeFileSync(out, html);
console.log(`Wrote ${path.relative(root, out)} (${(html.length / 1024).toFixed(0)} KB)`);
