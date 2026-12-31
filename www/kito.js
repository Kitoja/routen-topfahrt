/* Kito-Designsystem, Auszug fuer Routen.Topfahrt: die benutzten Symbole und die 15 Themen.
   Die Farben stehen in kito.css, hier nur die Werte fuer die Farbvorschau.
   "Smaragd Champagner" ist fuer andere Kito-Apps reserviert und fehlt darum. */
(function () {
  "use strict";
  var LINE = {
    "check": '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
    "chevron-down": '<path d="m6 9 6 6 6-6"/>',
    "alert": '<path d="M12 3.5 21 20H3z"/><path d="M12 9v4.5"/><path d="M12 17h.01"/>',
    "plus": '<path d="M12 5v14"/><path d="M5 12h14"/>',
    "close": '<path d="M6 6l12 12"/><path d="M18 6 6 18"/>',
    "pin": '<path d="M12 21s7-5.5 7-11a7 7 0 1 0-14 0c0 5.5 7 11 7 11Z"/><circle cx="12" cy="10" r="2.5"/>',
    "external": '<path d="M14 4h6v6"/><path d="m20 4-8 8"/><path d="M18 14v5a1.5 1.5 0 0 1-1.5 1.5H5A1.5 1.5 0 0 1 3.5 19V7.5A1.5 1.5 0 0 1 5 6h5"/>'
  };
  var SOLID = {
    "search": 'M15.5 14h-.79l-.28-.27C15.41 12.59 16 11.11 16 9.5 16 5.91 13.09 3 9.5 3S3 5.91 3 9.5 5.91 16 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z'
  };
  var THEMES = [
    { id: "gold", name: "Gold (Standard)", bg: "#0b0d10", accent: "#e8b34b", accent2: "#7fb4c7" },
    { id: "standard", name: "Standard", bg: "#0e1014", accent: "#ff7a59", accent2: "#e8623f" },
    { id: "orange", name: "Orange", bg: "#14100c", accent: "#ff9a3c", accent2: "#e8811f" },
    { id: "pink", name: "Pink", bg: "#140e12", accent: "#ff6fa5", accent2: "#e8558c" },
    { id: "lila", name: "Lila", bg: "#0f0d16", accent: "#b388ff", accent2: "#9569e8" },
    { id: "cyberpunk", name: "Cyberpunk", bg: "#080c16", accent: "#00f0ff", accent2: "#8a2be2" },
    { id: "dark-anime", name: "Dark Anime", bg: "#07060f", accent: "#22d3ee", accent2: "#a855f7" },
    { id: "dark-comic", name: "Dark Comic", bg: "#0b0c10", accent: "#e63946", accent2: "#3a4a6b" },
    { id: "mitternacht-blau", name: "Mitternacht Blau", bg: "#050b1a", accent: "#38bdf8", accent2: "#2563eb" },
    { id: "smaragd-nacht", name: "Smaragd Nacht", bg: "#04120c", accent: "#34d399", accent2: "#10b981" },
    { id: "crimson-dark", name: "Crimson Dark", bg: "#140508", accent: "#fb7185", accent2: "#e11d48" },
    { id: "bronze-clock", name: "Bronze Clock", bg: "#10151f", accent: "#c98a4b", accent2: "#a855f7" },
    { id: "amoled-schwarz", name: "AMOLED Schwarz", bg: "#000000", accent: "#a855f7", accent2: "#22d3ee" },
    { id: "violett-nebel", name: "Violett Nebel", bg: "#0d0618", accent: "#c084fc", accent2: "#7c3aed" },
    { id: "azabache", name: "Azabache", bg: "#0b0b0d", accent: "#e6291f", accent2: "#bfddf0" }
  ];

  function icon(name, cls) {
    var c = "k-icon" + (cls ? " " + cls : "");
    if (LINE[name]) return '<svg class="' + c + '" viewBox="0 0 24 24" aria-hidden="true">' + LINE[name] + "</svg>";
    if (SOLID[name]) return '<svg class="' + c + ' k-icon-solid" viewBox="0 0 24 24" aria-hidden="true"><path d="' + SOLID[name] + '"/></svg>';
    return "";
  }

  /* Ersetzt jedes <i data-icon="name"></i> durch das gezeichnete Symbol. */
  function icons(root) {
    (root || document).querySelectorAll("i[data-icon]").forEach(function (el) {
      el.outerHTML = icon(el.getAttribute("data-icon"), el.className);
    });
  }

  function setTheme(id) {
    if (!THEMES.some(function (t) { return t.id === id; })) id = "gold";
    document.documentElement.setAttribute("data-theme", id);
    return id;
  }

  window.Kito = { icon: icon, icons: icons, themes: THEMES, setTheme: setTheme };
})();
