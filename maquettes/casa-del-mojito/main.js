/* Casa del Mojito — maquette Zven */
(function () {
  "use strict";

  var calme = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var racine = document.documentElement;

  /* Hauteur du bandeau, pour la rubrique collante */
  var bandeau = document.getElementById("bandeau");
  function majBandeau() { racine.style.setProperty("--bandeau", bandeau.offsetHeight + "px"); }
  majBandeau();
  window.addEventListener("resize", majBandeau);

  /* ——— Le verre ——— */
  var liquide = document.getElementById("liquide");
  var t = {
    sur: document.getElementById("ticket-sur"),
    nom: document.getElementById("ticket-nom"),
    recette: document.getElementById("ticket-recette"),
    prix: document.getElementById("ticket-prix")
  };
  var minuterie = null;

  function verser(input, immediat) {
    var d = input.dataset;
    function remplir() {
      racine.style.setProperty("--jus", d.jus);
      racine.style.setProperty("--pulpe", d.pulpe);
      t.sur.textContent = d.sur || "";
      t.sur.hidden = !d.sur;
      t.nom.textContent = d.nom;
      t.recette.textContent = d.recette;
      t.prix.textContent = d.prix + " €";
      liquide.classList.remove("vide");
    }
    clearTimeout(minuterie);
    if (calme || immediat) { remplir(); return; }
    liquide.classList.add("vide");
    minuterie = setTimeout(remplir, 380);
  }

  /* Hauteur fixe du ticket : celle de la recette la plus longue (pas de saut) */
  var ticket = document.getElementById("ticket");
  function mesurerTicket() {
    ticket.style.setProperty("--ticket-h", "0px");
    var garde = { sur: t.sur.textContent, h: t.sur.hidden, nom: t.nom.textContent, r: t.recette.textContent, p: t.prix.textContent };
    var max = 0;
    document.querySelectorAll('input[name="saveur"]').forEach(function (i) {
      var d = i.dataset;
      t.sur.textContent = d.sur || ""; t.sur.hidden = !d.sur;
      t.nom.textContent = d.nom; t.recette.textContent = d.recette;
      max = Math.max(max, ticket.offsetHeight);
    });
    t.sur.textContent = garde.sur; t.sur.hidden = garde.h; t.nom.textContent = garde.nom;
    t.recette.textContent = garde.r; t.prix.textContent = garde.p;
    ticket.style.setProperty("--ticket-h", max + "px");
  }
  mesurerTicket();
  window.addEventListener("resize", mesurerTicket);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(mesurerTicket);

  document.querySelectorAll('input[name="saveur"]').forEach(function (input) {
    input.addEventListener("change", function () { if (input.checked) verser(input); });
  });

  /* Mojitos / Sans alcool */
  var boutons = document.querySelectorAll(".bascule__b");
  boutons.forEach(function (b) {
    b.addEventListener("click", function () {
      var g = b.dataset.groupe;
      boutons.forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
      document.querySelectorAll(".saveurs").forEach(function (f) { f.hidden = f.dataset.groupe !== g; });
      var premier = document.querySelector('.saveurs[data-groupe="' + g + '"] input');
      premier.checked = true;
      verser(premier);
    });
  });

  /* Le verre se remplit au chargement */
  if (!calme) {
    liquide.style.transition = "none";
    liquide.classList.add("vide");
    void liquide.getBoundingClientRect();
    liquide.style.transition = "";
    setTimeout(function () { liquide.classList.remove("vide"); }, 350);
  }

  /* ——— La carte : une rubrique à la fois ——— */
  var carte = document.getElementById("carte");
  var liens = carte.querySelectorAll(".sommaire a");
  var rubriques = carte.querySelectorAll(".rubrique");
  function montrer(id, defiler) {
    rubriques.forEach(function (r) { r.hidden = r.id !== id; });
    liens.forEach(function (a) { a.setAttribute("aria-current", a.getAttribute("href") === "#" + id ? "true" : "false"); });
    if (defiler) carte.querySelector(".carte__corps").scrollIntoView({ behavior: calme ? "auto" : "smooth", block: "start" });
  }
  carte.classList.add("onglets");
  montrer("c-mojitos", false);
  liens.forEach(function (a) {
    a.addEventListener("click", function (e) {
      e.preventDefault();
      montrer(a.getAttribute("href").slice(1), true);
    });
  });

  /* ——— Pancarte : lundi au samedi 17 h 30 – 2 h (heure de Paris) ——— */
  var OUVRE = 17 * 60 + 30, FERME = 2 * 60;
  var JOURS = ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"];
  function ouvertLe(j) { return j >= 1 && j <= 6; }

  function maintenantParis() {
    try {
      var p = new Intl.DateTimeFormat("en-GB", {
        timeZone: "Europe/Paris", weekday: "short", hour: "2-digit", minute: "2-digit", hour12: false
      }).formatToParts(new Date());
      var o = {};
      p.forEach(function (x) { o[x.type] = x.value; });
      var j = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(o.weekday);
      return { j: j, m: (parseInt(o.hour, 10) % 24) * 60 + parseInt(o.minute, 10) };
    } catch (e) {
      var d = new Date();
      return { j: d.getDay(), m: d.getHours() * 60 + d.getMinutes() };
    }
  }

  function statut(n) {
    var veille = (n.j + 6) % 7;
    if (n.m < FERME && ouvertLe(veille)) return { ouvert: true, etat: "Ouvert", detail: "jusqu’à 2 h" };
    if (ouvertLe(n.j) && n.m >= OUVRE) return { ouvert: true, etat: "Ouvert", detail: "jusqu’à 2 h" };
    if (ouvertLe(n.j)) return { ouvert: false, etat: "Ouvre aujourd’hui à 17 h 30", detail: "jusqu’à 2 h" };
    for (var k = 1; k <= 7; k++) {
      var jj = (n.j + k) % 7;
      if (ouvertLe(jj)) {
        return { ouvert: false, etat: "Ouvre " + (k === 1 ? "demain" : JOURS[jj]) + " à 17 h 30", detail: "fermé le dimanche" };
      }
    }
    return { ouvert: false, etat: "Lundi au samedi", detail: "17 h 30 – 2 h" };
  }

  var pancarte = document.getElementById("pancarte");
  function majPancarte() {
    var n = maintenantParis();
    var s = statut(n);
    pancarte.classList.toggle("ouvert", s.ouvert);
    pancarte.classList.toggle("ferme", !s.ouvert);
    document.getElementById("pancarte-etat").textContent = s.etat;
    document.getElementById("pancarte-detail").textContent = s.detail;
    /* jour de service : après minuit, c'est encore la soirée de la veille */
    var jourService = n.m < FERME ? (n.j + 6) % 7 : n.j;
    document.querySelectorAll("#horaires tr").forEach(function (tr) {
      tr.classList.toggle("aujourdhui", parseInt(tr.dataset.j, 10) === jourService);
    });
  }
  majPancarte();
  setInterval(majPancarte, 60000);

  /* ——— Barre d'appel : cachée tant que les boutons de l'accroche sont visibles ——— */
  var barre = document.getElementById("barre-appel");
  var actions = document.getElementById("actions");
  if (!("IntersectionObserver" in window)) {
    barre.classList.remove("cachee");
  } else {
    new IntersectionObserver(function (e) {
      var voit = e[0].isIntersecting || e[0].boundingClientRect.top > window.innerHeight;
      barre.classList.toggle("cachee", voit);
    }).observe(actions);
  }
})();
