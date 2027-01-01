// Optional OpenObserve RUM + browser logs loader for the blog.
//
// Config comes from window.__OO_RUM_CONFIG__, generated at build time by
// scripts/stamp-observability.mjs from .env/.env.local/env. By default
// observability is disabled and this script does nothing at all (no network
// requests, no console output), so the public GitHub Pages build is unaffected.
//
// When enabled (local builds running on the homelab LAN), it probes the
// OpenObserve endpoint first and only loads the SDK if the server answers.
// Every path is guarded: telemetry can never break the page.
(function () {
  "use strict";
  try {
    var cfg = window.__OO_RUM_CONFIG__;
    if (!cfg || cfg.enabled !== true || !cfg.clientToken) return;
    // Only run from origins that are allowed by OpenObserve CORS; anything
    // else (e.g. a random local test server) stays silent.
    if (Array.isArray(cfg.allowedOrigins) && cfg.allowedOrigins.length > 0 && cfg.allowedOrigins.indexOf(location.origin) === -1) {
      return;
    }

    var scriptEl = document.currentScript;
    var vendorBase = scriptEl
      ? new URL("vendor/", scriptEl.src)
      : new URL("/static/vendor/", location.href);
    var scheme = cfg.insecureHTTP ? "http://" : "https://";
    var base = scheme + cfg.site;
    var ready = false;

    function loadScript(url, onload) {
      var el = document.createElement("script");
      el.src = url;
      el.async = true;
      el.onload = function () {
        try {
          onload();
        } catch (e) {
          /* never break the page */
        }
      };
      el.onerror = function () {
        /* silently skip telemetry */
      };
      document.head.appendChild(el);
    }

    function initSdks() {
      if (ready || !window.O2_RUM || !window.O2_LOGS) return;
      ready = true;
      var org = cfg.organization || "default";
      var common = {
        clientToken: cfg.clientToken,
        site: cfg.site,
        organizationIdentifier: org,
        service: cfg.service,
        env: cfg.env,
        version: cfg.version,
        apiVersion: cfg.apiVersion || "v1",
        insecureHTTP: !!cfg.insecureHTTP,
      };
      window.O2_RUM.onReady(function () {
        try {
          window.O2_RUM.init(
            Object.assign({}, common, {
              applicationId: cfg.applicationId || cfg.service,
              trackResources: true,
              trackLongTasks: true,
              trackUserInteractions: true,
              defaultPrivacyLevel: "mask-user-input",
              sessionSampleRate: cfg.sessionSampleRate,
              sessionReplaySampleRate: cfg.sessionReplaySampleRate,
              trackViewsManually: false,
            })
          );
          window.O2_RUM.setGlobalContext({
            app: "rodvieirasilva.github.io",
            git_sha: cfg.gitSha,
            release_datetime: cfg.releaseDatetime,
          });
          ["theme", "lang", "search"].forEach(function (name) {
            var el = document.getElementById("br-" + name + "-toggle");
            if (el) {
              el.addEventListener("click", function () {
                window.O2_RUM.addAction("blog:" + name + "_toggle", {
                  path: location.pathname,
                });
              });
            }
          });
          window.O2_RUM.addAction("blog:view", { path: location.pathname });
        } catch (e) {
          /* never break the page */
        }
      });
      window.O2_LOGS.onReady(function () {
        try {
          window.O2_LOGS.init(
            Object.assign({}, common, {
              forwardErrorsToLogs: true,
            })
          );
        } catch (e) {
          /* never break the page */
        }
      });
    }

    function probeAndLoad() {
      var controller = typeof AbortController !== "undefined" ? new AbortController() : null;
      var timer = setTimeout(function () {
        if (controller) controller.abort();
      }, cfg.probeTimeoutMs || 1500);
      var options = { method: "GET", mode: "no-cors", cache: "no-store" };
      if (controller) options.signal = controller.signal;
      fetch(base + "/healthz", options)
        .then(function () {
          clearTimeout(timer);
          loadScript(new URL("openobserve-rum.js", vendorBase).href, function () {
            loadScript(new URL("openobserve-logs.js", vendorBase).href, initSdks);
          });
        })
        .catch(function () {
          clearTimeout(timer);
          /* OpenObserve not reachable (e.g. off the homelab LAN): stay silent */
        });
    }

    probeAndLoad();
  } catch (e) {
    /* never break the page */
  }
})();
