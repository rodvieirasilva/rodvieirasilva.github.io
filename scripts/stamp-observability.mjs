// Generates templates/_observability.html (gitignored) with the runtime config
// for static/observability.js. By default observability is DISABLED (false),
// so the public GitHub Pages build - which has no .env and no access to the
// LAN-only OpenObserve - sends nothing and does not probe anything.
//
// Locally, set OBSERVABILITY_ENABLED=true plus OBSERVABILITY_RUM_TOKEN (in
// the environment or in .env / .env.local, both gitignored) and the loader
// will probe the OpenObserve endpoint before loading the RUM SDK.
//
// Usage: node scripts/stamp-observability.mjs

import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, "..");
const OUT_PATH = path.join(ROOT_DIR, "templates", "_observability.html");

function git(args, fallback = "") {
  try {
    return execFileSync("git", args, { cwd: ROOT_DIR, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
  } catch {
    return fallback;
  }
}

/** Minimal dotenv parser: KEY=VALUE lines, optional quotes, # comments. */
export function parseDotEnv(text) {
  const result = {};
  for (const raw of String(text).split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith("#")) continue;
    const m = line.match(/^(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/);
    if (!m) continue;
    let value = m[2].trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    result[m[1]] = value;
  }
  return result;
}

/** Load .env then .env.local from rootDir; later files win, real env wins over all. */
export function loadEnv(rootDir = ROOT_DIR, env = process.env) {
  const merged = {};
  for (const file of [".env", ".env.local"]) {
    const full = path.join(rootDir, file);
    if (fs.existsSync(full)) Object.assign(merged, parseDotEnv(fs.readFileSync(full, "utf8")));
  }
  return { ...merged, ...env };
}

const bool = (v, fallback) => (v === undefined || v === "" ? fallback : String(v).toLowerCase() === "true");
const num = (v, fallback) => (v === undefined || v === "" || Number.isNaN(Number(v)) ? fallback : Number(v));

/** Resolve the runtime config. Exported for unit tests. */
export function resolveObservabilityConfig(env = loadEnv(), meta = {}) {
  const token = String(env.OBSERVABILITY_RUM_TOKEN || "").trim();
  // Enabled by default whenever a RUM token is configured: the runtime probe
  // still gates on OpenObserve being reachable, so off-LAN visits are silent.
  const requested = bool(env.OBSERVABILITY_ENABLED, true);
  const enabled = requested && token.length > 0;
  return {
    enabled,
    clientToken: enabled ? token : "",
    site: String(env.OBSERVABILITY_SITE || "observe.home.arpa").trim(),
    httpsSite: String(env.OBSERVABILITY_HTTPS_SITE || "motog8power.bicolor-goanna.ts.net:9465").trim(),
    organization: String(env.OBSERVABILITY_ORG || "default").trim(),
    service: String(env.OBSERVABILITY_SERVICE || "rodvieirasilva.github.io").trim(),
    env: String(env.OBSERVABILITY_ENV || "homelab").trim(),
    version: String(env.OBSERVABILITY_VERSION || meta.version || "dev").trim(),
    gitSha: String(env.OBSERVABILITY_GIT_SHA || meta.gitSha || "unknown").trim(),
    releaseDatetime: String(env.OBSERVABILITY_RELEASE_DATETIME || meta.releaseDatetime || "unknown").trim(),
    apiVersion: String(env.OBSERVABILITY_API_VERSION || "v1").trim(),
    insecureHTTP: bool(env.OBSERVABILITY_INSECURE_HTTP, true),
    applicationId: String(env.OBSERVABILITY_APPLICATION_ID || env.OBSERVABILITY_SERVICE || "rodvieirasilva.github.io").trim(),
    allowedOrigins: String(
      env.OBSERVABILITY_ALLOWED_ORIGINS ||
        "http://127.0.0.1:8000,http://localhost:8000,https://rodvieirasilva.github.io"
    )
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean),
    sessionSampleRate: num(env.OBSERVABILITY_SESSION_SAMPLE_RATE, 100),
    sessionReplaySampleRate: num(env.OBSERVABILITY_REPLAY_SAMPLE_RATE, 0),
    probeTimeoutMs: num(env.OBSERVABILITY_PROBE_TIMEOUT_MS, 1500),
  };
}

/**
 * JSON with every "." inside string values escaped as \u002e so Marmite's
 * dot-digit template preprocessor never rewrites versions like v1.7.1.
 */
export function jsonForTemplate(config) {
  return JSON.stringify(config).replace(/"(?:[^"\\]|\\.)*"/g, (s) => s.replaceAll(".", "\\u002e"));
}

/** Render templates/_observability.html content. Exported for unit tests. */
export function renderObservabilityHtml(config) {
  return `<script>window.__OO_RUM_CONFIG__ = ${jsonForTemplate(config)};</script>
<script src="{{ url_for(path='static/observability.js') }}" defer></script>
`;
}

export function main() {
  const env = loadEnv();
  const meta = {
    version: git(["describe", "--tags", "--abbrev=0"], "dev"),
    gitSha: git(["rev-parse", "--short", "HEAD"], "unknown"),
    releaseDatetime: new Date().toISOString().replace(/\.\d{3}Z$/, "Z"),
  };
  const config = resolveObservabilityConfig(env, meta);
  fs.writeFileSync(OUT_PATH, renderObservabilityHtml(config), "utf8");
  const summary = config.enabled
    ? `enabled (site=${config.site}, service=${config.service}, env=${config.env})`
    : "disabled";
  console.log(`Stamped observability config: ${summary}`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main();
}
