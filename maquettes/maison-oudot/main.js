/* Maison Oudot — maquette Zven : tampon ouvert/fermé, sachet du jour, barre d’appel. */
(function () {
  "use strict";

  // Horaires de la page eatbu (minutes depuis minuit). 0 = dimanche.
  var HORAIRES = {
    0: null,
    1: [390, 1185], 2: [390, 1185], 3: [390, 1185], 4: [390, 1185], 5: [390, 1185],
    6: [390, 1125]
  };
  var JOURS = ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"];

  function heure(min) {
    var h = Math.floor(min / 60), m = min % 60;
    return h + " h" + (m ? " " + (m < 10 ? "0" + m : m) : "");
  }

  // Heure de Dijon, quel que soit le fuseau du visiteur
  function maintenantParis() {
    try {
      var parts = new Intl.DateTimeFormat("fr-FR", {
        timeZone: "Europe/Paris", weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23"
      }).formatToParts(new Date());
      var o = {};
      parts.forEach(function (p) { o[p.type] = p.value; });
      var idx = ["dim.", "lun.", "mar.", "mer.", "jeu.", "ven.", "sam."].indexOf(o.weekday);
      if (idx < 0) throw 0;
      return { jour: idx, min: parseInt(o.hour, 10) * 60 + parseInt(o.minute, 10) };
    } catch (e) {
      var d = new Date();
      return { jour: d.getDay(), min: d.getHours() * 60 + d.getMinutes() };
    }
  }

  function prochaineOuverture(jour) {
    for (var i = 1; i <= 7; i++) {
      var j = (jour + i) % 7;
      if (HORAIRES[j]) return { jour: j, ecart: i, min: HORAIRES[j][0] };
    }
    return null;
  }

  function maj() {
    var n = maintenantParis();
    var h = HORAIRES[n.jour];
    var l1, l2, ouvert = false;

    if (h && n.min >= h[0] && n.min < h[1]) {
      ouvert = true; l1 = "Ouvert"; l2 = "jusqu’à " + heure(h[1]);
    } else if (h && n.min < h[0]) {
      l1 = "Ouvre"; l2 = "aujourd’hui à " + heure(h[0]);
    } else {
      var p = prochaineOuverture(n.jour);
      l1 = "Ouvre";
      l2 = (p.ecart === 1 ? "demain" : JOURS[p.jour]) + " à " + heure(p.min);
    }

    var pancarte = document.getElementById("pancarte");
    if (pancarte) {
      pancarte.innerHTML = '<span class="tampon__l1"></span><span class="tampon__l2"></span>';
      pancarte.firstChild.textContent = l1;
      pancarte.lastChild.textContent = l2;
      document.getElementById("tampon").classList.toggle("tampon--ferme", !ouvert);
    }

    // Le sachet du jour et le trait « il est … »
    document.querySelectorAll(".jour").forEach(function (el) {
      el.classList.toggle("est-aujourdhui", +el.getAttribute("data-j") === n.jour);
    });
    var trait = document.getElementById("maintenant");
    var rayon = document.getElementById("rayon");
    if (trait && rayon) {
      var t = n.min / 60;
      if (t >= 6 && t <= 20) {
        rayon.style.setProperty("--t", t.toFixed(3));
        document.getElementById("maintenant-txt").textContent = "Il est " + heure(n.min);
        trait.hidden = false;
      } else {
        trait.hidden = true;
      }
    }
  }

  maj();
  setInterval(maj, 60000);

  // Une seule barre d’appel à la fois : la barre fixe n’apparaît que si
  // les boutons du haut et ceux du bas sont hors de l’écran.
  var barre = document.getElementById("barre");
  var cibles = [document.getElementById("actions-haut"), document.getElementById("actions-bas")];
  if (barre && "IntersectionObserver" in window) {
    var visibles = new Set();
    var io = new IntersectionObserver(function (entrees) {
      entrees.forEach(function (e) {
        if (e.isIntersecting) visibles.add(e.target); else visibles.delete(e.target);
      });
      var v = visibles.size === 0;
      barre.classList.toggle("visible", v);
      if (v) barre.removeAttribute("inert"); else barre.setAttribute("inert", "");
    });
    cibles.forEach(function (c) { if (c) io.observe(c); });
  }
})();
