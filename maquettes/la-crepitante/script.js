/* La Crêpitante — maquette Zven */
(function () {
  "use strict";

  var calme = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* Hauteur du bandeau (pour les éléments collants) */
  var bandeau = document.getElementById("bandeau");
  function majBandeau() {
    document.documentElement.style.setProperty("--bandeau", bandeau.offsetHeight + "px");
  }
  majBandeau();
  window.addEventListener("resize", majBandeau);

  /* Horaires du site eatbu, en minutes depuis minuit (0 = dimanche).
     precis = false : la carte PDF donne une autre heure de fin,
     on n'affiche donc pas d'heure de fermeture. */
  var H = {
    0: [], 1: [], 2: [],
    3: [{ o: 705, f: 795, precis: false }, { o: 1140, f: 1260, precis: true }],
    4: [{ o: 1140, f: 1260, precis: true }],
    5: [{ o: 1140, f: 1290, precis: false }],
    6: [{ o: 705, f: 810, precis: true }, { o: 1140, f: 1290, precis: true }]
  };
  var JOURS = ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"];

  function heure(m) {
    var h = Math.floor(m / 60), mn = m % 60;
    return h + " h" + (mn ? " " + (mn < 10 ? "0" : "") + mn : "");
  }

  function statut(now) {
    var j = now.getDay(), m = now.getHours() * 60 + now.getMinutes();
    var i, k, c;
    for (i = 0; i < H[j].length; i++) {
      c = H[j][i];
      if (m >= c.o && m < c.f) {
        if (c.precis) return { ouvert: true, txt: "Ouvert jusqu’à " + heure(c.f) };
        return { ouvert: true, txt: c.o < 900 ? "Ouvert ce midi" : "Ouvert ce soir" };
      }
    }
    for (i = 0; i < H[j].length; i++) {
      c = H[j][i];
      if (m < c.o) return { ouvert: false, txt: "Fermé · ouvre à " + heure(c.o) };
    }
    for (k = 1; k <= 7; k++) {
      var jj = (j + k) % 7;
      if (H[jj].length) {
        return { ouvert: false, txt: "Fermé · " + (k === 1 ? "demain" : JOURS[jj]) + " à " + heure(H[jj][0].o) };
      }
    }
    return { ouvert: false, txt: "Fermé" };
  }

  var pancarte = document.getElementById("pancarte");
  function majPancarte() {
    var s = statut(new Date());
    pancarte.classList.toggle("ouvert", s.ouvert);
    pancarte.classList.toggle("ferme", !s.ouvert);
    pancarte.querySelector(".pancarte-txt").textContent = s.txt;
  }
  majPancarte();
  setInterval(majPancarte, 60000);

  var ligne = document.querySelector('#horaires tr[data-j="' + new Date().getDay() + '"]');
  if (ligne) ligne.classList.add("aujourdhui");

  /* Garniture affichée sur une galette */
  function garnir(liste, noms) {
    liste.innerHTML = "";
    var montres = noms.length > 4 ? noms.slice(0, 3) : noms;
    montres.forEach(function (nom) {
      var li = document.createElement("li");
      li.textContent = nom;
      liste.appendChild(li);
    });
    if (noms.length > 4) {
      var plus = document.createElement("li");
      plus.textContent = "+ " + (noms.length - 3);
      liste.appendChild(plus);
    }
  }

  /* Accroche : la complète se garnit puis se plie */
  var heroGal = document.getElementById("galette-hero");
  var heroListe = heroGal.querySelector(".garniture");
  var complete = ["Œuf", "Emmental", "Jambon"];
  if (calme) {
    garnir(heroListe, complete);
    heroGal.classList.add("pliee");
  } else {
    complete.forEach(function (nom, i) {
      setTimeout(function () { var li = document.createElement("li"); li.textContent = nom; heroListe.appendChild(li); }, 500 + i * 450);
    });
    setTimeout(function () { heroGal.classList.add("pliee"); }, 500 + 3 * 450 + 200);
  }

  /* Galette à composer */
  var boutons = document.querySelectorAll("#ingredients button");
  var galette = document.getElementById("galette");
  var garniture = document.getElementById("garniture");
  var etat = document.getElementById("ticket-etat");
  var prix = document.getElementById("ticket-prix");
  var reset = document.getElementById("reset");
  var choix = [];

  function euros(v) { return v.toFixed(2).replace(".", ",") + " €"; }

  function maj() {
    var n = choix.length;
    garnir(garniture, choix);
    galette.classList.toggle("pliee", n >= 3);
    prix.textContent = euros(10 + Math.max(0, n - 3) * 1.5);
    if (n === 0) etat.textContent = "Choisissez 3 ingrédients";
    else if (n < 3) etat.textContent = "Encore " + (3 - n) + " ingrédient" + (n === 2 ? "" : "s");
    else if (n === 3) etat.textContent = "Pliée, prête à commander";
    else etat.textContent = n + " ingrédients, dont " + (n - 3) + " en plus";
    reset.hidden = n === 0;
  }

  Array.prototype.forEach.call(boutons, function (b) {
    b.addEventListener("click", function () {
      var nom = b.getAttribute("data-court") || b.textContent.trim();
      var i = choix.indexOf(nom);
      if (i > -1) { choix.splice(i, 1); b.setAttribute("aria-pressed", "false"); }
      else { choix.push(nom); b.setAttribute("aria-pressed", "true"); }
      maj();
    });
  });
  reset.addEventListener("click", function () {
    choix = [];
    Array.prototype.forEach.call(boutons, function (b) { b.setAttribute("aria-pressed", "false"); });
    maj();
    boutons[0].focus();
  });

  /* Barre Appeler / Itinéraire : masquée tant que l’accroche est visible */
  var barre = document.getElementById("barre-mobile");
  var hero = document.getElementById("haut");
  if ("IntersectionObserver" in window) {
    barre.classList.add("cachee");
    new IntersectionObserver(function (entrees) {
      barre.classList.toggle("cachee", entrees[0].isIntersecting);
    }, { threshold: 0, rootMargin: "0px 0px -35% 0px" }).observe(hero);
  }

  /* Onglets de la carte */
  var tabs = Array.prototype.slice.call(document.querySelectorAll('.onglets [role="tab"]'));
  function choisir(tab, focus) {
    tabs.forEach(function (t) {
      var actif = t === tab;
      t.setAttribute("aria-selected", actif ? "true" : "false");
      t.tabIndex = actif ? 0 : -1;
      document.getElementById(t.getAttribute("aria-controls")).hidden = !actif;
    });
    if (focus) tab.focus();
  }
  tabs.forEach(function (t, i) {
    t.addEventListener("click", function () { choisir(t, false); });
    t.addEventListener("keydown", function (e) {
      var d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
      if (e.key === "Home") { e.preventDefault(); choisir(tabs[0], true); }
      else if (e.key === "End") { e.preventDefault(); choisir(tabs[tabs.length - 1], true); }
      else if (d) { e.preventDefault(); choisir(tabs[(i + d + tabs.length) % tabs.length], true); }
    });
  });
})();
