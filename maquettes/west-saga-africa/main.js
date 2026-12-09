(function () {
  "use strict";

  /* ---------- Heure de Dijon ---------- */
  function heureParis() {
    var parts = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Europe/Paris", weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23"
    }).formatToParts(new Date());
    var o = {};
    parts.forEach(function (p) { o[p.type] = p.value; });
    var jours = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
    return { j: jours[o.weekday], m: parseInt(o.hour, 10) * 60 + parseInt(o.minute, 10) };
  }

  // Services par jour (0 = dimanche), en minutes depuis minuit.
  var MIDI = [690, 840], SOIR = [1080, 1380];
  var SERVICES = {
    0: [SOIR], 1: [], 2: [MIDI, SOIR], 3: [MIDI, SOIR], 4: [MIDI, SOIR], 5: [SOIR], 6: [MIDI, SOIR]
  };
  var NOMS = ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"];
  function hTxt(min) {
    var h = Math.floor(min / 60), m = min % 60;
    return h + " h" + (m ? " " + m : "");
  }

  var t = heureParis();

  // Pastille : ouvert maintenant, sinon les horaires du jour
  var statut = document.getElementById("statut");
  if (statut) {
    var txt = statut.querySelector(".statut__txt");
    var ouvert = null;
    SERVICES[t.j].forEach(function (s) { if (t.m >= s[0] && t.m < s[1]) ouvert = s; });
    if (ouvert) {
      statut.classList.add("ouvert");
      txt.textContent = "Ouvert maintenant · jusqu’à " + hTxt(ouvert[1]);
    } else if (SERVICES[t.j].length) {
      txt.textContent = "Aujourd’hui " + SERVICES[t.j].map(function (s) { return hTxt(s[0]) + " – " + hTxt(s[1]); }).join(" · ");
    } else {
      txt.textContent = "Lundi, jour de repos · mardi dès 11 h 30";
    }
  }

  // Jour courant dans les horaires
  var ligne = document.querySelector('.semaine li[data-j="' + t.j + '"]');
  if (ligne) ligne.classList.add("ajd");

  // Poisson le vendredi et le samedi
  var poisson = document.getElementById("poisson");
  if (poisson && (t.j === 5 || t.j === 6)) {
    poisson.textContent = "Aujourd’hui, le poisson est à la carte.";
    poisson.classList.add("aujourdhui");
  }

  /* ---------- L’assiette décomposée ---------- */
  var C = {
    riz: "#FBF6EA", rizRouge: "#C4502A", manioc: "#EFE2B4",
    arachide: "#A8641C", oignons: "#E6C063", chou: "#B9D38C",
    carotte: "#E57A2E", poulet: "#7A3F1D", olive: "#3B4520", aubergine: "#4A2747",
    concombre: "#5E9A3C", tomate: "#D3392B", oignonRouge: "#B98BB0", oignonBlanc: "#FFF4D6"
  };
  // Formes : [type, x, y, taille, couleur] ; type c = rond, e = morceau, r = rondelle (anneau)
  var PLATS = {
    mafe: {
      nom: "Mafé", prix: "14,00", base: C.riz, sauce: C.arachide,
      liste: [[C.riz, "Riz blanc parfumé"], [C.arachide, "Sauce arachide"], [C.carotte, "Carottes"], [C.poulet, "Poulet, ou bœuf (+1,00)"]],
      garni: [["e",112,76,12,C.poulet],["e",134,96,13,C.poulet],["e",108,106,11,C.poulet],
              ["c",128,70,5.5,C.carotte],["c",96,88,5.5,C.carotte],["c",142,78,5,C.carotte],["c",124,114,5.5,C.carotte],["c",118,92,5,C.carotte]]
    },
    yassa: {
      nom: "Yassa", prix: "14,00", base: C.riz, sauce: C.oignons,
      liste: [[C.riz, "Riz blanc parfumé"], [C.oignons, "Sauce oignons"], [C.olive, "Olives"], [C.carotte, "Carottes"], [C.poulet, "Poulet"]],
      garni: [["e",114,80,13,C.poulet],["e",128,106,12,C.poulet],
              ["r",136,74,6.5,C.oignonBlanc],["r",98,96,6.5,C.oignonBlanc],["r",146,96,6,C.oignonBlanc],["r",110,114,5.5,C.oignonBlanc],
              ["c",124,64,3.4,C.olive],["c",142,112,3.4,C.olive],["c",100,78,3.4,C.olive],["c",118,96,3.4,C.olive],
              ["c",96,112,4.6,C.carotte],["c",146,84,4.6,C.carotte]]
    },
    thieb: {
      nom: "Thieb", prix: "14,00", base: C.rizRouge, sauce: null,
      liste: [[C.rizRouge, "Riz cassé rouge"], [C.carotte, "Carottes"], [C.aubergine, "Aubergines"], [C.chou, "Chou"], [C.poulet, "Poulet, ou poisson (+3,00, vendredi et samedi)"]],
      garni: [["e",108,92,8,C.chou],["e",132,78,9,C.chou],["e",126,112,8,C.chou],
              ["e",118,96,15,C.poulet],
              ["e",98,74,8,C.aubergine],["e",144,100,8,C.aubergine],["e",104,118,7,C.aubergine],
              ["c",124,64,5.5,C.carotte],["c",92,100,5,C.carotte],["c",140,122,5,C.carotte],["c",138,86,5,C.carotte]]
    },
    attieke: {
      nom: "Attiéké", prix: "16,00", base: C.manioc, sauce: null,
      liste: [[C.manioc, "Semoule de manioc"], [C.poulet, "Poulet, ou poisson (+3,00, vendredi et samedi)"], [C.concombre, "Concombre"], [C.tomate, "Tomates"], [C.oignonRouge, "Oignons"]],
      garni: [["e",120,94,15,C.poulet],
              ["c",100,72,6.5,C.concombre],["c",142,76,6.5,C.concombre],["c",134,118,6,C.concombre],
              ["c",116,66,6,C.tomate],["c",96,104,6,C.tomate],["c",146,100,5.5,C.tomate],
              ["r",108,120,5.5,C.oignonRouge],["r",130,62,5,C.oignonRouge],["r",90,86,5,C.oignonRouge]]
    }
  };

  var NS = "http://www.w3.org/2000/svg";
  var base = document.getElementById("p-base");
  var sauce = document.getElementById("p-sauce");
  var garni = document.getElementById("p-garni");
  var nom = document.getElementById("plat-nom");
  var prix = document.getElementById("plat-prix");
  var liste = document.getElementById("plat-liste");
  var boutons = document.querySelectorAll(".choix");
  if (!base || !garni) return;

  function forme(f, i) {
    var el, type = f[0], x = f[1], y = f[2], s = f[3], col = f[4];
    if (type === "e") {
      el = document.createElementNS(NS, "ellipse");
      // Morceaux alternés couchés / debout (pas d’attribut transform : la mise en place CSS l’écraserait)
      el.setAttribute("rx", i % 2 ? s * 0.78 : s); el.setAttribute("ry", i % 2 ? s : s * 0.72);
      el.setAttribute("fill", col);
      el.setAttribute("stroke", "rgba(28,20,18,.35)"); el.setAttribute("stroke-width", "1");
    } else {
      el = document.createElementNS(NS, "circle");
      el.setAttribute("r", s);
      if (type === "r") {
        el.setAttribute("fill", "none"); el.setAttribute("stroke", col); el.setAttribute("stroke-width", "2.6");
      } else {
        el.setAttribute("fill", col);
        el.setAttribute("stroke", "rgba(28,20,18,.3)"); el.setAttribute("stroke-width", ".8");
      }
    }
    el.setAttribute("cx", x); el.setAttribute("cy", y);
    el.setAttribute("class", "garni");
    el.style.animationDelay = (i * 35) + "ms";
    return el;
  }

  function montrer(cle) {
    var p = PLATS[cle];
    if (!p) return;
    base.setAttribute("fill", p.base);
    if (p.sauce) { sauce.setAttribute("fill", p.sauce); sauce.setAttribute("fill-opacity", "1"); }
    else sauce.setAttribute("fill-opacity", "0");
    while (garni.firstChild) garni.removeChild(garni.firstChild);
    p.garni.forEach(function (f, i) { garni.appendChild(forme(f, i)); });
    nom.textContent = p.nom;
    prix.textContent = p.prix;
    liste.innerHTML = "";
    p.liste.forEach(function (l) {
      var li = document.createElement("li");
      var pastille = document.createElement("i");
      pastille.style.setProperty("--c", l[0]);
      li.appendChild(pastille);
      li.appendChild(document.createTextNode(l[1]));
      liste.appendChild(li);
    });
    boutons.forEach(function (b) { b.setAttribute("aria-pressed", b.dataset.plat === cle ? "true" : "false"); });
  }

  boutons.forEach(function (b) {
    b.addEventListener("click", function () { montrer(b.dataset.plat); });
  });
  montrer("mafe");
})();
