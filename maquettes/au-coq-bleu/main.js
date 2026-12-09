// Horaires relevés sur le mini-site du restaurant (minutes depuis minuit). 0 = dimanche.
(function () {
  var h = function (a, b) { return [a * 60, b * 60]; };
  var OUVERT = {
    0: [h(12, 15.5), h(19, 22)],
    1: [h(12, 15), h(19, 21.5)],
    2: [h(12, 15), h(19, 21.5)],
    3: [], 4: [],
    5: [h(12, 15), h(19, 22)],
    6: [h(12, 15), h(19, 22)]
  };
  var SERVICE = {
    0: [h(12, 14.5), h(19, 20.5)],
    2: [h(12, 14), h(19, 20.5)],
    5: [h(12, 14), h(19, 20.5)],
    6: [h(12, 14), h(19, 20.5)]
  };
  var JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];

  function heure(min) {
    var hh = Math.floor(min / 60), mm = min % 60;
    return hh + ' h' + (mm ? ' ' + (mm < 10 ? '0' : '') + mm : '');
  }

  function maintenant() {
    var parts = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Europe/Paris', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
    }).formatToParts(new Date());
    var o = {};
    parts.forEach(function (p) { o[p.type] = p.value; });
    var j = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(o.weekday);
    return { jour: j, min: parseInt(o.hour, 10) * 60 + parseInt(o.minute, 10) };
  }

  function dans(plages, m) {
    for (var i = 0; i < (plages || []).length; i++) {
      if (m >= plages[i][0] && m < plages[i][1]) return plages[i];
    }
    return null;
  }

  function etat() {
    var n = maintenant();
    var p = dans(OUVERT[n.jour], n.min);
    if (p) {
      var s = dans(SERVICE[n.jour], n.min);
      if (s) return { etat: 'ouvert', texte: 'Ouvert, la cuisine prend les commandes jusqu’à ' + heure(s[1]) + '.', jour: n.jour };
      var fini = (SERVICE[n.jour] || []).filter(function (x) { return x[0] >= p[0] && x[1] <= p[1] && x[1] <= n.min; })[0];
      if (fini) return { etat: 'cuisine', texte: 'Cuisine fermée, dernières commandes à ' + heure(fini[1]) + '.', jour: n.jour };
      return { etat: 'ouvert', texte: 'Ouvert jusqu’à ' + heure(p[1]) + '.', jour: n.jour };
    }
    for (var d = 0; d < 7; d++) {
      var jour = (n.jour + d) % 7;
      var plages = OUVERT[jour];
      for (var i = 0; i < plages.length; i++) {
        if (d > 0 || plages[i][0] > n.min) {
          var quand = d === 0 ? 'aujourd’hui' : d === 1 ? 'demain' : JOURS[jour];
          return { etat: 'ferme', texte: 'Fermé pour le moment. Réouverture ' + quand + ' à ' + heure(plages[i][0]) + '.', jour: n.jour };
        }
      }
    }
    return { etat: 'ferme', texte: 'Fermé pour le moment.', jour: n.jour };
  }

  var g = document.getElementById('girouette');
  var pancarte = document.getElementById('pancarte');
  var pancarteTexte = document.getElementById('pancarte-texte');

  function maj() {
    var e = etat();
    g.classList.toggle('est-ferme', e.etat === 'ferme');
    pancarte.classList.toggle('est-ferme', e.etat === 'ferme');
    pancarte.classList.toggle('est-cuisine', e.etat === 'cuisine');
    pancarteTexte.textContent = e.texte;
    document.querySelectorAll('.semaine tr[data-jour]').forEach(function (tr) {
      tr.classList.toggle('aujourdhui', +tr.getAttribute('data-jour') === e.jour);
    });
  }

  maj();
  setInterval(maj, 60000);

  // Un coup de vent quand on touche la girouette ; elle revient toujours sur l'état réel.
  var dessin = g.querySelector('.girouette__dessin');
  var minuterie;
  var reduit = window.matchMedia('(prefers-reduced-motion: reduce)');
  dessin.addEventListener('click', function () {
    if (reduit.matches) return;
    g.classList.remove('coup-de-vent');
    void g.offsetWidth;
    g.classList.add('coup-de-vent');
    clearTimeout(minuterie);
    minuterie = setTimeout(function () { g.classList.remove('coup-de-vent'); }, 1600);
  });
})();
