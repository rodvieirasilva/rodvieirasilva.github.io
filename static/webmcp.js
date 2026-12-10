(function () {
  "use strict";

  function getModelContext() {
    if (typeof document !== "undefined" && document.modelContext && typeof document.modelContext.registerTool === "function") {
      return document.modelContext;
    }
    if (typeof navigator !== "undefined" && navigator.modelContext && typeof navigator.modelContext.registerTool === "function") {
      return navigator.modelContext;
    }
    return null;
  }

  async function fetchJson(url) {
    var res = await fetch(url);
    if (!res.ok) {
      throw new Error("Failed to fetch " + url + " (" + res.status + ")");
    }
    return res.json();
  }

  var tools = [
    {
      name: "search_site",
      description: "Search posts, project write-ups, resume, and pages on Rodrigo Vieira da Silva's website (supports EN and PT-BR).",
      inputSchema: {
        type: "object",
        properties: {
          query: {
            type: "string",
            description: "Search keywords (e.g. 'Rust', 'WhatsHide', 'Markmonitor', 'AWS').",
          },
          limit: {
            type: "integer",
            description: "Maximum number of results to return (default 10).",
          },
        },
        required: ["query"],
      },
      execute: async function (args) {
        var query = String((args && args.query) || "").trim().toLowerCase();
        var limit = Math.max(1, Math.min(25, Number((args && args.limit) || 10)));
        if (!query) {
          return JSON.stringify({ query: "", results: [] });
        }
        var index = await fetchJson("/static/search_index.json");
        var matches = index
          .filter(function (item) {
            var haystack = [
              item.title || "",
              item.description || "",
              Array.isArray(item.tags) ? item.tags.join(" ") : "",
              item.html || "",
            ]
              .join(" ")
              .toLowerCase();
            return haystack.indexOf(query) !== -1;
          })
          .slice(0, limit)
          .map(function (item) {
            return {
              title: item.title,
              slug: item.slug,
              url: window.location.origin + "/" + item.slug + ".html",
              description: (item.description || "").replace(/^"|"$/g, ""),
              tags: item.tags || [],
            };
          });
        return JSON.stringify({ query: args.query, count: matches.length, results: matches });
      },
    },
    {
      name: "list_projects",
      description: "List Rodrigo Vieira da Silva's software projects with descriptions, blog post URLs, and tags.",
      inputSchema: {
        type: "object",
        properties: {
          language: {
            type: "string",
            enum: ["en", "pt", "all"],
            description: "Filter project write-ups by language ('en', 'pt', or 'all'). Defaults to 'en'.",
          },
        },
      },
      execute: async function (args) {
        var lang = (args && args.language) || "en";
        var manifest = await fetchJson("/marmite.json");
        var projects = (manifest.posts || [])
          .filter(function (p) {
            if (p.stream !== "projects") return false;
            if (lang === "all") return true;
            var isPt = p.slug && p.slug.endsWith("-pt");
            return lang === "pt" ? isPt : !isPt;
          })
          .map(function (p) {
            return {
              title: p.title,
              slug: p.slug,
              url: window.location.origin + p.url,
              date: p.date,
              tags: p.tags || [],
              description: (p.description || "").replace(/^"|"$/g, ""),
            };
          });
        return JSON.stringify({ language: lang, count: projects.length, projects: projects });
      },
    },
    {
      name: "get_profile_and_resume",
      description: "Return Rodrigo Vieira da Silva's profile summary, years of experience, contact links, and resume/llms.txt URLs.",
      inputSchema: {
        type: "object",
        properties: {},
      },
      execute: async function () {
        var yearsExperience = new Date().getFullYear() - 2011;
        return JSON.stringify({
          name: "Rodrigo Vieira da Silva",
          role: "Computer Engineer",
          location: "Barueri, São Paulo, Brazil",
          yearsExperience: yearsExperience,
          languages: ["en", "pt-BR"],
          links: {
            homepage: window.location.origin + "/",
            resumeEn: window.location.origin + "/resume.html",
            resumePtBr: window.location.origin + "/resume-pt.html",
            projects: window.location.origin + "/projects.html",
            llmsTxt: window.location.origin + "/llms.txt",
            sitemap: window.location.origin + "/sitemap.xml",
            github: "https://github.com/rodvieirasilva",
            linkedin: "https://www.linkedin.com/in/rodrigo-v-6b35002a",
            email: "rodvieirasilva@gmail.com",
          },
        });
      },
    },
    {
      name: "switch_language",
      description: "Switch the website display language between English ('en') and Brazilian Portuguese ('pt').",
      inputSchema: {
        type: "object",
        properties: {
          language: {
            type: "string",
            enum: ["en", "pt"],
            description: "Target language code: 'en' or 'pt'.",
          },
        },
        required: ["language"],
      },
      execute: async function (args) {
        var target = args && args.language === "pt" ? "pt" : "en";
        var current = document.documentElement.getAttribute("data-lang") || "en";
        if (current !== target) {
          var btn = document.getElementById("br-lang-toggle");
          if (btn) btn.click();
        }
        return JSON.stringify({ language: target });
      },
    },
    {
      name: "switch_theme",
      description: "Switch the website color theme between 'dark' (midnight blue) and 'light' (moonlit porcelain).",
      inputSchema: {
        type: "object",
        properties: {
          theme: {
            type: "string",
            enum: ["dark", "light"],
            description: "Target theme: 'dark' or 'light'.",
          },
        },
        required: ["theme"],
      },
      execute: async function (args) {
        var target = args && args.theme === "light" ? "light" : "dark";
        var current = document.documentElement.getAttribute("data-theme") || "dark";
        if (current !== target) {
          var btn = document.getElementById("br-theme-toggle");
          if (btn) btn.click();
        }
        return JSON.stringify({ theme: document.documentElement.getAttribute("data-theme") });
      },
    },
  ];

  function registerWebMcpTools() {
    var mc = getModelContext();
    if (!mc) return;

    tools.forEach(function (tool) {
      try {
        mc.registerTool(tool);
      } catch (_err) {
        // Ignore duplicate registration or unsupported browser edge cases silently
      }
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", registerWebMcpTools);
  } else {
    registerWebMcpTools();
  }
})();
