/* Dallo Zio : maquette Zven */
(function () {
  "use strict";
  document.documentElement.classList.add("js");

  /* Hauteur réelle du bandeau maquette */
  var bandeau = document.getElementById("bandeau");
  function majBandeau() {
    document.documentElement.style.setProperty("--bh", bandeau.offsetHeight + "px");
  }
  majBandeau();
  if ("ResizeObserver" in window) new ResizeObserver(majBandeau).observe(bandeau);
  else window.addEventListener("resize", majBandeau);

  var euro = function (n) {
    return (Math.round(n * 100) / 100).toFixed(n % 1 ? 2 : 0).replace(".", ",") + " €";
  };

  /* ---------- Ouvert / fermé, à l'heure de Paris ---------- */
  var CRENEAUX = [[11 * 60 + 45, 13 * 60 + 45], [19 * 60, 21 * 60 + 45]]; // lundi à vendredi
  var JOURS = ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"];
  function hm(m) { return Math.floor(m / 60) + "\u00a0h\u00a0" + String(m % 60).padStart(2, "0"); }
  function maintenantParis() {
    var p = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Paris", weekday: "short", hour: "2-digit", minute: "2-digit", hour12: false }).formatToParts(new Date());
    var o = {}; p.forEach(function (x) { o[x.type] = x.value; });
    var j = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(o.weekday);
    return { jour: j, min: (parseInt(o.hour, 10) % 24) * 60 + parseInt(o.minute, 10) };
  }
  function estOuvre(j) { return j >= 1 && j <= 5; }
  function prochaineOuverture(n) {
    if (estOuvre(n.jour)) {
      for (var i = 0; i < CRENEAUX.length; i++) if (n.min < CRENEAUX[i][0]) return "Ouvre aujourd'hui à " + hm(CRENEAUX[i][0]);
    }
    for (var d = 1; d <= 7; d++) {
      var j = (n.jour + d) % 7;
      if (estOuvre(j)) return "Ouvre " + (d === 1 ? "demain" : JOURS[j]) + " à " + hm(CRENEAUX[0][0]);
    }
  }
  function majPancarte() {
    var n = maintenantParis();
    var pan = document.getElementById("pancarte");
    var etat = pan.querySelector(".pancarte__etat");
    var det = pan.querySelector(".pancarte__detail");
    var ouvert = null;
    if (estOuvre(n.jour)) CRENEAUX.forEach(function (c) { if (n.min >= c[0] && n.min < c[1]) ouvert = c; });
    pan.classList.toggle("est-ouvert", !!ouvert);
    pan.classList.toggle("est-ferme", !ouvert);
    if (ouvert) { etat.textContent = "Ouvert"; det.textContent = "jusqu'à " + hm(ouvert[1]); }
    else { etat.textContent = prochaineOuverture(n); det.textContent = "Réservez par téléphone"; }
    var ligne = document.querySelector('.semaine tr[data-jour="' + n.jour + '"]');
    document.querySelectorAll(".semaine tr").forEach(function (tr) { tr.classList.toggle("aujourdhui", tr === ligne); });
  }
  majPancarte();
  setInterval(majPancarte, 60000);

  /* ---------- Onglets de la carte ---------- */
  var onglets = document.querySelector(".onglets");
  var tabs = Array.prototype.slice.call(onglets.querySelectorAll('[role="tab"]'));
  var outils = document.querySelector(".carte__outils");
  onglets.hidden = false;
  var init = true;
  function choisir(tab, focus) {
    tabs.forEach(function (t) {
      var on = t === tab;
      t.setAttribute("aria-selected", on);
      t.tabIndex = on ? 0 : -1;
      t.id = t.id || "tab-" + t.getAttribute("aria-controls");
      var pan = document.getElementById(t.getAttribute("aria-controls"));
      pan.hidden = !on;
      pan.setAttribute("aria-labelledby", t.id);
    });
    if (focus) tab.focus();
    var g = tab.offsetLeft - onglets.offsetLeft, d = g + tab.offsetWidth;
    if (g < onglets.scrollLeft) onglets.scrollLeft = g - 16;
    else if (d > onglets.scrollLeft + onglets.clientWidth) onglets.scrollLeft = d - onglets.clientWidth + 16;
    if (!init && outils.getBoundingClientRect().top <= bandeau.offsetHeight + 1) {
      window.scrollTo({ top: window.scrollY + document.querySelector(".carte__ticket").getBoundingClientRect().top - bandeau.offsetHeight - outils.offsetHeight - 12 });
    }
    filtrer();
  }
  tabs.forEach(function (t, i) {
    t.addEventListener("click", function () { choisir(t); });
    t.addEventListener("keydown", function (e) {
      var k = e.key, n = null;
      if (k === "ArrowRight") n = tabs[(i + 1) % tabs.length];
      if (k === "ArrowLeft") n = tabs[(i - 1 + tabs.length) % tabs.length];
      if (k === "Home") n = tabs[0];
      if (k === "End") n = tabs[tabs.length - 1];
      if (n) { e.preventDefault(); choisir(n, true); }
    });
  });

  /* ---------- Sans viande ni poisson ---------- */
  var inter = document.querySelector(".interrupteur");
  var veg = document.getElementById("sans-viande");
  function filtrer() {
    var pan = document.getElementById(onglets.querySelector('[aria-selected="true"]').getAttribute("aria-controls"));
    var mixte = function (p) { return !!p.querySelector(".plat[data-viande]") && !!p.querySelector(".plat:not([data-viande])"); };
    inter.hidden = !mixte(pan);
    document.querySelectorAll(".plat[data-viande]").forEach(function (b) {
      b.parentNode.hidden = veg.checked && mixte(b.closest(".carte__pan"));
    });
  }
  veg.addEventListener("change", filtrer);
  choisir(tabs[0]);
  init = false;

  /* ---------- Cases cochées et liste ---------- */
  var liste = {}; // nom -> {prix, qte}
  var ordre = [];
  var barreListe = document.getElementById("ouvrir-liste");
  var feuille = document.getElementById("liste");
  var lignes = document.getElementById("lignes");

  function boutonDe(nom) {
    return document.querySelector('.plat[data-nom="' + nom.replace(/"/g, '\\"') + '"]');
  }
  function majListe() {
    var total = 0, compte = 0;
    lignes.innerHTML = "";
    ordre.forEach(function (nom) {
      var l = liste[nom];
      total += l.prix * l.qte; compte += l.qte;
      var li = document.createElement("li");
      li.innerHTML = '<span class="nom"></span><span class="qte"><button type="button" data-d="-1"></button><output></output><button type="button" data-d="1">+</button></span><span class="px"></span>';
      li.querySelector(".nom").textContent = nom;
      var moins = li.querySelector('[data-d="-1"]');
      moins.textContent = "−";
      moins.setAttribute("aria-label", "Retirer : " + nom);
      li.querySelector('[data-d="1"]').setAttribute("aria-label", "Ajouter : " + nom);
      li.querySelector("output").textContent = l.qte;
      li.querySelector(".px").textContent = euro(l.prix * l.qte);
      li.querySelectorAll("button").forEach(function (b) {
        b.addEventListener("click", function () { changer(nom, parseInt(b.dataset.d, 10), true); });
      });
      lignes.appendChild(li);
    });
    document.getElementById("compte").textContent = compte;
    document.getElementById("total").textContent = euro(total);
    document.getElementById("total2").textContent = euro(total);
    barreListe.setAttribute("aria-label", "Ma liste : " + compte + (compte > 1 ? " articles" : " article") + ", " + euro(total));
    barreListe.hidden = compte === 0;
    if (compte === 0) fermer();
  }
  function changer(nom, d, depuisListe) {
    var b = boutonDe(nom);
    if (!liste[nom]) {
      if (d < 0) return;
      liste[nom] = { prix: parseFloat(b.dataset.prix), qte: 0 };
      ordre.push(nom);
    }
    liste[nom].qte += d;
    if (liste[nom].qte <= 0) {
      delete liste[nom];
      ordre = ordre.filter(function (n) { return n !== nom; });
    }
    if (b) b.setAttribute("aria-pressed", !!liste[nom]);
    majListe();
    if (depuisListe && liste[nom]) {
      var idx = ordre.indexOf(nom);
      var cible = lignes.children[idx] && lignes.children[idx].querySelector('[data-d="' + d + '"]');
      if (cible) cible.focus();
    } else if (depuisListe && ordre.length) {
      lignes.querySelector("button").focus();
    }
  }
  document.querySelectorAll(".plat").forEach(function (b) {
    b.addEventListener("click", function () {
      var nom = b.dataset.nom;
      changer(nom, liste[nom] ? -liste[nom].qte : 1);
    });
  });

  function ouvrir() {
    feuille.hidden = false;
    barreListe.setAttribute("aria-expanded", "true");
    document.getElementById("fermer-liste").focus();
  }
  function fermer() {
    if (feuille.hidden) return;
    feuille.hidden = true;
    barreListe.setAttribute("aria-expanded", "false");
    if (!barreListe.hidden) barreListe.focus();
  }
  barreListe.addEventListener("click", function () { feuille.hidden ? ouvrir() : fermer(); });
  document.getElementById("fermer-liste").addEventListener("click", fermer);
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") fermer(); });
  document.getElementById("vider").addEventListener("click", function () {
    ordre.slice().forEach(function (nom) {
      var b = boutonDe(nom); if (b) b.setAttribute("aria-pressed", "false");
    });
    liste = {}; ordre = [];
    majListe();
    document.getElementById("carte-t").scrollIntoView();
  });

  /* ---------- La pizza du logo tourne au défilement ---------- */
  var pizza = document.querySelector(".pizza");
  var calme = window.matchMedia("(prefers-reduced-motion: reduce)");
  var attente = false;
  function tourner() {
    attente = false;
    pizza.style.transform = calme.matches ? "" : "rotate(" + (window.scrollY * 0.25) + "deg)";
  }
  window.addEventListener("scroll", function () {
    if (!attente && window.scrollY < 1600) { attente = true; requestAnimationFrame(tourner); }
  }, { passive: true });
})();
