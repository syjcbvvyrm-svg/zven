/* =========================================================
   ZVEN — la vie des maquettes
   Tout ce qui réagit à l'intérieur des sites d'exemple :
   ouvert / fermé selon l'heure, réservation, panier, ardoise…
   Rien n'est envoyé nulle part : ce sont des démonstrations.
   ========================================================= */
(() => {
  const range = (days, slots) => Object.fromEntries(days.map(d => [d, slots]));
  // Horaires de chaque commerce, en minutes depuis minuit, par jour (0 = dimanche)
  const SCHED = {
    bake: { ...range([2, 3, 4, 5, 6], [[390, 1170]]), 0: [[420, 780]] },
    hair: range([2, 3, 4, 5, 6], [[570, 1140]]),
    flower: { ...range([2, 3, 4, 5, 6], [[540, 1170]]), 0: [[540, 780]] },
    bistro: range([2, 3, 4, 5, 6], [[720, 870], [1140, 1350]]),
    autre: { ...range([1, 2, 3, 4, 5], [[540, 720], [840, 1140]]), 6: [[540, 720]] }
  };
  // L'ardoise du bistrot, un menu par jour d'ouverture
  const MENUS = {
    2: [['Œuf mayonnaise, cresson', 7], ['Bavette, frites maison, béarnaise', 18], ['Tarte Tatin, crème crue', 8]],
    3: [['Poireaux vinaigrette, noisettes', 8], ['Blanquette de veau, riz pilaf', 19], ['Île flottante', 7]],
    4: [['Terrine de campagne, cornichons', 8], ['Saucisse-purée, jus corsé', 17], ['Mousse au chocolat', 7]],
    5: [['Harengs, pommes à l\'huile', 8], ['Poisson du marché, beurre blanc', 21], ['Riz au lait, caramel', 7]],
    6: [['Céleri rémoulade', 7], ['Poulet rôti, pommes grenaille', 19], ['Paris-brest', 9]]
  };
  const JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
  const hm = m => Math.floor(m / 60) + ' h' + (m % 60 ? ' ' + String(m % 60).padStart(2, '0') : '');
  const eur = n => n.toFixed(2).replace('.', ',') + ' €';
  const nowMin = () => { const n = new Date(); return n.getHours() * 60 + n.getMinutes(); };
  const btn = (txt, data) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = txt; Object.assign(b.dataset, data || {}); return b; };

  function state(s) {
    const d = new Date().getDay(), t = nowMin();
    for (const [a, b] of s[d] || []) if (t >= a && t < b) return { open: true, txt: 'Ouvert · ferme à ' + hm(b) };
    for (let k = 0; k < 8; k++) {
      const dd = (d + k) % 7;
      for (const [a] of s[dd] || []) if (k > 0 || a > t) return { open: false, txt: 'Fermé · ouvre ' + (k === 0 ? 'à ' : k === 1 ? 'demain à ' : JOURS[dd] + ' à ') + hm(a) };
    }
    return { open: false, txt: 'Fermé' };
  }
  // Prochains jours d'ouverture (aujourd'hui compris s'il reste au moins deux heures)
  function openDays(s, n) {
    const out = [], now = new Date(), t = nowMin();
    for (let k = 0; out.length < n && k < 14; k++) {
      const d = new Date(now); d.setDate(now.getDate() + k);
      const sl = s[d.getDay()]; if (!sl) continue;
      if (k === 0 && t > sl[sl.length - 1][1] - 120) continue;
      out.push({ d, k });
    }
    return out;
  }
  const dayLabel = ({ d, k }) => k === 0 ? "Aujourd'hui" : k === 1 ? 'Demain' : d.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric' }).replace('.', '');
  const dayLong = ({ d, k }) => k === 0 ? "aujourd'hui" : k === 1 ? 'demain' : d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });

  let toastEl, toastT, off = [];
  function toast(msg) {
    if (!toastEl) { toastEl = document.createElement('div'); toastEl.className = 'demo-toast'; toastEl.setAttribute('role', 'status'); $('.demo-frame').append(toastEl); }
    toastEl.textContent = msg; toastEl.classList.add('on');
    clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove('on'), 2400);
  }
  // Un groupe de pastilles : une seule active à la fois
  function group(el, cb) {
    if (!el) return;
    el.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b || b.disabled || !el.contains(b)) return;
      $$('button', el).forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); });
      cb(b);
    });
  }

  window.demoEnd = function () {
    off.forEach(f => f()); off = [];
    clearTimeout(toastT); if (toastEl) toastEl.classList.remove('on');
  };

  window.demoInit = function (key, page, scroller) {
    demoEnd();
    const d = $('.d', page); if (!d) return;
    const sched = SCHED[key] || SCHED.autre;

    /* ---- ouvert / fermé, jour courant, horloge ---- */
    const live = () => {
      const st = state(sched);
      $$('[data-open]', d).forEach(el => { $('b', el).textContent = st.txt; $('.d-led', el).classList.toggle('off', !st.open); });
      const t = nowMin();
      $$('[data-four] li', d).forEach(li => {
        const x = +li.dataset.t;
        const [c, txt] = t < x - 40 ? ['wait', 'À venir'] : t < x ? ['soon', 'Au four'] : t < x + 75 ? ['hot', 'Encore chaud'] : ['out', 'Sorti'];
        li.dataset.s = c; $('s', li).textContent = txt;
      });
      const ck = $('[data-clock]', d); if (ck) ck.textContent = 'En direct du fournil · il est ' + hm(t);
      const dl = $('[data-deliv]', d);
      if (dl) {
        const rest = 900 - t, wd = new Date().getDay();
        let k = 1; while (k < 8 && !sched[(wd + k) % 7]) k++;
        dl.textContent = sched[wd] && rest > 0
          ? `Encore ${rest >= 60 ? Math.floor(rest / 60) + ' h ' + String(rest % 60).padStart(2, '0') : rest + ' min'} pour être livré aujourd'hui`
          : `Commandé maintenant, livré ${k === 1 ? 'demain' : JOURS[(wd + k) % 7]} matin`;
      }
    };
    live();
    const tick = setInterval(live, 30000); off.push(() => clearInterval(tick));
    const today = new Date().getDay();
    $$('[data-hours] dt', d).forEach(dt => dt.classList.toggle('today', dt.dataset.d.split(' ').includes(String(today))));

    /* ---- navigation à l'intérieur de la maquette ---- */
    const goTo = name => {
      const s = $(`[data-sec="${name}"]`, d); if (!s) return;
      scroller.scrollTo({ top: scroller.scrollTop + s.getBoundingClientRect().top - scroller.getBoundingClientRect().top, behavior: RM ? 'auto' : 'smooth' });
    };
    $$('[data-go],[data-pick]', d).forEach(el => { el.tabIndex = 0; el.setAttribute('role', 'button'); });
    d.addEventListener('click', e => { const g = e.target.closest('[data-go]'); if (g) goTo(g.dataset.go); });
    d.addEventListener('keydown', e => {
      if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[data-go],[data-pick]')) { e.preventDefault(); e.target.click(); }
    });

    /* ---- apparition au défilement ---- */
    if (!RM && 'IntersectionObserver' in window) {
      d.classList.add('rv');
      const io = new IntersectionObserver(es => es.forEach(e => {
        if (!e.isIntersecting) return;
        const el = e.target; io.unobserve(el); el.classList.add('in');
        // une fois apparu, l'élément retrouve ses propres transitions (survol…)
        setTimeout(() => el.removeAttribute('data-rv'), 1500 + 70 * (+el.style.getPropertyValue('--i') || 0));
      }), { root: scroller, rootMargin: '0px 0px -6% 0px', threshold: .05 });
      $$('[data-rv]', d).forEach(el => {
        const sib = [...el.parentElement.children].filter(x => x.hasAttribute('data-rv'));
        el.style.setProperty('--i', sib.indexOf(el)); io.observe(el);
      });
      off.push(() => io.disconnect());
    } else $$('.d-map', d).forEach(m => m.classList.add('in'));

    /* ---- onglets qui filtrent une grille (boulangerie) ---- */
    $$('[data-tabs]', d).forEach(tabs => group(tabs, b => {
      $$('[data-tabbed] > *', tabs.closest('section')).forEach(a => {
        const show = !b.dataset.v || a.dataset.c === b.dataset.v;
        a.classList.toggle('hide', !show); a.classList.remove('pop');
        if (show) { void a.offsetWidth; a.classList.add('pop'); }
      });
    }));

    /* ---- panier à quantités (boulangerie) ---- */
    $$('[data-cart]', d).forEach(c => {
      const upd = () => {
        let tot = 0, n = 0;
        $$('li', c).forEach(li => { const q = +$('output', li).textContent; tot += q * +li.dataset.p; n += q; });
        $('[data-total]', c).textContent = eur(tot); $('[data-ok]', c).disabled = !n;
        return { tot, n };
      };
      c.addEventListener('click', e => {
        const q = e.target.closest('[data-q]');
        if (q) { const o = $('output', q.parentElement); o.textContent = Math.max(0, Math.min(20, +o.textContent + +q.dataset.q)); upd(); return; }
        if (e.target.closest('[data-ok]')) {
          const { tot, n } = upd();
          $('[data-sum]', c).textContent = `${n} article${n > 1 ? 's' : ''}, ${eur(tot)}. ${c.dataset.cart}`;
          $('.d-done', c).hidden = false;
        }
        if (e.target.closest('[data-again]')) { $$('output', c).forEach(o => o.textContent = 0); upd(); $('.d-done', c).hidden = true; }
      });
    });

    /* ---- réservation en trois choix (coiffure, bistrot) ---- */
    $$('[data-rz]', d).forEach(z => {
      const sel = {}, days = openDays(sched, 5), times = z.dataset.times.split('|');
      const gA = $('[data-g=a]', z), gDay = $('[data-g=day]', z), gTime = $('[data-g=time]', z);
      const sum = $('[data-sum]', z), sum0 = sum.textContent, ok = $('[data-ok]', z);
      const hint = () => { const s = document.createElement('span'); s.className = 'd-hint'; s.textContent = "Choisissez d'abord un jour."; gTime.replaceChildren(s); };
      const text = () => z.dataset.fmt.replace('{a}', sel.a).replace('{day}', dayLong(days[sel.day])).replace('{time}', sel.time);
      const upd = () => { const full = sel.a && sel.day != null && sel.time; ok.disabled = !full; sum.textContent = full ? text() + '.' : sum0; };
      gDay.replaceChildren(...days.map((x, i) => btn(dayLabel(x), { i })));
      hint();
      const fillTimes = i => {
        sel.time = null;
        gTime.replaceChildren(...times.map((t, j) => {
          const b = btn(t), [h, m] = t.split(' h ').map(Number);
          // créneaux déjà passés aujourd'hui, et quelques créneaux « déjà pris » pour faire vrai
          b.disabled = (days[i].k === 0 && h * 60 + m <= nowMin() + 30) || (i * 7 + j * 3 + days[i].d.getDate()) % 4 === 0;
          return b;
        }));
      };
      group(gA, b => { sel.a = b.textContent; upd(); });
      group(gDay, b => { sel.day = +b.dataset.i; fillTimes(sel.day); upd(); });
      group(gTime, b => { sel.time = b.textContent; upd(); });
      ok.addEventListener('click', () => { $('[data-sum2]', z).textContent = text() + '.'; $('.d-done', z).hidden = false; });
      $('[data-again]', z).addEventListener('click', () => {
        delete sel.a; delete sel.day; delete sel.time;
        $$('button.on', z).forEach(b => { b.classList.remove('on'); b.setAttribute('aria-pressed', false); });
        hint(); upd(); $('.d-done', z).hidden = true;
      });
    });
    // Coiffure : toucher une ligne de la carte la choisit dans la réservation
    $$('[data-pick]', d).forEach(li => li.addEventListener('click', () => {
      const b = $$('[data-rz] [data-g=a] button', d).find(x => x.textContent === li.dataset.pick);
      if (b) b.click();
      goTo('rdv');
    }));

    /* ---- bande de photos à faire glisser à la souris ---- */
    $$('[data-drag]', d).forEach(s => {
      let x0 = null, l0 = 0;
      s.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') return; x0 = e.clientX; l0 = s.scrollLeft; s.setPointerCapture(e.pointerId); s.classList.add('drag'); });
      s.addEventListener('pointermove', e => { if (x0 != null) s.scrollLeft = l0 - (e.clientX - x0); });
      const up = () => { x0 = null; s.classList.remove('drag'); };
      s.addEventListener('pointerup', up); s.addEventListener('pointercancel', up);
    });

    /* ---- fleuriste : composer un bouquet, panier, abonnement ---- */
    const basket = $('[data-basket]', d);
    if (basket) {
      let n = 0, tot = 0;
      const add = (p, label) => {
        n++; tot += p; $('b', basket).textContent = n;
        basket.classList.remove('bump'); void basket.offsetWidth; basket.classList.add('bump');
        toast(`${label} ajouté · panier ${tot} €`);
      };
      const compo = $('[data-compo]', d), stage = $('.fl-stage', compo), card = $('.fl-card', compo);
      let price = 45, size = 'Le généreux';
      group($('[data-g=mood]', compo), b => {
        compo.dataset.mood = b.dataset.v;
        const i = ['tendre', 'lumineux', 'flamboyant'].indexOf(b.dataset.v);
        $$('.fl-m', stage).forEach((m, j) => m.classList.toggle('on', i === j));
      });
      group($('[data-g=size]', compo), b => {
        price = +b.dataset.v; size = b.textContent;
        stage.style.setProperty('--z', { 25: 1, 45: 1.12, 70: 1.26 }[price]);
        $$('[data-price]', compo).forEach(el => el.textContent = price + ' €');
      });
      $('input', compo).addEventListener('input', e => { const v = e.target.value.trim(); card.textContent = v; card.hidden = !v; });
      $('[data-add]', compo).addEventListener('click', () => add(price, size));
      $$('[data-addp]', d).forEach(b => b.addEventListener('click', () => add(+b.dataset.addp, $('b', b.parentElement).textContent)));
    }
    $$('[data-abo]', d).forEach(a => group($('[data-g=freq]', a), b => {
      $('[data-abo-p]', a).textContent = b.dataset.v + ' €'; $('[data-abo-l]', a).textContent = b.dataset.l;
    }));

    /* ---- bistrot : l'ardoise change selon le jour ---- */
    const tabs = $('[data-days]', d);
    if (tabs) {
      const start = MENUS[today] ? today : today === 0 ? 2 : today === 1 ? 2 : today;
      const draw = day => {
        $('[data-daytitle]', d).textContent = day === today ? "L'ardoise du jour" : "L'ardoise de " + JOURS[day];
        $('[data-menu]', d).replaceChildren(...MENUS[day].map(([name, p], i) => {
          const li = document.createElement('li'); li.style.setProperty('--i', i);
          const s = document.createElement('small'), b = document.createElement('b'), em = document.createElement('em');
          s.textContent = ['Entrée', 'Plat', 'Dessert'][i]; b.textContent = name; em.textContent = p + ' €';
          li.append(s, b, em); return li;
        }));
      };
      tabs.replaceChildren(...Object.keys(MENUS).map(k => {
        const b = btn(JOURS[k].slice(0, 3) + '.', { day: k });
        if (+k === start) { b.classList.add('on'); b.setAttribute('aria-pressed', true); }
        return b;
      }));
      group(tabs, b => draw(+b.dataset.day));
      draw(start);
    }

    /* ---- gabarit libre : couleurs et ton au choix ---- */
    group($('[data-g=pal]', d), b => { d.dataset.pal = b.dataset.v; });
    group($('[data-g=ton]', d), b => { d.dataset.ton = b.dataset.v; requestAnimationFrame(() => fitDemo()); });
  };
})();
