/* Routen.Topfahrt: Oberflaeche. Daten in daten.js, Rechenlogik in logik.js, Symbole und Themen in kito.js. */
(function () {
  "use strict";
  var MAX_STOPS = 8;
  function $(id) { return document.getElementById(id); }
  function load(key) { try { return localStorage.getItem(key) || ""; } catch (e) { return ""; } }
  function save(key, value) { try { localStorage.setItem(key, value); } catch (e) { /* ohne Speicher laeuft die App weiter */ } }

  var startSel = $("startTime"), startPlaceSel = $("startPlace"), pickSel = $("pickGoal"), genStartSel = $("genStart");
  for (var m = 0; m < 1440; m += 30) startSel.add(new Option(Math.floor(m / 60) + ":" + (m % 60 ? "30" : "00") + " Uhr", String(m), m === 540, m === 540));
  var zuhause = true, homeData = null; /* Start ist Zuhause; homeData: selbst festgelegtes Zuhause */
  var myStops = [];
  var genNrs = [];

  /* ---------- Besuchte Ziele: der freie Eintritt gilt einmal je Karte ----------
     Gemerkt wird Name und Ort statt der Nummer, damit die Haken eine geaenderte Partnerliste ueberstehen. */
  var besucht = {}, filter = "alle";
  function merkname(p) { return p.partner + "|" + p.ort; }
  function istBesucht(p) { return Object.prototype.hasOwnProperty.call(besucht, merkname(p)); }
  function istOffen(p) { return !istBesucht(p); }
  function heute() {
    var d = new Date(), zwei = function (n) { return (n < 10 ? "0" : "") + n; };
    return d.getFullYear() + "-" + zwei(d.getMonth() + 1) + "-" + zwei(d.getDate());
  }
  function besuchtKnopf(p) {
    return '<button class="besucht" type="button" data-besucht="' + p.nr + '" aria-pressed="' + istBesucht(p) + '" aria-label="Besucht: ' + esc(p.partner) + '"><span class="kasten">' + Kito.icon("check") + "</span>Besucht</button>";
  }
  function setBesucht(neu) {
    besucht = neu;
    save("wtgBesucht", JSON.stringify(besucht));
    refreshAll();
  }
  document.addEventListener("click", function (e) {
    var b = e.target.closest("button[data-besucht]"); if (!b) return;
    var p = byNr[parseInt(b.getAttribute("data-besucht"), 10)], vorher = besucht, neu = Object.assign({}, besucht), weg = istBesucht(p);
    var bereich = b.closest("section").id;
    if (weg) delete neu[merkname(p)]; else neu[merkname(p)] = heute();
    setBesucht(neu);
    var ziel = document.querySelector("#" + bereich + ' [data-besucht="' + p.nr + '"]') || document.querySelector('#goalFilter [aria-pressed="true"]');
    if (ziel) ziel.focus({ preventScroll: true });
    toast((weg ? "Haken entfernt: " : "Besucht: ") + p.partner + ".", "Rückgängig", function () { setBesucht(vorher); });
  });

  function renderStat() {
    var alle = PARTNERS.length, da = PARTNERS.filter(istBesucht), n = da.length;
    var balken = function (teil, ganz) { return '<span class="balken" aria-hidden="true"><i style="width:' + (ganz ? teil / ganz * 100 : 0) + '%"></i></span>'; };
    var orte = da.map(function (p) { return p.ort; }).filter(function (o, i, a) { return a.indexOf(o) === i; }).length;
    $("statZahl").innerHTML = n + " <small>von " + alle + " besucht</small>";
    $("statBalken").innerHTML = balken(n, alle);
    $("statFakten").innerHTML = n ? "<span><b>" + (alle - n) + "</b> noch offen</span><span><b>" + orte + "</b> " + (orte === 1 ? "Ort" : "Orte") + "</span><span><b>" + Math.round(n / alle * 100) + " %</b> geschafft</span>"
      : "<span>Tippe bei einem Ziel auf „Besucht“. Dann kommt es in den Vorschlägen nicht mehr vor.</span>";
    $("statMehr").hidden = !n;
    $("statArt").innerHTML = GRUPPEN.map(function (g) {
      var ziele = PARTNERS.filter(function (p) { return gruppe(p) === g[0]; }), t = ziele.filter(istBesucht).length;
      return "<li><span>" + esc(g[0]) + "</span><b>" + t + " von " + ziele.length + "</b>" + balken(t, ziele.length) + "</li>";
    }).join("");
    $("statZuletzt").innerHTML = da.slice().reverse().sort(function (a, b) {
      var x = besucht[merkname(a)], y = besucht[merkname(b)]; return x < y ? 1 : x > y ? -1 : 0;
    }).slice(0, 5).map(function (p) {
      return "<li><span>" + esc(p.partner) + "</span><b>" + besucht[merkname(p)].split("-").reverse().join(".") + "</b></li>";
    }).join("");
    [["alle", "Alle", alle], ["offen", "Offen", alle - n], ["besucht", "Besucht", n]].forEach(function (f) {
      var b = document.querySelector('#goalFilter [data-filter="' + f[0] + '"]');
      b.textContent = f[1] + " " + f[2];
      b.setAttribute("aria-pressed", f[0] === filter ? "true" : "false");
    });
    $("ausgelassen").textContent = n ? (n === 1 ? "Ein besuchtes Ziel ist" : n + " besuchte Ziele sind") + " schon ausgelassen." : "";
    $("resetInfo").textContent = n ? n + " von " + alle + " Zielen sind abgehakt. Mit einer neuen Karte kannst du wieder überall einmal frei hinein, dann lösch hier alle Haken." : "Noch kein Ziel abgehakt. Haken setzt du unter „Ziele“ oder im Zeitplan deiner Route.";
    $("resetBtn").hidden = !n;
    $("resetFrage").hidden = true;
  }
  $("goalFilter").addEventListener("click", function (e) {
    var b = e.target.closest("button[data-filter]"); if (!b) return;
    filter = b.getAttribute("data-filter");
    renderStat();
    renderGoals();
  });
  $("resetBtn").addEventListener("click", function () { $("resetBtn").hidden = true; $("resetFrage").hidden = false; $("resetNein").focus({ preventScroll: true }); });
  $("resetNein").addEventListener("click", function () { renderStat(); $("resetBtn").focus({ preventScroll: true }); });
  $("resetJa").addEventListener("click", function () {
    var vorher = besucht;
    setBesucht({});
    toast("Alle Haken gelöscht.", "Rückgängig", function () { setBesucht(vorher); });
  });

  /* ---------- Ansichten (Tab-Leiste, Zurueck-Taste ueber den Verlauf) ---------- */
  var VIEWS = ["route", "vorschlaege", "ziele", "einstellungen"];
  function showView() {
    var name = location.hash.slice(1);
    if (VIEWS.indexOf(name) < 0) name = "route";
    VIEWS.forEach(function (v) { $("view-" + v).hidden = v !== name; });
    document.querySelectorAll("#tabbar a").forEach(function (a) {
      if (a.getAttribute("href") === "#" + name) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    });
    window.scrollTo(0, 0);
  }
  window.addEventListener("hashchange", showView);

  /* ---------- Hinweis unten ---------- */
  var toastTimer = null;
  function toast(msg, action, fn) {
    var el = $("toast");
    el.innerHTML = '<span class="k-toast-text">' + esc(msg) + "</span>" + (action ? '<button type="button">' + esc(action) + "</button>" : "");
    if (action) el.querySelector("button").addEventListener("click", function () { el.hidden = true; fn(); });
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.hidden = true; }, action ? 6000 : 2600);
  }

  /* ---------- Karte mit Zeitplan ---------- */
  function zeitenText(p) { return "Öffnungszeiten" + (INFO[p.nr][2] ? " laut Google: " : ": ") + p.zeiten; }
  function webLink(p) {
    return '<a class="web-link" target="_blank" rel="noopener" href="' + esc(p.web) + '" aria-label="Webseite ' + esc(p.partner) + '">' + Kito.icon("external") + "Webseite</a>";
  }
  function planHtml(route, haken) {
    var html = '<ol class="plan"><li><span class="zeit">' + fmtTime(route.startMin) + " Uhr</span> Abfahrt " + (zuhause ? "von Zuhause" : "in " + esc(HOME.short)) + "</li>";
    route.timeline.forEach(function (ev) {
      var fahrt = '<div class="k-caption fahrt">ca. ' + ev.leg.km + " km · ca. " + fmtMin(ev.leg.min) + " Fahrt</div>";
      if (ev.type === "stop") {
        html += '<li class="stop">' + fahrt
          + '<div><span class="zeit">' + fmtTime(ev.time) + "–" + fmtUhr(ev.dep) + "</span> " + esc(ev.stop.partner) + "</div>"
          + '<div class="k-caption">' + esc(ev.stop.ort) + " · " + esc(ev.stop.adresse) + "</div>"
          + '<div class="k-caption">' + esc(ev.stop.cat) + ", Aufenthalt ca. " + fmtDur(ev.stop.stay) + " (" + stayQuelle(ev.stop) + ")</div>"
          + '<div class="k-caption">' + esc(zeitenText(ev.stop)) + '</div><div class="knopfreihe">' + webLink(ev.stop) + (haken ? besuchtKnopf(ev.stop) : "") + "</div></li>";
      } else {
        html += "<li>" + fahrt + '<span class="zeit' + (route.late ? " spaet" : "") + '">' + fmtUhr(ev.time) + "</span> zurück " + (zuhause ? "zu Hause" : "in " + esc(HOME.short)) + "</li>";
      }
    });
    return html + "</ol>";
  }

  /* opts.take: Nummern fuer "Uebernehmen"; opts.haken: Knopf "Besucht" je Stopp; opts.fold: Zeitplan eingeklappt; opts.primary: Maps als Hauptknopf */
  function routeCard(title, route, opts) {
    var n = route.stops.length;
    var maps = '<a class="k-btn' + (opts.primary ? " k-btn-primary" : "") + '" target="_blank" rel="noopener" href="' + esc(mapsUrl(route.stops)) + '">'
      + Kito.icon("external") + (opts.primary ? "In Google Maps öffnen" : "Google Maps") + "</a>";
    return '<article class="k-card tag' + (route.late ? " spaet" : "") + '"><h3 class="k-title">' + esc(title) + "</h3>"
      + '<p class="tag-zahl"><small>Zurück um</small>' + fmtTime(route.returnMin) + " Uhr" + (tagZusatz(route.returnMin) ? " <small>" + tagZusatz(route.returnMin) + "</small>" : "") + "</p>"
      + '<p class="fakten"><span><b>' + n + "</b> " + (n === 1 ? "Stopp" : "Stopps") + "</span><span><b>ca. " + route.totalKm + " km</b></span>"
      + "<span>Fahrt <b>" + fmtMin(route.driveMin) + "</b></span><span>Aufenthalt <b>" + fmtMin(route.stayMin) + "</b></span></p>"
      + (opts.fold ? "<details><summary>Zeitplan ansehen" + Kito.icon("chevron-down", "auf") + "</summary>" + planHtml(route, opts.haken) + "</details>" : planHtml(route, opts.haken))
      + '<div class="zeile">' + (opts.take ? '<button class="k-btn take-route" type="button" data-nrs="' + opts.take.join(",") + '">Übernehmen</button>' : "") + maps + "</div>"
      + "</article>";
  }

  function startMin() { return parseInt(startSel.value, 10); }

  /* ---------- Eigene Route ---------- */
  function cleanStops(list) {
    var out = [];
    (Array.isArray(list) ? list : []).forEach(function (n) {
      if (typeof n === "number" && byNr[n] && n !== startNr && out.indexOf(n) < 0 && out.length < MAX_STOPS) out.push(n);
    });
    return out;
  }

  function renderMyRoute() {
    save("wtgMyStops", JSON.stringify(myStops));
    var last = myStops.length - 1;
    $("myCount").textContent = myStops.length ? myStops.length + " von " + MAX_STOPS : "";
    $("myActions").hidden = !myStops.length;
    $("optBtn").hidden = myStops.length < 2;
    $("add-box").hidden = myStops.length >= MAX_STOPS;
    $("myStops").innerHTML = myStops.map(function (nr, i) {
      var p = byNr[nr], name = esc(p.partner);
      function btn(act, cls, icon, label, off) {
        return '<button class="k-iconbtn ' + cls + '" type="button" data-act="' + act + '" data-i="' + i + '" aria-label="' + name + " " + label + '"' + (off ? " disabled" : "") + ">" + Kito.icon(icon) + "</button>";
      }
      return '<li class="k-item stopp"><span class="stopp-nr">' + (i + 1) + '</span><div class="k-item-main"><p class="k-title">' + name + "</p>"
        + '<p class="k-caption">' + esc(p.ort) + (ohneStart ? "" : " · " + kmLabel(p)) + " · ca. " + fmtDur(p.stay) + "</p></div>"
        + '<div class="stopp-knoepfe">' + btn("up", "hoch", "chevron-down", "nach oben", i === 0) + btn("down", "runter", "chevron-down", "nach unten", i === last)
        + btn("del", "weg", "close", "entfernen") + "</div></li>";
    }).join("");
    $("myResult").innerHTML = ohneStart ? "" : myStops.length
      ? routeCard("Dein Tag", buildRoute(myStops.map(function (nr) { return byNr[nr]; }), startMin()), { primary: true, haken: true })
      : '<div class="k-empty"><span class="k-well">' + Kito.icon("pin") + "</span><p>Noch keine Ziele. Füge oben eins hinzu oder übernimm einen fertigen Vorschlag.</p>"
        + '<a class="k-btn" href="#vorschlaege">Vorschläge ansehen</a></div>';
    markGoals();
  }

  function addToMyRoute(nr) {
    if (!byNr[nr]) return;
    if (nr === startNr) { toast("Das ist dein Startpunkt."); return; }
    if (myStops.indexOf(nr) >= 0) { toast("Schon in deiner Route: " + byNr[nr].partner + "."); return; }
    if (myStops.length >= MAX_STOPS) { toast("Mehr als " + MAX_STOPS + " Stopps passen nicht in einen Tag."); return; }
    myStops.push(nr);
    renderMyRoute();
    toast("Hinzugefügt: " + byNr[nr].partner + ".");
  }

  /* Ersetzt die Route; die vorige laesst sich ueber den Hinweis zurueckholen. */
  function replaceRoute(nrs, msg) {
    var before = myStops;
    myStops = cleanStops(nrs);
    renderMyRoute();
    if (before.length) toast(msg, "Rückgängig", function () { myStops = cleanStops(before); renderMyRoute(); });
    else toast(msg);
  }

  /* Kuerzeste Rundtour: probiert alle Reihenfolgen, bricht aussichtslose frueh ab (hoechstens 8 Stopps). */
  function shortestOrder(nrs) {
    var stops = nrs.map(function (n) { return byNr[n]; }), best = Infinity, order = nrs;
    (function walk(cur, rest, km, path) {
      if (km >= best) return;
      if (!rest.length) {
        var total = km + legKm(cur, HOME);
        if (total < best) { best = total; order = path; }
        return;
      }
      rest.forEach(function (p) {
        walk(p, rest.filter(function (q) { return q !== p; }), km + legKm(cur, p), path.concat(p.nr));
      });
    })(HOME, stops, 0, []);
    return order;
  }

  $("addPick").addEventListener("click", function () { addToMyRoute(parseInt(pickSel.value, 10)); });
  $("myStops").addEventListener("click", function (e) {
    var b = e.target.closest("button[data-act]"); if (!b) return;
    var i = parseInt(b.getAttribute("data-i"), 10), act = b.getAttribute("data-act"), to = act === "up" ? i - 1 : i + 1;
    if (act === "del") {
      var gone = byNr[myStops[i]].partner;
      replaceRoute(myStops.filter(function (n, k) { return k !== i; }), "Entfernt: " + gone + ".");
      return;
    }
    if (to < 0 || to >= myStops.length) return;
    var x = myStops[i]; myStops[i] = myStops[to]; myStops[to] = x;
    renderMyRoute();
    /* Fokus wandert mit dem Ziel, damit man mehrmals hintereinander tippen kann */
    var next = document.querySelector('#myStops [data-act="' + act + '"][data-i="' + to + '"]:not(:disabled)') || document.querySelector('#myStops [data-i="' + to + '"]:not(:disabled)');
    if (next) next.focus({ preventScroll: true });
  });
  $("optBtn").addEventListener("click", function () {
    var start = startMin(), km = function (nrs) { return buildRoute(nrs.map(function (n) { return byNr[n]; }), start).totalKm; };
    var order = shortestOrder(myStops), less = km(myStops) - km(order);
    if (less <= 0) { toast("Kürzer geht es nicht, die Reihenfolge passt schon."); return; }
    replaceRoute(order, "Reihenfolge geändert, ca. " + less + " km weniger.");
  });
  $("clearBtn").addEventListener("click", function () { replaceRoute([], "Route geleert."); });
  document.addEventListener("click", function (e) {
    var b = e.target.closest(".take-route"); if (!b) return;
    replaceRoute(b.getAttribute("data-nrs").split(",").map(Number), "Vorschlag übernommen.");
    location.hash = "#route";
  });

  /* ---------- Vorschlaege ---------- */
  function renderCurated() {
    $("routeGrid").innerHTML = ohneStart ? "" : CURATED.map(function (r) {
      var offen = r[1].filter(function (n) { return istOffen(byNr[n]); });
      var stops = orderStops(offen.filter(function (n) { return n !== startNr; }));
      if (!stops.length) return "";
      /* Der fertige Titel nennt auch Besuchtes, dann lieber die uebrigen Ziele */
      return routeCard(offen.length === r[1].length ? r[0] : stops.map(function (p) { return p.partner; }).join(" & "), buildRoute(stops, startMin()), { fold: true, take: stops.map(function (p) { return p.nr; }) });
    }).join("") || '<div class="k-empty"><span class="k-well">' + Kito.icon("check") + "</span><p>In allen fertigen Tagesrouten warst du schon.</p></div>";
  }

  /* Naechstes Ziel anhaengen, bis Strecke, Stopps oder die gewaehlte Rueckkehrzeit erreicht sind */
  function generate() {
    var maxKm = parseInt($("genMaxKm").value, 10), maxStops = parseInt($("genMaxStops").value, 10), back = parseInt($("genBack").value, 10), start = startMin();
    var gegend = PARTNERS.filter(REGIONS[$("genRegion").value]).filter(function (p) { return p.nr !== startNr; }), pool = gegend.filter(istOffen);
    var seed = genStartSel.value ? byNr[parseInt(genStartSel.value, 10)]
      : pool.slice().sort(function (a, b) { return distFromStart(a) - distFromStart(b); })[0];
    if (!seed) {
      genNrs = [];
      $("genResult").innerHTML = '<div class="k-notice">' + Kito.icon("alert") + "<span>" + (gegend.length ? "In dieser Gegend hast du schon alles besucht." : "In dieser Gegend gibt es ab deinem Startpunkt kein Ziel.") + " Wähle eine andere Gegend.</span></div>";
      return;
    }
    var stops = [seed], cur = seed;
    var rest = pool.filter(function (p) { return p !== seed; });
    while (stops.length < maxStops && rest.length) {
      rest.sort(function (a, b) { return havKm(cur, a) - havKm(cur, b); });
      var trial = buildRoute(stops.concat([rest[0]]), start);
      if (trial.totalKm > maxKm || trial.returnMin > back) break;
      cur = rest.shift();
      stops.push(cur);
    }
    var route = buildRoute(stops, start);
    genNrs = stops.map(function (p) { return p.nr; });
    var orte = stops.map(function (p) { return p.ort; }).filter(function (v, i, a) { return a.indexOf(v) === i; }).join(" · ");
    $("genResult").innerHTML = (route.totalKm > maxKm
      ? '<div class="k-notice k-notice-warn">' + Kito.icon("alert") + "<span>Schon das erste Ziel liegt über deinem Streckenlimit. Die Route wird trotzdem gezeigt.</span></div>" : "")
      + routeCard("Vorschlag: " + orte, route, { take: genNrs });
  }
  $("genBtn").addEventListener("click", generate);

  /* ---------- Auswahllisten ---------- */
  function fillGoals(sel, first, label) {
    var cur = sel.value;
    sel.innerHTML = first + PARTNERS.filter(function (p) { return p.nr !== startNr && istOffen(p); }).map(function (p) {
      return '<option value="' + p.nr + '">' + esc(label(p)) + "</option>";
    }).join("");
    if (cur && sel.querySelector('option[value="' + cur + '"]')) sel.value = cur;
  }

  /* ---------- Alle Ziele ---------- */
  function renderGoals() {
    var f = $("goalSearch").value.trim().toLowerCase();
    var list = PARTNERS.filter(function (p) {
      if (filter !== "alle" && istBesucht(p) !== (filter === "besucht")) return false;
      return !f || p.partner.toLowerCase().indexOf(f) >= 0 || p.ort.toLowerCase().indexOf(f) >= 0;
    });
    if (!ohneStart) list.sort(function (a, b) { return distFromStart(a) - distFromStart(b); });
    var treffer = list.length + (f ? " Treffer" : list.length === 1 ? " Ziel" : " Ziele"), eng = f || filter !== "alle";
    $("goalInfo").textContent = ohneStart ? (eng ? treffer : "Nach Ort sortiert. Kilometer siehst du, sobald dein Zuhause festgelegt ist.") : eng ? treffer + ", nach Entfernung ab " + HOME.short
      : "Nach Entfernung ab " + HOME.short + ", mit ungefährem Aufenthalt";
    $("goalList").innerHTML = list.length ? list.map(function (p) {
      return '<li class="k-item ziel' + (istBesucht(p) ? " war-da" : "") + '"><div class="k-item-main"><p class="k-title">' + esc(p.partner) + "</p>"
        + '<p class="k-caption">' + esc(p.ort) + " · " + esc(p.adresse) + "</p>"
        + '<p class="k-caption">Aufenthalt: ' + stayQuelle(p) + "</p>"
        + '<p class="k-caption">' + esc(zeitenText(p)) + '</p><div class="knopfreihe">' + webLink(p) + besuchtKnopf(p) + "</div></div>"
        + '<div class="k-item-end"><b>' + kmLabel(p) + "</b>ca. " + fmtDur(p.stay) + "</div>"
        + '<button class="k-iconbtn" type="button" data-add="' + p.nr + '"></button></li>';
    }).join("") : '<li class="k-empty"><p>' + (f ? "Kein Ziel gefunden. Prüfe die Schreibweise oder suche nach dem Ort." : filter === "besucht" ? "Noch nichts abgehakt. Tippe bei einem Ziel auf „Besucht“." : "Du hast alle Ziele besucht.") + "</p></li>";
    markGoals();
  }
  /* Haken statt Plus bei Zielen, die schon in der Route sind. Besuchte lassen sich nicht mehr hinzufuegen, nur noch herausnehmen. */
  function markGoals() {
    document.querySelectorAll("#goalList [data-add]").forEach(function (b) {
      var nr = parseInt(b.getAttribute("data-add"), 10), on = myStops.indexOf(nr) >= 0, zu = !on && istBesucht(byNr[nr]);
      b.disabled = zu;
      b.setAttribute("aria-pressed", on ? "true" : "false");
      b.setAttribute("aria-label", byNr[nr].partner + (zu ? " schon besucht" : " in eigene Route"));
      b.innerHTML = Kito.icon(on ? "check" : "plus");
    });
  }
  $("goalSearch").addEventListener("input", renderGoals);
  $("goalList").addEventListener("click", function (e) {
    var b = e.target.closest("button[data-add]"); if (!b) return;
    var nr = parseInt(b.getAttribute("data-add"), 10);
    if (myStops.indexOf(nr) >= 0) replaceRoute(myStops.filter(function (n) { return n !== nr; }), "Entfernt: " + byNr[nr].partner + ".");
    else addToMyRoute(nr);
  });

  /* ---------- Startpunkt ---------- */
  startPlaceSel.insertAdjacentHTML("beforeend", PARTNERS.map(function (p) {
    return '<option value="' + p.nr + '">' + esc(p.partner + " (" + p.ort + ")") + "</option>";
  }).join(""));

  function updateStartLine() {
    $("start-line").textContent = ohneStart ? "Noch kein Zuhause festgelegt" : "Ab " + HOME.short + ", " + startSel.options[startSel.selectedIndex].text;
  }
  function zielLabel(p) { return p.partner + " (" + p.ort + (ohneStart ? "" : ", " + kmLabel(p)) + ")"; }
  function refreshAll() {
    document.body.classList.toggle("ohne-start", ohneStart);
    updateStartLine();
    renderStat();
    document.querySelectorAll(".start-short").forEach(function (el) { el.textContent = HOME.short; });
    fillGoals(genStartSel, '<option value="">Automatisch wählen</option>', zielLabel);
    fillGoals(pickSel, "", zielLabel);
    renderCurated();
    renderMyRoute();
    renderGoals();
    if (ohneStart) { genNrs = []; $("genResult").innerHTML = ""; }
    if (genNrs.length) generate();
  }

  function showCustomOption() {
    var o = $("customStartOption");
    o.hidden = !customStartData;
    if (customStartData) o.textContent = "Eigene Adresse: " + customStartData.adresse;
  }

  function setStart(value, silent) {
    if (value === "__custom") { if (customStartData) setCustomStart(customStartData, silent); return; }
    var p = byNr[parseInt(value, 10)];
    startIsCustom = false;
    zuhause = !p;
    ohneStart = !p && !homeData && !HOME_STD;
    startIsHome = !p && !homeData && !!HOME_STD; /* echte Kilometer gibt es nur fuer die Voreinstellung */
    startNr = p ? p.nr : 0;
    if (p) {
      HOME.name = p.partner + " (" + p.ort + ")"; HOME.short = p.ort;
      HOME.adresse = p.partner + ", " + p.adresse + " " + p.ort; HOME.lat = p.lat; HOME.lon = p.lon;
      myStops = myStops.filter(function (n) { return n !== p.nr; });
    } else {
      var h = homeData || HOME_STD || { adresse: "", lat: 0, lon: 0 };
      HOME.name = HOME.short = "Zuhause"; HOME.adresse = h.adresse; HOME.lat = h.lat; HOME.lon = h.lon;
    }
    showCustomOption();
    startPlaceSel.value = p ? String(p.nr) : "";
    save("wtgStartNr", p ? String(p.nr) : "");
    save("wtgStartType", p ? "partner" : "home");
    refreshAll();
    if (!silent) toast(p ? "Alle Routen starten jetzt in " + HOME.short + "." : ohneStart ? "Leg zuerst dein Zuhause in den Einstellungen fest." : "Alle Routen starten jetzt von Zuhause.");
  }

  function setCustomStart(data, silent) {
    customStartData = data;
    startIsCustom = true; startIsHome = false; ohneStart = false; zuhause = false; startNr = -1;
    HOME.name = data.adresse; HOME.short = data.short || data.adresse; HOME.adresse = data.adresse; HOME.lat = data.lat; HOME.lon = data.lon;
    showCustomOption();
    startPlaceSel.value = "__custom";
    $("customAddrInput").value = data.adresse;
    save("wtgStartType", "custom");
    save("wtgStartNr", "");
    save("wtgCustomStart", JSON.stringify(data));
    refreshAll();
    if (!silent) toast("Alle Routen starten jetzt in " + HOME.short + ".");
  }
  startPlaceSel.addEventListener("change", function () { setStart(startPlaceSel.value); });
  startSel.addEventListener("change", function () { save("wtgStartTime", startSel.value); refreshAll(); });

  /* ---------- Adresse suchen (OpenStreetMap / Nominatim), fuer Startadresse und Zuhause ---------- */
  function adressFeld(input, btn, status, bleibt, fertig) {
    function melde(msg, cls) {
      status.textContent = msg;
      status.className = "addr-status" + (cls ? " " + cls : "");
      if (cls === "err") input.setAttribute("aria-invalid", "true");
      else input.removeAttribute("aria-invalid");
    }
    function suche() {
      var q = input.value.trim();
      if (!q) { melde("Gib zuerst eine Adresse ein: Straße, Hausnummer, PLZ und Ort.", "err"); input.focus(); return; }
      btn.disabled = true;
      melde("Adresse wird gesucht …");
      fetch("https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&addressdetails=1&q=" + encodeURIComponent(q), { headers: { "Accept": "application/json" } }).then(function (r) {
        if (!r.ok) throw new Error("http " + r.status);
        return r.json();
      }).then(function (results) {
        btn.disabled = false;
        var res = results && results[0], lat = res ? parseFloat(res.lat) : NaN, lon = res ? parseFloat(res.lon) : NaN;
        if (!isFinite(lat) || !isFinite(lon)) { melde("Adresse nicht gefunden. Prüfe die Schreibweise." + bleibt(), "err"); return; }
        var a = res.address || {};
        melde(fertig({ adresse: q, lat: lat, lon: lon, short: a.city || a.town || a.village || a.municipality || q.split(",")[0].trim() || q, display: res.display_name || q }), "ok");
      }).catch(function () {
        btn.disabled = false;
        melde("OpenStreetMap ist gerade nicht erreichbar. Prüfe die Internetverbindung." + bleibt(), "err");
      });
    }
    btn.addEventListener("click", suche);
    input.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); suche(); } });
    return melde;
  }
  adressFeld($("customAddrInput"), $("customAddrBtn"), $("customAddrStatus"), function () { return ohneStart ? "" : " Dein bisheriger Startpunkt bleibt."; }, function (data) {
    setCustomStart(data);
    return "Startpunkt übernommen. Kilometer sind jetzt ca.-Werte.";
  });

  /* ---------- Zuhause festlegen ---------- */
  function showHome() {
    var h = homeData || HOME_STD;
    $("homeNow").textContent = !h ? "Noch kein Zuhause festgelegt." : "Dein Zuhause: " + h.adresse + (homeData ? "" : " (voreingestellt)");
    $("homeReset").hidden = !homeData;
  }
  function setHome(data) {
    homeData = data;
    save("wtgHome", data ? JSON.stringify(data) : "");
    showHome();
    if (zuhause) setStart("", true);
  }
  var meldeHome = adressFeld($("homeInput"), $("homeBtn"), $("homeStatus"), function () { return homeData || HOME_STD ? " Dein bisheriges Zuhause bleibt." : ""; }, function (data) {
    setHome(data);
    return zuhause ? "Zuhause gespeichert. Kilometer ab dort sind ca.-Werte." : "Zuhause gespeichert. Dein Startpunkt ist gerade " + HOME.short + ".";
  });
  $("homeResetBtn").addEventListener("click", function () {
    setHome(null);
    $("homeInput").value = "";
    meldeHome(HOME_STD ? "Voreinstellung wiederhergestellt." : "Zuhause gelöscht.", "ok");
    $("homeInput").focus({ preventScroll: true });
  });

  /* ---------- Design ---------- */
  function renderThemes() {
    var active = document.documentElement.getAttribute("data-theme") || "gold";
    $("theme-list").innerHTML = Kito.themes.map(function (t) {
      var on = t.id === active;
      return '<button class="k-theme" type="button" data-id="' + t.id + '" aria-pressed="' + on + '"><span class="k-theme-swatch" style="background:' + t.bg + ";--s1:" + t.accent + ";--s2:" + t.accent2 + '"></span><span>' + esc(t.name) + "</span>" + (on ? Kito.icon("check") : "") + "</button>";
    }).join("");
  }
  $("theme-list").addEventListener("click", function (e) {
    var b = e.target.closest("button[data-id]"); if (!b) return;
    var id = Kito.setTheme(b.getAttribute("data-id"));
    save("kitoroute-theme", id);
    renderThemes();
    $("theme-list").querySelector('[data-id="' + id + '"]').focus({ preventScroll: true });
  });

  /* ---------- Start: Gespeichertes laden (Schluessel rtcStart... wie in 1.1) ---------- */
  function parse(text) { try { return JSON.parse(text); } catch (e) { return null; } }
  var savedTime = load("wtgStartTime"), custom = parse(load("wtgCustomStart"));
  if (savedTime && startSel.querySelector('option[value="' + parseInt(savedTime, 10) + '"]')) startSel.value = String(parseInt(savedTime, 10));
  function gueltig(d) { return d && typeof d.lat === "number" && typeof d.lon === "number" && d.adresse; }
  var eigenes = parse(load("wtgHome"));
  if (gueltig(eigenes)) { homeData = eigenes; $("homeInput").value = eigenes.adresse; }
  showHome();
  if (gueltig(custom)) {
    customStartData = custom;
    $("customAddrInput").value = custom.adresse;
  }
  var haken = parse(load("wtgBesucht"));
  if (haken && typeof haken === "object") Object.keys(haken).forEach(function (k) { if (/^\d{4}-\d\d-\d\d$/.test(haken[k])) besucht[k] = haken[k]; });
  myStops = cleanStops(parse(load("wtgMyStops")));
  if (load("wtgStartType") === "custom" && customStartData) setCustomStart(customStartData, true);
  else setStart(load("wtgStartNr"), true);
  renderThemes();
  showView();
})();
