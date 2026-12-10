/* Le Marrakech — maquette Zven */
(function () {
  'use strict';

  // Horaires de la page eatbu, en minutes. 0 = dimanche.
  var SERVICES = {
    0: [[720, 840]],
    1: [],
    2: [[720, 840], [1140, 1380]],
    3: [[720, 840], [1140, 1380]],
    4: [[720, 840], [1140, 1380]],
    5: [[720, 840], [1140, 1380]],
    6: [[720, 840], [1140, 1380]]
  };
  var JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];

  function heureParis() {
    var parts = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Europe/Paris', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
    }).formatToParts(new Date());
    var o = {};
    parts.forEach(function (p) { o[p.type] = p.value; });
    var j = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(o.weekday);
    return { jour: j, min: parseInt(o.hour, 10) * 60 + parseInt(o.minute, 10) };
  }

  function h(m) {
    var hh = Math.floor(m / 60), mm = m % 60;
    return hh + ' h' + (mm ? (mm < 10 ? '0' : '') + mm : '');
  }

  function etat(t) {
    var auj = SERVICES[t.jour];
    for (var i = 0; i < auj.length; i++) {
      if (t.min >= auj[i][0] && t.min < auj[i][1]) {
        return { ouvert: true, etat: 'Ouvert jusqu’à ' + h(auj[i][1]),
          detail: 'le couvercle est levé, ' + (auj[i][0] < 900 ? 'service du midi' : 'service du soir') };
      }
    }
    for (i = 0; i < auj.length; i++) {
      if (t.min < auj[i][0]) {
        return { ouvert: false, etat: 'Ouvre aujourd’hui à ' + h(auj[i][0]),
          detail: (auj[i][0] < 900 ? 'service du midi, ' : 'service du soir, ') + h(auj[i][0]) + '\u00a0\u2013\u00a0' + h(auj[i][1]) };
      }
    }
    for (var d = 1; d <= 7; d++) {
      var j = (t.jour + d) % 7;
      if (SERVICES[j].length) {
        var quand = d === 1 ? 'demain' : JOURS[j];
        return { ouvert: false, etat: 'Ouvre ' + quand + ' à ' + h(SERVICES[j][0][0]),
          detail: 'le couvercle se soulève pour le service du midi' };
      }
    }
  }

  var tete = document.getElementById('haut');
  var bouton = document.getElementById('tajine');
  var pancarte = document.getElementById('pancarte');
  var aide = document.querySelector('.tajine__aide');

  function poserCouvercle(ouvert) {
    tete.classList.toggle('ouvert', ouvert);
    bouton.setAttribute('aria-pressed', ouvert ? 'true' : 'false');
    bouton.setAttribute('aria-label', ouvert ? 'Reposer le couvercle du tajine' : 'Soulever le couvercle du tajine');
    if (aide) aide.textContent = ouvert ? 'Touchez le couvercle pour le reposer' : 'Touchez le couvercle pour le soulever';
  }

  var main = false;
  function maj() {
    var t = heureParis();
    var e = etat(t);
    document.getElementById('pancarte-etat').textContent = e.etat;
    document.getElementById('pancarte-detail').textContent = e.detail;
    pancarte.classList.toggle('ferme', !e.ouvert);
    if (!main) poserCouvercle(e.ouvert);

    // Jour en cours et trait « maintenant » sur la règle (11 h 30 à 23 h 30)
    var lignes = document.querySelectorAll('.jour');
    lignes.forEach(function (li) {
      var est = parseInt(li.getAttribute('data-j'), 10) === t.jour;
      li.classList.toggle('auj', est);
      var trait = li.querySelector('.maintenant');
      if (trait) trait.remove();
      if (est && t.min >= 690 && t.min <= 1410) {
        trait = document.createElement('span');
        trait.className = 'maintenant';
        trait.setAttribute('aria-hidden', 'true');
        trait.style.left = ((t.min - 690) / 720 * 100) + '%';
        li.querySelector('.jour__piste').appendChild(trait);
      }
    });
  }

  bouton.addEventListener('click', function () {
    main = true;
    poserCouvercle(!tete.classList.contains('ouvert'));
  });

  maj();
  setInterval(maj, 60000);

  // Fermé : le couvercle se soulève une fois à l'arrivée, pour montrer qu'on peut y toucher.
  var calme = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!calme && !tete.classList.contains('ouvert')) {
    setTimeout(function () { if (!main) tete.classList.add('ouvert'); }, 700);
    setTimeout(function () { if (!main) tete.classList.remove('ouvert'); }, 2300);
  }

  // Une seule barre d'appel : la barre fixe n'apparaît que si aucun bouton d'appel n'est à l'écran.
  var barre = document.getElementById('barre');
  if ('IntersectionObserver' in window && barre) {
    barre.hidden = false;
    var visibles = new Set();
    var io = new IntersectionObserver(function (entrees) {
      entrees.forEach(function (en) {
        if (en.isIntersecting) visibles.add(en.target); else visibles.delete(en.target);
      });
      barre.classList.toggle('vue', visibles.size === 0);
      barre.setAttribute('aria-hidden', visibles.size === 0 ? 'false' : 'true');
      barre.querySelectorAll('a').forEach(function (a) { a.tabIndex = visibles.size === 0 ? 0 : -1; });
    });
    io.observe(document.getElementById('actions-haut'));
    io.observe(document.getElementById('actions-bas'));
    io.observe(document.querySelector('.pied'));
  }
})();
