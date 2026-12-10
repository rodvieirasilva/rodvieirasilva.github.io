(function () {
  "use strict";

  var UI_STRINGS = {
    en: {
      home: "Home",
      projects: "Projects",
      resume: "Resume",
      about: "About",
      posts: "Posts",
      search_title: "Search",
      search_placeholder: "Search posts, projects, resume...",
      lang_flag: "🇺🇸",
      lang_code: "EN",
      lang_aria: "EN — Switch language",
    },
    pt: {
      home: "Início",
      projects: "Projetos",
      resume: "Currículo",
      about: "Sobre",
      posts: "Posts",
      search_title: "Buscar",
      search_placeholder: "Buscar posts, projetos, currículo...",
      lang_flag: "🇧🇷",
      lang_code: "PT-BR",
      lang_aria: "PT-BR — Alternar idioma",
    },
  };

  function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("br-theme", theme);
    localStorage.setItem("picoPreferredColorScheme", theme);
    var icon = document.querySelector(".br-theme-icon");
    if (icon) {
      icon.textContent = theme === "dark" ? "☾" : "☀";
    }
  }

  function applyLanguage(lang) {
    var normalized = lang === "pt" ? "pt" : "en";
    var strings = UI_STRINGS[normalized];

    document.documentElement.setAttribute("data-lang", normalized);
    document.documentElement.setAttribute("lang", normalized === "pt" ? "pt-BR" : "en");
    localStorage.setItem("br-lang", normalized);

    var langFlag = document.querySelector(".br-lang-flag");
    if (langFlag) {
      langFlag.textContent = strings.lang_flag;
    }
    var langLabel = document.querySelector(".br-lang-label");
    if (langLabel) {
      langLabel.textContent = strings.lang_code;
    }
    var langToggle = document.getElementById("br-lang-toggle");
    if (langToggle) {
      langToggle.setAttribute("aria-label", strings.lang_aria);
    }

    // Update nav tab labels and localized page URLs
    var tabs = document.querySelectorAll("#br-nav-tabs .br-tab");
    tabs.forEach(function (tab) {
      var key = tab.getAttribute("data-tab-key");
      if (key && strings[key]) {
        tab.textContent = strings[key];
      }
      if (key === "resume") {
        var resumeHref = normalized === "pt" ? "resume-pt.html" : "resume.html";
        tab.setAttribute("href", "/" + resumeHref);
      } else if (key === "about") {
        var aboutHref = normalized === "pt" ? "about-pt.html" : "about.html";
        tab.setAttribute("href", "/" + aboutHref);
      }
    });

    var searchTitle = document.querySelector("[data-i18n='search_title']");
    if (searchTitle) {
      searchTitle.textContent = strings.search_title;
    }
    var searchInput = document.getElementById("marmite-search-input");
    if (searchInput) {
      searchInput.setAttribute("placeholder", strings.search_placeholder);
    }

    // Update group/archive item counts to reflect visible items in active language
    document.querySelectorAll(".br-group-details").forEach(function (details) {
      var langItems = details.querySelectorAll("li[data-item-lang]");
      if (langItems.length === 0) return;
      var visibleCount = 0;
      langItems.forEach(function (li) {
        if (li.getAttribute("data-item-lang") === normalized) {
          visibleCount += 1;
        }
      });
      var sup = details.querySelector("summary sup");
      if (sup) {
        sup.textContent = String(visibleCount);
      }
    });
  }

  function updateDynamicYears() {
    var currentYear = new Date().getFullYear();
    document.querySelectorAll("[data-years-since]").forEach(function (el) {
      var startYear = parseInt(el.getAttribute("data-years-since"), 10);
      if (!isNaN(startYear) && currentYear >= startYear) {
        el.textContent = String(currentYear - startYear);
      }
    });
  }

  function init() {
    updateDynamicYears();
    var currentTheme = localStorage.getItem("br-theme") || "dark";
    applyTheme(currentTheme);

    var pageLang = document.body.getAttribute("data-page-lang");
    var currentLang = pageLang || localStorage.getItem("br-lang") || "en";
    applyLanguage(currentLang);

    var themeBtn = document.getElementById("br-theme-toggle");
    if (themeBtn) {
      themeBtn.addEventListener("click", function () {
        var next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
        applyTheme(next);
      });
    }

    var langBtn = document.getElementById("br-lang-toggle");
    if (langBtn) {
      langBtn.addEventListener("click", function () {
        var cur = document.documentElement.getAttribute("data-lang") || "en";
        var next = cur === "en" ? "pt" : "en";
        var altUrl = document.body.getAttribute("data-alt-lang-url");
        var altLang = document.body.getAttribute("data-alt-lang");

        localStorage.setItem("br-lang", next);
        if (altUrl && (!altLang || altLang === next)) {
          window.location.href = altUrl;
          return;
        }
        applyLanguage(next);
      });
    }

    var menuBtn = document.getElementById("br-menu-toggle");
    var navTabs = document.getElementById("br-nav-tabs");
    if (menuBtn && navTabs) {
      menuBtn.addEventListener("click", function () {
        var open = navTabs.classList.toggle("is-open");
        menuBtn.setAttribute("aria-expanded", String(open));
      });
    }

    // Highlight active tab based on current pathname (including -pt localized pages)
    var path = window.location.pathname.split("/").pop() || "index.html";
    var tabs = document.querySelectorAll("#br-nav-tabs .br-tab");
    tabs.forEach(function (tab) {
      var target = tab.getAttribute("data-tab-url");
      var key = tab.getAttribute("data-tab-key");
      var isMatch =
        target === path ||
        (path === "" && target === "index.html") ||
        (key === "resume" && path === "resume-pt.html") ||
        (key === "about" && path === "about-pt.html") ||
        (key === "projects" && path.indexOf("projects") === 0) ||
        (key === "posts" && (path.indexOf("posts") === 0 || path.indexOf("author-rodvieirasilva") === 0 || path.indexOf("archive") === 0));
      if (isMatch) {
        tab.classList.add("is-active");
      }
    });

    // Reveal on first hover/scroll (persists after mouse leave); click toggles hide/reveal anytime
    var aboutIdentity = document.querySelector(".br-about-identity");
    if (aboutIdentity) {
      var autoRevealed = false;
      var autoReveal = function () {
        if (autoRevealed) return;
        autoRevealed = true;
        aboutIdentity.classList.add("is-revealed");
      };

      aboutIdentity.addEventListener("mouseenter", autoReveal);
      window.addEventListener(
        "scroll",
        function () {
          if (window.scrollY > 24) {
            autoReveal();
          }
        },
        { passive: true }
      );
      if (window.scrollY > 24) {
        autoReveal();
      }

      var aboutAvatars = aboutIdentity.querySelector(".br-about-avatars");
      if (aboutAvatars) {
        aboutAvatars.addEventListener("click", function () {
          autoRevealed = true;
          aboutIdentity.classList.toggle("is-revealed");
        });
      }
    }

    // Home hero avatar: starts solid (opacity 1), reveals portrait behind robot ONLY on click
    var heroAvatarToggle = document.getElementById("br-hero-avatar-toggle");
    if (heroAvatarToggle) {
      heroAvatarToggle.addEventListener("click", function () {
        var next = heroAvatarToggle.classList.toggle("is-revealed");
        heroAvatarToggle.setAttribute("aria-pressed", String(next));
      });
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
