/* Routen.Topfahrt: Rechenlogik (Strecken, Zeiten, Reihenfolge). Strecken wie in 1.1, Aufenthalt neu nach Google. */
"use strict";
/* Kein voreingestelltes Zuhause, jeder legt seins selbst fest. */
var HOME_STD = null;
var HOME = { name: "Zuhause", short: "Zuhause", adresse: "", lat: 0, lon: 0 }; /* setStart in app.js fuellt es */
var startIsHome = true; /* Start ist das voreingestellte Zuhause, also echte Kilometer */
var startNr = 0;
var startIsCustom = false;
var customStartData = null;
function distFromStart(p) {
  if (startIsHome) return p.km;
  return Math.max(2, Math.round(havKm(HOME, p) * 1.3));
}
var ohneStart = false; /* noch kein Zuhause festgelegt und kein anderer Startpunkt gewaehlt */
function kmLabel(p) { return ohneStart ? "" : startIsHome ? p.km + " km" : "ca. " + distFromStart(p) + " km"; }

var byNr = {};
PARTNERS.forEach(function (p) { byNr[p.nr] = p; });

/* ---------- Aufenthaltsdauer nach Art des Ziels (Richtwerte) ---------- */
var OVERRIDE = {
  1: ["Erlebnisführung", 1],
  4: ["Erlebnismuseum", 2],
  9: ["Schifffahrt", 1.25],
  15: ["Stadtführung", 1.5],
  18: ["Industriekultur", 2],
  25: ["Brauerei-Besichtigung", 2],
  26: ["Industriepark", 2],
  29: ["Schifffahrt", 1.25],
  30: ["Stadtführung", 1.5],
  31: ["Schifffahrt", 1.25],
  39: ["Welterbe / Ausstellung", 2],
  43: ["Museum", 1.5],
  44: ["Großes Museum", 2],
  46: ["Schifffahrt", 1.25],
  51: ["Freizeitziel", 3],
  57: ["Museumseisenbahn", 2],
  64: ["Schifffahrt", 1.25],
  65: ["Museum", 1.5],
  68: ["Schifffahrt", 1.25],
  77: ["Stadtführung", 1.5],
  83: ["Schifffahrt", 1.25],
  86: ["Museum", 1.5],
  87: ["Historischer Schienenverkehr", 2],
  90: ["Schifffahrt", 1.25],
  91: ["Aussichtspunkt", 1.5],
  95: ["Schifffahrt", 1.25],
  98: ["Archäologischer Park", 3],
  99: ["Naturforum", 1.5]
};
function categorize(p) {
  if (OVERRIDE[p.nr]) return { label: OVERRIDE[p.nr][0], hours: OVERRIDE[p.nr][1] };
  var n = p.partner;
  if (/Stadtführung/.test(n)) return { label: "Stadtführung", hours: 1.5 };
  if (/Schifffahrt|Schiff|Flotte|Fahrgastschiff/.test(n)) return { label: "Schifffahrt", hours: 1.25 };
  if (/Zoo|Tierpark|Fossilium|Wildwald|TerraZoo/.test(n)) return { label: "Zoo / Tierpark", hours: 3 };
  if (/Therme|Erlebnisbad|Freizeitbad|Erlebnisbad|WESTFALENBAD|WANANAS|Copa Ca Backum|AQUApark|Atlantis|Solebad|Gesundheitspark/.test(n)) return { label: "Therme / Erlebnisbad", hours: 3.5 };
  if (/AquaFun|Freibad|Naturbad|Rheinbad|Aquarius/.test(n)) return { label: "Bad", hours: 3 };
  if (/höhle|bergwerk/i.test(n)) return { label: "Höhle / Bergwerk", hours: 1.5 };
  if (/Planetarium/.test(n)) return { label: "Planetarium", hours: 1.5 };
  if (/DASA|Bergbau-Museum|Ruhr Museum|Gasometer|Freilichtmuseum|Neanderthal Museum|Lehmbruck|Archäologie und Kultur|Eisenbahnmuseum/.test(n)) return { label: "Großes Museum", hours: 2 };
  if (/Lichtkunst|Visiodrom|Camera Obscura/.test(n)) return { label: "Ausstellung", hours: 1.5 };
  if (/park|Park/.test(n)) return { label: "Park / Garten", hours: 2 };
  if (/museum|Domschatz|Salzwelten|Ausstellung/i.test(n)) return { label: "Museum", hours: 1.5 };
  return { label: "Ausflugsziel", hours: 2 };
}
/* Grobe Gruppen fuer die Statistik der besuchten Ziele */
var GRUPPEN = [
  ["Museen & Ausstellungen", /museum(?!seisen)|ausstellung|archäolog|planetarium|galerie/i],
  ["Bäder & Thermen", /therme|\bbad\b/i],
  ["Schiff & Bahn", /schiff|eisenbahn|schienen/i],
  ["Natur, Parks & Tiere", /zoo|tierpark|garten|natur|höhle|aussicht|freizeitziel/i],
  ["Führungen & Industrie", /./]
];
function gruppe(p) {
  var art = p.cat === "Ausflugsziel" || p.cat === "Höhle / Bergwerk" ? p.partner : p.cat;
  return GRUPPEN.filter(function (g) { return g[1].test(art); })[0][0];
}
/* Mitte der Google-Spanne, ohne Angabe der Richtwert. Beides plus 10 Prozent, auf 5 Minuten gerundet. */
var AUFSCHLAG = 1.1;
PARTNERS.forEach(function (p) {
  var c = categorize(p), g = GOOGLE_ZEIT[p.nr];
  p.cat = c.label;
  p.google = g || null;
  p.web = INFO[p.nr][0];
  p.zeiten = INFO[p.nr][1];
  p.stay = Math.round((g ? (g[0] + g[1]) / 2 : c.hours * 60) * AUFSCHLAG / 5) * 5 / 60;
});
/* Woher die Zeit kommt, z. B. "Google: 45 Min. bis 3 Std." oder "Richtwert" */
function stayQuelle(p) {
  if (!p.google) return "Richtwert";
  var von = p.google[0], bis = fmtDur(p.google[1] / 60);
  if (!von) return "Google: bis zu " + bis;
  return "Google: " + (von === p.google[1] ? bis : fmtDur(von / 60) + " bis " + bis);
}

/* ---------- Geografie & Zeiten ---------- */
function havKm(a, b) {
  var R = 6371, dLat = (b.lat - a.lat) * Math.PI / 180, dLon = (b.lon - a.lon) * Math.PI / 180;
  var la1 = a.lat * Math.PI / 180, la2 = b.lat * Math.PI / 180;
  var h = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(la1) * Math.cos(la2) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  return 2 * R * Math.asin(Math.sqrt(h));
}
function legKm(from, to) {
  if (from === HOME) return startIsHome ? to.km : Math.max(2, Math.round(havKm(HOME, to) * 1.3));
  if (to === HOME) return startIsHome ? from.km : Math.max(2, Math.round(havKm(from, HOME) * 1.3));
  return Math.max(2, Math.round(havKm(from, to) * 1.3));
}
function legMin(km, isHomeLeg) {
  var speed = isHomeLeg ? 65 : 45;
  return Math.max(10, Math.round(km / speed * 60 / 5) * 5);
}
function fmtTime(min) {
  var h = Math.floor(min / 60) % 24, m = Math.round(min % 60);
  return (h < 10 ? "0" : "") + h + ":" + (m < 10 ? "0" : "") + m;
}
/* Uhrzeit mit Zusatz, wenn sie nach Mitternacht liegt */
function tagZusatz(min) {
  var d = Math.floor(min / 1440);
  return d < 1 ? "" : d === 1 ? "am nächsten Tag" : d + " Tage später";
}
function fmtUhr(min) { var z = tagZusatz(min); return fmtTime(min) + " Uhr" + (z ? " " + z : ""); }
function fmtDur(hours) {
  var mins = Math.round(hours * 60);
  if (mins < 60) return mins + " Min.";
  var h = Math.floor(mins / 60), m = mins % 60;
  return m === 0 ? h + " Std." : h + ":" + (m < 10 ? "0" : "") + m + " Std.";
}
function fmtMin(mins) {
  if (mins < 60) return mins + " Min.";
  var h = Math.floor(mins / 60), m = mins % 60;
  return m === 0 ? h + " Std." : h + " Std. " + m + " Min.";
}
function esc(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

/* Reihenfolge ohne Zickzack: immer zum nächsten Nachbarn ab Start */
function orderStops(nrs) {
  var pool = nrs.map(function (n) { return byNr[n]; }).filter(Boolean);
  var out = [], cur = HOME;
  while (pool.length) {
    var best = 0, bd = Infinity;
    pool.forEach(function (p, i) { var d = havKm(cur, p); if (d < bd) { bd = d; best = i; } });
    cur = pool.splice(best, 1)[0];
    out.push(cur);
  }
  return out;
}

function buildRoute(stops, startMin) {
  var pts = [HOME].concat(stops, [HOME]);
  var legs = [], totalKm = 0, driveMin = 0, stayMin = 0;
  for (var i = 0; i < pts.length - 1; i++) {
    var km = legKm(pts[i], pts[i + 1]);
    var mins = legMin(km, pts[i] === HOME || pts[i + 1] === HOME);
    legs.push({ from: pts[i], to: pts[i + 1], km: km, min: mins });
    totalKm += km; driveMin += mins;
  }
  stops.forEach(function (p) { stayMin += Math.round(p.stay * 60); });
  var t = startMin, timeline = [];
  legs.forEach(function (leg, i) {
    var arr = t + leg.min;
    if (leg.to === HOME) {
      timeline.push({ type: "home", time: arr, leg: leg });
    } else {
      var dep = arr + Math.round(leg.to.stay * 60);
      timeline.push({ type: "stop", time: arr, dep: dep, leg: leg, stop: leg.to });
      t = dep;
    }
    if (leg.to === HOME) t = arr;
  });
  return {
    stops: stops, legs: legs, totalKm: totalKm, driveMin: driveMin, stayMin: stayMin,
    startMin: startMin, returnMin: t, timeline: timeline, late: t > 19 * 60
  };
}

function mapsUrl(stops) {
  var origin = encodeURIComponent(HOME.adresse);
  var dest = encodeURIComponent(HOME.adresse);
  var wps = stops.map(function (p) { return encodeURIComponent(p.partner + ", " + p.adresse + " " + p.ort); }).join("|");
  return "https://www.google.com/maps/dir/?api=1&origin=" + origin + "&destination=" + dest + "&waypoints=" + wps + "&travelmode=driving";
}

var REGIONS = {
  nah: function (p) { return distFromStart(p) <= 70; },
  sauerland: function (p) { return ["Möhnesee","Arnsberg","Bestwig-Ramsbeck","Arnsberg-Vosswinkel","Winterberg","Sundern-Langscheid","Hemer","Iserlohn","Altena","Herscheid-Hüinghausen"].indexOf(p.ort) >= 0; },
  dortmund: function (p) { return ["Dortmund","Unna","Waltrop"].indexOf(p.ort) >= 0; },
  mitte: function (p) { return ["Herne","Recklinghausen","Herten","Bochum","Witten","Hagen","Wetter","Ennepetal","Hattingen","Gelsenkirchen"].indexOf(p.ort) >= 0; },
  west: function (p) { return ["Essen","Oberhausen","Duisburg","Mülheim an der Ruhr","Dorsten","Haltern am See","Haltern","Olfen"].indexOf(p.ort) >= 0; },
  niederrhein: function (p) { return ["Moers","Wesel","Rheinberg","Kamp-Lintfort","Xanten","Rees"].indexOf(p.ort) >= 0; },
  bergisch: function (p) { return ["Wuppertal","Solingen","Velbert","Mettmann","Ratingen","Bergisch Gladbach","Engelskirchen","Ennepetal"].indexOf(p.ort) >= 0; },
  muensterland: function (p) { return ["Borken","Gronau","Olfen"].indexOf(p.ort) >= 0; },
  alle: function () { return true; }
};
