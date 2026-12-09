/* Café de l'Industrie — maquette Zven
   L'aiguille de la règle suit l'heure de Dijon ; onglets de la carte du midi ; carte Google à la demande. */
(function () {
  document.documentElement.classList.add('js');

  /* ---------- Heure de Dijon ---------- */
  var OPEN = [2, 3, 4, 5, 6]; // mardi à samedi, 6 h 30 – 1 h

  function parisNow() {
    var parts = {};
    try {
      new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Europe/Paris', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
      }).formatToParts(new Date()).forEach(function (p) { parts[p.type] = p.value; });
      var map = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
      return { day: map[parts.weekday], h: +parts.hour, m: +parts.minute };
    } catch (e) {
      var d = new Date();
      return { day: d.getDay(), h: d.getHours(), m: d.getMinutes() };
    }
  }

  function fmt(h, m) { return h + ' h' + (m ? ' ' + (m < 10 ? '0' : '') + m : ''); }

  function update() {
    var t = parisNow();
    var mins = t.h * 60 + t.m;
    var prev = (t.day + 6) % 7;
    var openToday = OPEN.indexOf(t.day) > -1 && mins >= 390;
    var openLate = OPEN.indexOf(prev) > -1 && mins < 60;
    var isOpen = openToday || openLate;

    var timeEl = document.getElementById('clock-time');
    var statusEl = document.getElementById('clock-status');
    var whatEl = document.getElementById('clock-what');
    var needle = document.getElementById('needle');
    var ruler = document.querySelector('.ruler');

    timeEl.textContent = 'Il est ' + fmt(t.h, t.m) + ' à Dijon';

    if (isOpen) {
      var since = openLate ? mins + 1440 - 390 : mins - 390; // minutes depuis 6 h 30
      var pos = Math.min(Math.max(since / (18.5 * 60), 0), 1);
      needle.style.setProperty('--pos', pos.toFixed(4));
      needle.hidden = false;
      ruler.classList.remove('is-closed');
      statusEl.textContent = 'Ouvert jusqu’à 1 h';
      if (!openLate && mins < 720) whatEl.textContent = 'C’est l’heure du petit-déjeuner. Le déjeuner est servi à partir de 12 h.';
      else if (!openLate && mins < 900) whatEl.textContent = 'Le déjeuner est servi jusqu’à 15 h.';
      else if (!openLate && mins < 1020) whatEl.textContent = 'Le service du midi est terminé, le café reste ouvert.';
      else if (!openLate && mins < 1260) whatEl.textContent = 'C’est l’heure de l’apéro : happy hours jusqu’à 21 h.';
      else whatEl.textContent = 'C’est l’heure de l’apéro.';
    } else {
      needle.hidden = true;
      ruler.classList.add('is-closed');
      if (OPEN.indexOf(t.day) > -1) {
        statusEl.textContent = 'Ouverture à 6 h 30';
        whatEl.textContent = 'Ouvert du mardi au samedi, de 6 h 30 à 1 h.';
      } else {
        statusEl.textContent = 'Ouvert du mardi au samedi dès 6 h 30';
        whatEl.textContent = 'Le café sert jusqu’à 1 h du matin.';
      }
    }

    // Ligne du jour dans le tableau (après minuit, on reste sur la journée de la veille)
    var dayRef = openLate ? prev : t.day;
    document.querySelectorAll('.hours-table tr').forEach(function (tr) {
      var on = +tr.getAttribute('data-day') === dayRef;
      tr.classList.toggle('is-today', on && !openLate);
      tr.classList.toggle('is-late', on && openLate);
    });
  }

  update();
  setInterval(update, 30000);

  /* ---------- Onglets de la carte du midi ---------- */
  var tabs = Array.prototype.slice.call(document.querySelectorAll('[role="tab"]'));
  function select(tab, focus) {
    tabs.forEach(function (t) {
      var on = t === tab;
      t.setAttribute('aria-selected', on ? 'true' : 'false');
      t.tabIndex = on ? 0 : -1;
      document.getElementById(t.getAttribute('aria-controls')).hidden = !on;
    });
    if (focus) tab.focus();
  }
  tabs.forEach(function (tab, i) {
    tab.addEventListener('click', function () { select(tab); });
    tab.addEventListener('keydown', function (e) {
      var j = null;
      if (e.key === 'ArrowRight') j = (i + 1) % tabs.length;
      else if (e.key === 'ArrowLeft') j = (i - 1 + tabs.length) % tabs.length;
      else if (e.key === 'Home') j = 0;
      else if (e.key === 'End') j = tabs.length - 1;
      if (j !== null) { e.preventDefault(); select(tabs[j], true); }
    });
  });
  if (tabs.length) select(tabs[0]);

  /* ---------- Carte Google à la demande ---------- */
  var btn = document.getElementById('map-load');
  if (btn) btn.addEventListener('click', function () {
    var f = document.createElement('iframe');
    f.src = 'https://www.google.com/maps?q=Caf%C3%A9+de+l%27Industrie,+15+rue+des+Godrans,+21000+Dijon&output=embed';
    f.title = 'Plan : Café de l’Industrie, 15 rue des Godrans à Dijon';
    f.loading = 'lazy';
    f.referrerPolicy = 'no-referrer-when-downgrade';
    var box = document.getElementById('map');
    box.innerHTML = '';
    box.appendChild(f);
  });
})();
