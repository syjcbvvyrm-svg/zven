(function () {
  "use strict";

  var calme = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* Hauteur du bandeau */
  var bandeau = document.getElementById("bandeau");
  function hauteurBandeau() {
    if (bandeau) document.documentElement.style.setProperty("--bh", bandeau.offsetHeight + "px");
  }
  hauteurBandeau();
  window.addEventListener("resize", hauteurBandeau);

  /* Heure de Beaune */
  function maintenant() {
    try {
      var parts = new Intl.DateTimeFormat("en-GB", {
        timeZone: "Europe/Paris", weekday: "short", hour: "2-digit", minute: "2-digit", hour12: false
      }).formatToParts(new Date());
      var o = {};
      parts.forEach(function (p) { o[p.type] = p.value; });
      var jours = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
      return { j: jours[o.weekday], m: (parseInt(o.hour, 10) % 24) * 60 + parseInt(o.minute, 10) };
    } catch (e) {
      var d = new Date();
      return { j: d.getDay(), m: d.getHours() * 60 + d.getMinutes() };
    }
  }

  /* Ouvert tous les soirs de 18 h à 1 h, sauf le mercredi */
  var NOMS = ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"];
  function ouvreLe(j) { return j !== 3; }
  function etat() {
    var t = maintenant();
    var hier = (t.j + 6) % 7;
    if (t.m < 60 && ouvreLe(hier)) return { ouvert: true, titre: "Ouvert", detail: "jusqu’à\u00a01\u00a0h" };
    if (t.m >= 18 * 60 && ouvreLe(t.j)) return { ouvert: true, titre: "Ouvert", detail: "jusqu’à\u00a01\u00a0h" };
    if (ouvreLe(t.j)) return { ouvert: false, titre: "Ouvre aujourd’hui", detail: "à\u00a018\u00a0h" };
    var k = (t.j + 1) % 7;
    while (!ouvreLe(k)) k = (k + 1) % 7;
    return { ouvert: false, titre: "Repos le mercredi", detail: "rouvre " + NOMS[k] + "\u00a0à\u00a018\u00a0h" };
  }
  var pancarte = document.getElementById("pancarte");
  function majPancarte() {
    var e = etat();
    pancarte.classList.toggle("ouvert", e.ouvert);
    document.getElementById("etat").textContent = e.titre;
    document.getElementById("etat-detail").textContent = e.detail;
  }
  if (pancarte) { majPancarte(); setInterval(majPancarte, 60000); }

  /* Jour courant dans les horaires */
  var auj = maintenant().j;
  var ligne = document.querySelector('#jours li[data-j="' + auj + '"]');
  if (ligne) ligne.classList.add("auj");

  /* L'ardoise des vins et la carte de la Côte */
  var POINTS = {
    morey: [255, 33], volnay: [137, 110], puligny: [124, 128], santenay: [87, 139],
    rully: [118, 154], mercurey: [105, 165], givry: [124, 188], montagny: [105, 214]
  };
  var svg = document.querySelector(".cote");
  var entoure = document.getElementById("entoure");
  var trait = document.getElementById("trait-cote");
  var boutons = Array.prototype.slice.call(document.querySelectorAll(".vins__liste button"));
  var nom = document.getElementById("choix-nom");
  var prix = document.getElementById("choix-prix");
  var lieu = document.getElementById("choix-lieu");

  function eteindre() {
    svg.querySelectorAll(".allume").forEach(function (el) { el.classList.remove("allume"); });
    entoure.classList.remove("vu");
  }

  function choisir(b) {
    boutons.forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
    eteindre();
    var v = b.querySelector(".v");
    var p = b.querySelectorAll(".p");
    nom.textContent = v.textContent.replace(/\s+/g, " ").trim();
    var verre = p[0].classList.contains("p--vide") ? "" : "Le verre " + p[0].textContent + "\u00a0€";
    var bout = "La bouteille " + p[1].textContent + "\u00a0€";
    prix.textContent = verre ? verre + " · " + bout : bout;
    lieu.textContent = b.dataset.region || "";

    var l = b.dataset.lieu;
    if (POINTS[l]) {
      var g = svg.querySelector('.villages g[data-lieu="' + l + '"]');
      if (g) g.classList.add("allume");
      entoure.setAttribute("transform", "translate(" + POINTS[l][0] + " " + POINTS[l][1] + ") scale(.7)");
      void entoure.getBoundingClientRect();
      entoure.classList.add("vu");
    } else if (l === "bourgogne") {
      trait.classList.add("allume");
      svg.querySelectorAll(".villages g").forEach(function (g) { g.classList.add("allume"); });
    } else if (l === "rhone") {
      document.getElementById("f-sud").classList.add("allume");
      document.getElementById("t-sud").classList.add("allume");
    } else if (l === "champagne") {
      document.getElementById("f-nord").classList.add("allume");
      document.getElementById("t-nord").classList.add("allume");
    }
  }

  boutons.forEach(function (b) {
    b.setAttribute("aria-pressed", "false");
    b.addEventListener("click", function () { arreterDemo(); choisir(b); });
  });

  /* Petite démonstration au chargement : trois vins, puis la main au visiteur */
  var demo = [];
  function arreterDemo() { demo.forEach(clearTimeout); demo = []; }
  if (!calme && boutons.length) {
    [6, 1, 2].forEach(function (i, n) {
      demo.push(setTimeout(function () { choisir(boutons[i]); }, 1400 + n * 2200));
    });
  } else if (boutons.length) {
    choisir(boutons[6]);
  }

  /* Une seule barre d'appel à la fois sur téléphone */
  var barre = document.getElementById("barre");
  var cibles = ["actions-haut", "actions-bas"].map(function (id) { return document.getElementById(id); }).filter(Boolean);
  function majBarre() {
    if (!barre) return;
    var h = window.innerHeight;
    var vue = cibles.some(function (c) {
      var r = c.getBoundingClientRect();
      return r.bottom > 0 && r.top < h - 56;
    });
    barre.classList.toggle("cachee", vue);
  }
  majBarre();
  window.addEventListener("scroll", majBarre, { passive: true });
  window.addEventListener("resize", majBarre);
})();
