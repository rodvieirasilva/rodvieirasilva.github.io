(function () {
  "use strict";

  function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("br-theme", theme);
    localStorage.setItem("picoPreferredColorScheme", theme);
    var icon = document.querySelector(".br-theme-icon");
    if (icon) {
      icon.textContent = theme === "dark" ? "☾" : "☀";
    }
  }

  function init() {
    var current = localStorage.getItem("br-theme") || "dark";
    applyTheme(current);

    var themeBtn = document.getElementById("br-theme-toggle");
    if (themeBtn) {
      themeBtn.addEventListener("click", function () {
        var next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
        applyTheme(next);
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

    // Highlight active tab based on current pathname
    var path = window.location.pathname.split("/").pop() || "index.html";
    var tabs = document.querySelectorAll("#br-nav-tabs .br-tab");
    tabs.forEach(function (tab) {
      var target = tab.getAttribute("data-tab-url");
      if (target === path || (path === "" && target === "index.html")) {
        tab.classList.add("is-active");
      }
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
