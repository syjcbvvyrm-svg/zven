/* Restaurant Masami — maquette Zven */
(function () {
  "use strict";

  var calme = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var racine = document.documentElement;

  /* Hauteur du bandeau, pour les ancres */
  var bandeau = document.getElementById("bandeau");
  function majBandeau() { racine.style.setProperty("--bandeau", bandeau.offsetHeight + "px"); }
  majBandeau();
  window.addEventListener("resize", majBandeau);

  /* Horaires de la page eatbu, en minutes depuis minuit (0 = dimanche) */
  var SERVICES = [{ o: 720, f: 830 }, { o: 1140, f: 1290 }];
  var H = { 0: [], 1: [], 2: SERVICES, 3: SERVICES, 4: SERVICES, 5: SERVICES, 6: SERVICES };
  var JOURS = ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"];

  var NB = " "; /* espace insécable */
  function heure(m) {
    var h = Math.floor(m / 60), mn = m % 60;
    return h + NB + "h" + (mn ? NB + (mn < 10 ? "0" : "") + mn : "");
  }

  /* Heure de Dijon, quel que soit le fuseau du visiteur */
  function maintenant() {
    try {
      var p = new Intl.DateTimeFormat("en-GB", {
        timeZone: "Europe/Paris", weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23"
      }).formatToParts(new Date());
      var o = {};
      p.forEach(function (x) { o[x.type] = x.value; });
      var j = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(o.weekday);
      return { j: j, m: parseInt(o.hour, 10) * 60 + parseInt(o.minute, 10) };
    } catch (e) {
      var d = new Date();
      return { j: d.getDay(), m: d.getHours() * 60 + d.getMinutes() };
    }
  }

  /* etat : "ouvert" (営業中), "prepa" (準備中 : avant le premier service du jour
     ou entre deux services), "repos" (本日休業 : jour fermé ou service du soir fini) */
  function statut(t) {
    var i, k, c, jour = H[t.j];
    for (i = 0; i < jour.length; i++) {
      c = jour[i];
      if (t.m >= c.o && t.m < c.f) return { etat: "ouvert", txt: "Ouvert jusqu’à" + NB + heure(c.f) };
    }
    for (i = 0; i < jour.length; i++) {
      c = jour[i];
      if (t.m < c.o) return { etat: "prepa", txt: "Ouvre aujourd’hui à" + NB + heure(c.o) };
    }
    for (k = 1; k <= 7; k++) {
      var jj = (t.j + k) % 7;
      if (H[jj].length) return { etat: "repos", suite: (k === 1 ? "demain" : JOURS[jj]) + " à" + NB + heure(H[jj][0].o),
        txt: "Ouvre " + (k === 1 ? "demain" : JOURS[jj]) + " à" + NB + heure(H[jj][0].o) };
    }
    return { etat: "repos", txt: "Fermé" };
  }

  var KANJI = { ouvert: "営業中", prepa: "準備中", repos: "本日休業" };
  var seuil = document.getElementById("seuil");
  var kanji = document.getElementById("fuda-kanji");
  var txt = document.getElementById("statut");
  var indice = document.getElementById("indice");
  var toucher = document.getElementById("toucher");
  var etatCourant = "";

  function majIndice() {
    var roule = etatCourant === "repos" && !seuil.classList.contains("sorti");
    indice.textContent = roule ? "Touchez pour sortir le noren" : "Touchez le rideau";
    toucher.setAttribute("aria-label", roule ? "Sortir le noren" : "Passer le noren et voir les horaires");
  }

  function majEtat() {
    var t = maintenant(), s = statut(t);
    if (s.etat !== etatCourant) {
      ["ouvert", "prepa", "repos"].forEach(function (e) { seuil.classList.toggle(e, e === s.etat); });
      if (s.etat !== "repos") seuil.classList.remove("sorti");
      kanji.textContent = KANJI[s.etat];
      etatCourant = s.etat;
      majIndice();
    }
    txt.textContent = s.txt;
    return t;
  }

  /* Le noren se déroule au chargement */
  if (!calme) seuil.classList.add("roule");
  var t0 = majEtat();
  if (!calme) {
    seuil.offsetHeight; /* force le rendu roulé avant de dérouler */
    setTimeout(function () { seuil.classList.remove("roule"); }, 120);
  }
  setInterval(majEtat, 60000);

  /* Aujourd'hui dans la semaine */
  var ajd = document.querySelector('#jours li[data-j="' + t0.j + '"]');
  if (ajd) ajd.classList.add("ajd");
  var phrase = document.getElementById("aujourdhui");
  if (H[t0.j].length) {
    phrase.innerHTML = "<strong>Aujourd’hui, " + JOURS[t0.j] + "</strong>&nbsp;: midi de 12&nbsp;h à&nbsp;13&nbsp;h&nbsp;50, soir de 19&nbsp;h à&nbsp;21&nbsp;h&nbsp;30.";
  } else {
    var suite = statut({ j: t0.j, m: 1439 }).suite;
    phrase.innerHTML = "<strong>Aujourd’hui, " + JOURS[t0.j] + "</strong>, le restaurant se repose. Retour " + suite + ".";
  }

  /* Le noren bouge quand on passe la main ou qu'on fait défiler */
  var pans = Array.prototype.slice.call(document.querySelectorAll(".pan"));
  var porte = document.getElementById("porte");
  var timer = null;

  function souffle(force) {
    if (calme) return;
    var r = Math.max(-7, Math.min(7, force));
    pans.forEach(function (p, i) { p.style.setProperty("--r", (r * (1 - i * 0.18)).toFixed(2) + "deg"); });
    clearTimeout(timer);
    timer = setTimeout(function () { pans.forEach(function (p) { p.style.removeProperty("--r"); }); }, 140);
  }

  var dernierX = null;
  porte.addEventListener("pointermove", function (e) {
    if (dernierX !== null) {
      var dx = e.clientX - dernierX;
      if (Math.abs(dx) > 3) souffle(-dx * 0.35);
    }
    dernierX = e.clientX;
  });
  porte.addEventListener("pointerleave", function () { dernierX = null; });

  var dernierY = window.scrollY, attente = false;
  window.addEventListener("scroll", function () {
    if (attente) return;
    attente = true;
    requestAnimationFrame(function () {
      var dy = window.scrollY - dernierY;
      dernierY = window.scrollY;
      if (window.scrollY < 700 && Math.abs(dy) > 2) souffle(dy * 0.12);
      attente = false;
    });
  }, { passive: true });

  /* Toucher la porte : un jour de repos, on sort d'abord le noren ;
     sinon les pans s'écartent et on entre dans la semaine */
  var cible = document.getElementById("horaires");
  toucher.addEventListener("click", function () {
    if (etatCourant === "repos" && !seuil.classList.contains("sorti")) {
      seuil.classList.add("sorti");
      majIndice();
      return;
    }
    if (calme) { cible.scrollIntoView(); return; }
    pans.forEach(function (p) { p.style.removeProperty("--r"); });
    seuil.classList.add("passe");
    setTimeout(function () { cible.scrollIntoView({ behavior: "smooth" }); }, 380);
    setTimeout(function () { seuil.classList.remove("passe"); }, 1300);
  });

  /* Petite invitation au premier affichage : le rideau ondule une fois */
  if (!calme) {
    setTimeout(function () { souffle(5); }, 1500);
    setTimeout(function () { souffle(-3); }, 1900);
  }

  /* Une seule barre d'appel : cachée tant que les boutons de l'accroche sont visibles */
  var barre = document.getElementById("barre-mobile");
  var actions = document.getElementById("actions");
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (e) {
      barre.classList.toggle("cachee", e[0].isIntersecting || e[0].boundingClientRect.top > 0);
    }).observe(actions);
  } else {
    barre.classList.remove("cachee");
  }
})();
