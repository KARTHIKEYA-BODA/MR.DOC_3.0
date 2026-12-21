import { defineConfig } from "vite";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const rootDir = path.dirname(fileURLToPath(import.meta.url));
const outDir = path.resolve(rootDir, "dist");

const FRONTEND_FILES = [
  "Mr.Doc – Health Copilot (3).html",
  "styles.css",
  "motion-tokens.css",
  "guide-overlay.css",
  "assistant.css",
  "init-shell.js",
  "init-3d.js",
  "app.js",
  "account-session.js",
  "app-actions.js",
  "assistant-controller.js",
  "assistant-ui.js",
  "voice-tasks.js",
  "voice-actions.js",
  "local-intent-resolver.js",
  "health-knowledge-pack.js",
  "health-knowledge-pack.json",
  "routine-ui.js",
  "sw.js",
  "guides-registry.js",
  "guide-overlay.js",
  "guide-engine.js",
  "health-connect.js",
  "health-data.js",
  "body3d.js",
  "mrdoc3d.js",
  "mrdoc-transition3d.js",
];

const FRONTEND_DIRS = [
  { src: "assets", dest: "assets" },
  { src: "entry", dest: "entry", skipNames: new Set(["README.md"]) },
  { src: "frames/outputs", dest: "frames/outputs" },
];

function copyFileIfPresent(relSrc, relDest = relSrc) {
  const srcPath = path.resolve(rootDir, relSrc);
  if (!fs.existsSync(srcPath)) return;
  const destPath = path.resolve(outDir, relDest);
  fs.mkdirSync(path.dirname(destPath), { recursive: true });
  fs.copyFileSync(srcPath, destPath);
}

function copyDirFiltered(srcDir, destDir, skipNames = new Set()) {
  if (!fs.existsSync(srcDir)) return;
  fs.mkdirSync(destDir, { recursive: true });
  for (const entry of fs.readdirSync(srcDir, { withFileTypes: true })) {
    if (skipNames.has(entry.name)) continue;
    const srcPath = path.join(srcDir, entry.name);
    const destPath = path.join(destDir, entry.name);
    if (entry.isDirectory()) {
      copyDirFiltered(srcPath, destPath, skipNames);
    } else if (entry.isFile()) {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

function injectApiConfig(htmlPath, scriptSrc, isNative) {
  if (!fs.existsSync(htmlPath)) return;
  let html = fs.readFileSync(htmlPath, "utf8");
  const nativeStyle = isNative
    ? '<style id="mrdoc-native-guard">#copilot-intro,#auth-back,.back-to-start{display:none!important;}</style>\n    '
    : "";
  const tag = `<script src="${scriptSrc}"></script>\n    ${nativeStyle}`;
  if (!html.includes(scriptSrc)) {
    if (html.includes("</head>")) {
      html = html.replace("</head>", `  ${tag}</head>`);
    } else if (html.includes('<script src="/account-session.js')) {
      html = html.replace('<script src="/account-session.js', `${tag}<script src="/account-session.js`);
    } else if (html.includes('<script src="account-session.js')) {
      html = html.replace('<script src="account-session.js', `${tag}<script src="account-session.js`);
    } else {
      html = html.replace("</body>", `    ${tag}</body>`);
    }
  }
  fs.writeFileSync(htmlPath, html, "utf8");
}

function copyMrDocFrontendPlugin() {
  return {
    name: "copy-mrdoc-frontend",
    closeBundle() {
      for (const file of FRONTEND_FILES) {
        copyFileIfPresent(file);
      }
      for (const dir of FRONTEND_DIRS) {
        copyDirFiltered(
          path.resolve(rootDir, dir.src),
          path.resolve(outDir, dir.dest),
          dir.skipNames
        );
      }
      const apiBase = String(process.env.VITE_API_BASE_URL || "").trim().replace(/\/+$/, "");
      const isNative = Boolean(apiBase || process.env.VITE_NATIVE_APP === "1");
      fs.writeFileSync(
        path.resolve(outDir, "api-config.js"),
        `window.MRDOC_API_BASE = ${JSON.stringify(apiBase)};\nwindow.MRDOC_NATIVE_APP = ${JSON.stringify(isNative)};\n`,
        "utf8"
      );
      injectApiConfig(path.resolve(outDir, "entry/index.html"), "/api-config.js", isNative);
      injectApiConfig(path.resolve(outDir, "Mr.Doc – Health Copilot (3).html"), "api-config.js", isNative);
    },
  };
}

export default defineConfig({
  base: "./",
  build: {
    outDir: "dist",
    emptyOutDir: true,
  },
  plugins: [copyMrDocFrontendPlugin()],
});
