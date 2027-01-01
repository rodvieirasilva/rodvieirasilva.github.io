import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  loadEnv,
  parseDotEnv,
  resolveObservabilityConfig,
  jsonForTemplate,
  renderObservabilityHtml,
} from "../../scripts/stamp-observability.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SITE_DIR = path.resolve(__dirname, "../../site");

test("parseDotEnv reads KEY=VALUE lines, quotes, export and comments", () => {
  const env = parseDotEnv(`
# comment
OBSERVABILITY_ENABLED=true
export OBSERVABILITY_RUM_TOKEN="rum-abc"
OBSERVABILITY_SITE='observe.home.arpa'
INVALID LINE
`);
  assert.deepEqual(env, {
    OBSERVABILITY_ENABLED: "true",
    OBSERVABILITY_RUM_TOKEN: "rum-abc",
    OBSERVABILITY_SITE: "observe.home.arpa",
  });
});

test("loadEnv: .env.local overrides .env, process env overrides both", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "obs-env-"));
  try {
    fs.writeFileSync(path.join(dir, ".env"), "OBSERVABILITY_ENABLED=false\nOBSERVABILITY_ENV=homelab\n");
    fs.writeFileSync(path.join(dir, ".env.local"), "OBSERVABILITY_ENABLED=true\nOBSERVABILITY_SITE=other.host\n");
    const env = loadEnv(dir, { OBSERVABILITY_SITE: "override.host" });
    assert.equal(env.OBSERVABILITY_ENABLED, "true");
    assert.equal(env.OBSERVABILITY_ENV, "homelab");
    assert.equal(env.OBSERVABILITY_SITE, "override.host");
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("observability is enabled when a RUM token is configured and disabled without one", () => {
  const off = resolveObservabilityConfig({}, {});
  assert.equal(off.enabled, false);
  assert.equal(off.clientToken, "");
  assert.equal(off.site, "observe.home.arpa");
  assert.equal(off.httpsSite, "motog8power.bicolor-goanna.ts.net:9465");
  assert.equal(off.service, "rodvieirasilva.github.io");
  assert.equal(off.env, "homelab");

  const on = resolveObservabilityConfig({ OBSERVABILITY_RUM_TOKEN: "rum-x" }, {});
  assert.equal(on.enabled, true);
  assert.equal(on.clientToken, "rum-x");

  const forcedOff = resolveObservabilityConfig(
    { OBSERVABILITY_ENABLED: "false", OBSERVABILITY_RUM_TOKEN: "rum-x" },
    {}
  );
  assert.equal(forcedOff.enabled, false);
  assert.equal(forcedOff.clientToken, "");

  const tuned = resolveObservabilityConfig(
    {
      OBSERVABILITY_RUM_TOKEN: "rum-x",
      OBSERVABILITY_VERSION: "v1.7.1",
      OBSERVABILITY_SESSION_SAMPLE_RATE: "50",
    },
    {}
  );
  assert.equal(tuned.enabled, true);
  assert.equal(tuned.clientToken, "rum-x");
  assert.equal(tuned.version, "v1.7.1");
  assert.equal(tuned.sessionSampleRate, 50);
  assert.deepEqual(tuned.allowedOrigins, [
    "http://127.0.0.1:8000",
    "http://localhost:8000",
    "https://rodvieirasilva.github.io",
  ]);
});

test("jsonForTemplate escapes dots inside strings so Marmite does not rewrite versions", () => {
  const json = jsonForTemplate({ version: "v1.7.1", score: 1.5, site: "observe.home.arpa" });
  assert.ok(!/v1\.7/.test(json), `version dots should be escaped: ${json}`);
  assert.ok(json.includes("v1\\u002e7\\u002e1"));
  assert.ok(json.includes("1.5"), "numeric decimals are untouched");
  assert.deepEqual(JSON.parse(json), { version: "v1.7.1", score: 1.5, site: "observe.home.arpa" });
});

test("renderObservabilityHtml references the loader and embeds the disabled config by default", () => {
  const html = renderObservabilityHtml(resolveObservabilityConfig({}, {}));
  assert.ok(html.includes("window.__OO_RUM_CONFIG__ = "));
  assert.ok(html.includes('"enabled":false'));
  assert.ok(html.includes("static/observability.js"));
});

test("built site embeds a parseable observability config and never enables without a token", () => {
  const indexPath = path.join(SITE_DIR, "index.html");
  if (!fs.existsSync(indexPath)) return; // build not present, unit run before build
  const html = fs.readFileSync(indexPath, "utf8");
  assert.ok(html.includes("__OO_RUM_CONFIG__"), "expected the stamped observability config");
  const m = html.match(/window\.__OO_RUM_CONFIG__\s*=\s*(\{.*?\});/);
  assert.ok(m, "config script must be a single-line JSON object");
  const cfg = JSON.parse(m[1]);
  assert.ok(Array.isArray(cfg.allowedOrigins) && cfg.allowedOrigins.length > 0);
  assert.equal(cfg.service, "rodvieirasilva.github.io");
  assert.equal(cfg.env, "homelab");
  if (!cfg.enabled) assert.equal(cfg.clientToken, "");
});
