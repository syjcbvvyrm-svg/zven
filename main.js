/* =========================================================
   ZVEN — interactions
   ========================================================= */

/* ======= RÉGLAGES À PERSONNALISER ======= */
const CONTACT_EMAIL = "zvenweb@gmail.com";  // ton adresse e-mail
const FORM_ENDPOINT = "https://formspree.io/f/mbgylyry";                    // ex. "https://formspree.io/f/xxxx" pour recevoir les demandes sans passer par la messagerie du visiteur
// Prix de départ de chaque formule, ex. "490 €". Le ticket affiche alors « dès 490 € ».
// Laisse vide ("") pour afficher « sur devis gratuit ».
// « Le coup de neuf » (refaire un site existant) n'a pas de prix à lui : son ticket reprend ces deux-là.
const PRIX = { vitrine: "149,99 €", boutique: "229,99 €" };
// Forfait mensuel en option (hébergement + nom de domaine + petites modifications). Laisse vide ("") pour ne pas l'afficher.
const FORFAIT = "19 €";
/* ======================================== */

const $ = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => [...c.querySelectorAll(s)];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const FINE = matchMedia('(hover:hover) and (pointer:fine)').matches;
const root = document.documentElement;

$('#year').textContent = new Date().getFullYear();
$('#mailText').textContent = CONTACT_EMAIL;

/* ---------------------------------------------------------
   Jour / nuit
--------------------------------------------------------- */
const sign = $('#sign'), modeBtn = $('#modeBtn');
let night = false;
// La nuit, les boutiques de la rue sont fermées : leur pancarte de porte le dit (seuls leurs sites restent allumés)
function doorTags() {
  $$('.dtag').forEach(t => { if (t.textContent !== 'Bientôt') t.textContent = night ? 'Fermé' : 'Ouvert'; });
}
function setTheme(n, x = innerWidth / 2, y = innerHeight / 2) {
  night = n;
  const apply = () => {
    root.dataset.theme = n ? 'night' : 'day';
    sign.classList.toggle('flip', n);
    sign.setAttribute('aria-pressed', n);
    $('#modeTxt').textContent = n ? 'Nuit' : 'Jour';
    doorTags();
    $('meta[name=theme-color]').content = n ? '#0B0D22' : '#F1EADB';
    updateClock();
  };
  if (!document.startViewTransition || RM) return apply();
  const t = document.startViewTransition(apply);
  t.ready.then(() => {
    const r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    root.animate(
      { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`] },
      { duration: 950, easing: 'cubic-bezier(.16,1,.3,1)', pseudoElement: '::view-transition-new(root)' }
    );
  }).catch(() => {});
}
sign.addEventListener('click', e => {
  const r = sign.getBoundingClientRect();
  setTheme(!night, r.left + r.width / 2, r.top + r.height / 2);
  kick(night ? 2.2 : -2.2);
});
modeBtn.addEventListener('click', () => {
  const r = modeBtn.getBoundingClientRect();
  setTheme(!night, r.left + r.width / 2, r.top + r.height / 2);
  kick(1.5);
});

/* ---------------------------------------------------------
   Horloge
--------------------------------------------------------- */
function updateClock() {
  const d = new Date();
  $('#clockTime').textContent = String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
  $('#clockTxt').textContent = night
    ? 'Rideau baissé, lumières éteintes. Votre site, lui, répond encore aux clients.'
    : 'Votre boutique est ouverte. Votre site aussi, et il le restera cette nuit.';
}
updateClock();
setInterval(updateClock, 15000);

/* ---------------------------------------------------------
   Affiche : lignes ajustées à la largeur
--------------------------------------------------------- */
const poster = $('#poster'), rig = $('#rig'), hero = $('#hero');
const POSTER = {
  wide: [{ row: .7, lines: ['Votre boutique', 'ferme à 19h.'] }, { line: 'Votre site, jamais.', hot: true }],
  narrow: [{ line: 'Votre boutique' }, { row: .55, lines: ['ferme', 'à 19h.'] }, { line: 'Votre site,' }, { line: 'jamais.', hot: true }]
};
let posterMode = null;
function mkLine(text, n, hot) {
  const l = document.createElement('span');
  l.className = 'pl' + (hot ? ' hot' : '');
  l.setAttribute('aria-hidden', 'true');
  l.innerHTML = `<span class="pli" style="--n:${n}">${text.replace(/ /g, '&nbsp;')}</span>`;
  return l;
}
function buildPoster() {
  const mode = innerWidth < 760 ? 'narrow' : 'wide';
  if (mode !== posterMode) {
    posterMode = mode;
    poster.textContent = '';
    let n = 0;
    POSTER[mode].forEach(b => {
      if (b.row) {
        const row = document.createElement('span'); row.className = 'prow';
        const col = document.createElement('span'); col.className = 'pcol'; col.dataset.ratio = b.row;
        b.lines.forEach(t => col.appendChild(mkLine(t, n++)));
        row.append(col, rig);
        poster.appendChild(row);
      } else poster.appendChild(mkLine(b.line, n++, b.hot));
    });
  }
  fitPoster();
}
function fitLines(W) {
  poster.style.width = W + 'px';
  $$('.pcol', poster).forEach(c => c.style.width = (W * c.dataset.ratio) + 'px');
  $$('.pl', poster).forEach(l => {
    const target = l.parentElement.classList.contains('pcol') ? W * l.parentElement.dataset.ratio : W;
    l.style.fontSize = '100px';
    const w = l.firstChild.getBoundingClientRect().width || 1;
    l.style.fontSize = (100 * target / w) + 'px';
  });
}
function fitPoster() {
  const cs = getComputedStyle(hero);
  const W0 = hero.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
  const pl = $$('.pli', poster);
  pl.forEach(p => p.style.transition = 'none');
  fitLines(W0);
  const avail = innerHeight - parseFloat(cs.paddingTop) - $('.hero-foot').offsetHeight - parseFloat(cs.paddingBottom) - innerHeight * .05;
  const h = poster.offsetHeight;
  if (h > avail && avail > 200) fitLines(W0 * avail / h);
  const col = $('.pcol', poster), W = poster.clientWidth;
  if (col) {
    const cell = W - col.offsetWidth;
    const sw = Math.min(cell * .8, col.offsetHeight * 1.12);
    rig.style.setProperty('--sw', sw + 'px');
  }
  requestAnimationFrame(() => pl.forEach(p => p.style.transition = ''));
}

/* ---------------------------------------------------------
   Pancarte : pendule
--------------------------------------------------------- */
const swing = $('#swing');
let th = 0, om = 0, awake = false;
function kick(v) { om += v; awake = true; }
rig.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') kick(clamp(e.movementX * .014, -.5, .5)); });
function stepPendulum(dt) {
  if (!awake) return;
  om += (-42 * Math.sin(th) - 1.5 * om) * dt;
  th = clamp(th + om * dt, -1.1, 1.1);
  if (Math.abs(th) < .0008 && Math.abs(om) < .004) { th = 0; om = 0; awake = false; }
  swing.style.transform = `rotate(${th}rad)`;
}

/* ---------------------------------------------------------
   Rideau de fer (chargement)
--------------------------------------------------------- */
const shutter = $('#shutter');
// Safari sur iPhone teinte ses barres avec la couleur des panneaux plein écran et la garde parfois
// après leur départ. Deux liserés à la couleur de la page et un aller-retour d'un pixel la lui font revoir.
const IOS = window.CSS && CSS.supports('-webkit-touch-callout', 'none');
let lastScroll = 0;
addEventListener('scroll', () => { lastScroll = performance.now(); }, { passive: true });
function settleBars(clear = true) {
  if (!IOS) return;
  const nudge = () => {
    if (performance.now() - lastScroll < 250) return;   // la page défile déjà : Safari s'en charge
    const y = scrollY, to = top => scrollTo({ top, behavior: 'instant' });
    to(y + 1);
    setTimeout(() => { if (Math.abs(scrollY - y - 1) < 2) to(y); }, 60);
  };
  if (!clear) return nudge();   // un panneau vient d'arriver : on lui fait seulement prendre sa couleur
  const strips = ['top', 'bottom'].map(side => {
    const i = document.createElement('i');
    i.className = 'bar-reset';
    i.style[side] = 0;
    document.body.append(i);
    return i;
  });
  nudge();
  setTimeout(() => { strips.forEach(i => i.remove()); nudge(); }, 450);
}
// Une fois levé, le rideau sort de la page
const stowShutter = () => {
  if (!shutter.classList.contains('up') || shutter.hidden) return;
  shutter.hidden = true;
  settleBars();
};
shutter.addEventListener('transitionend', e => { if (e.target === shutter) stowShutter(); });
function openShop() {
  // Arrivée sur une ancre (#rue…) : la mise en page a bougé pendant le chargement, on s'y recale
  const nav0 = performance.getEntriesByType('navigation')[0];
  const target = location.hash.length > 1 && document.getElementById(location.hash.slice(1));
  if (target && (!nav0 || nav0.type === 'navigate')) target.scrollIntoView({ behavior: 'instant' });
  shutter.classList.add('up');
  setTimeout(stowShutter, 1500);
  root.classList.remove('loading');
  setTimeout(() => { document.body.classList.add('ready'); }, 350);
  setTimeout(() => { document.body.classList.add('done'); }, 2400);
  setTimeout(() => kick(2.6), 1300);
}
(function preload() {
  // Les polices arrivent sans bloquer la page : on attend leur feuille de style, puis les fichiers eux-mêmes
  const link = $('#fontCss');
  const cssIn = new Promise(r => { if (!link || link.sheet) return r(); link.addEventListener('load', r); link.addEventListener('error', r); });
  const fonts = cssIn.then(() => document.fonts
    ? Promise.all(['900 1em Archivo', '500 1em "DM Mono"', '1em Yellowtail'].map(f => document.fonts.load(f))).then(() => document.fonts.ready)
    : null).catch(() => {});
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const DUR = RM ? 200 : 700, MAX = 4000;
  // Le logo du rideau n'apparaît qu'avec sa police, puis reste lisible un instant avant la levée
  const shown = fonts.then(() => { root.classList.add('fonts-in'); return wait(RM ? 0 : 450); });
  fonts.then(() => { buildPoster(); layoutAll(); });
  // Levée du rideau : après un court temps de pose, dès que les polices sont là (ou au bout de MAX si elles tardent)
  Promise.all([wait(DUR), Promise.race([shown, wait(MAX)])]).then(() => { buildPoster(); layoutAll(); openShop(); });
})();
$('#closeShop').addEventListener('click', () => {
  $('#shTxt').textContent = 'Fermé ! … Non, je plaisante. Votre site, lui, ne ferme jamais.';
  shutter.hidden = false;
  void shutter.offsetWidth;
  shutter.classList.remove('up');
  setTimeout(() => { shutter.classList.add('up'); setTimeout(stowShutter, 1500); }, 2600);
});

/* ---------------------------------------------------------
   Bandeaux défilants
--------------------------------------------------------- */
const bands = $$('.band-track').map(el => {
  const items = el.dataset.items.split('|');
  const unit = items.map(t => `<span>${t}</span>`).join('');
  el.innerHTML = unit.repeat(8);
  return { el, dir: +el.dataset.dir, x: 0, unitW: 0, n: items.length, seen: true };
});
// un bandeau hors de l'écran ne bouge pas : Safari n'a rien à recomposer pendant qu'on défile ailleurs
const bandIO = new IntersectionObserver(es => es.forEach(e => { bands.find(b => b.el === e.target).seen = e.isIntersecting; }));
bands.forEach(b => bandIO.observe(b.el));
function measureBands() {
  bands.forEach(b => {
    const kids = b.el.children; let w = 0;
    for (let i = 0; i < b.n; i++) w += kids[i].getBoundingClientRect().width;
    b.unitW = w || 1;
  });
}

/* ---------------------------------------------------------
   Manifeste : mots qui s'allument
--------------------------------------------------------- */
const mani = $('#mani');
(function split(node) {
  [...node.childNodes].forEach(n => {
    if (n.nodeType === 3) {
      const f = document.createDocumentFragment();
      n.textContent.split(/(\s+)/).forEach(t => {
        if (!t) return;
        if (/^\s+$/.test(t)) return f.appendChild(document.createTextNode(' '));
        const s = document.createElement('span'); s.className = 'w'; s.textContent = t; f.appendChild(s);
      });
      n.replaceWith(f);
    }
  });
})(mani);
const maniBits = $$('.w, .chip', mani);
const stickers = $$('.stk');
// étoile du sticker
(function burst() {
  const pts = [], N = 14;
  for (let i = 0; i < N * 2; i++) {
    const r = i % 2 ? 41 : 50, a = Math.PI * i / N;
    pts.push(`${(50 + r * Math.sin(a)).toFixed(1)}% ${(50 - r * Math.cos(a)).toFixed(1)}%`);
  }
  $('#burst').style.clipPath = `polygon(${pts.join(',')})`;
})();
function updateMani() {
  const r = mani.getBoundingClientRect();
  const p = clamp((innerHeight * .88 - r.top) / (r.height + innerHeight * .3));
  const n = Math.round(p * maniBits.length);
  maniBits.forEach((el, i) => el.classList.toggle('on', i < n));
  stickers.forEach((s, i) => s.classList.toggle('on', p > .3 + i * .22));
}

/* ---------------------------------------------------------
   La rue : défilement horizontal
--------------------------------------------------------- */
const street = $('#rue'), stage = $('#stage'), track = $('#track');
const clouds = $$('.cloud'), ground = $('.ground');
let maxX = 0, curX = 0, tgtX = 0;
function layoutStreet() {
  maxX = Math.max(0, track.offsetWidth - innerWidth);
  street.style.height = (maxX + stage.offsetHeight) + 'px';
}
function updateStreet() {
  const r = street.getBoundingClientRect();
  const span = r.height - stage.offsetHeight;
  tgtX = -clamp(-r.top / (span || 1)) * maxX;
}

/* La rue se parcourt aussi sur le côté : pavé tactile ou molette horizontale, doigt, souris qu'on glisse, flèches du clavier.
   Un pixel sur le côté vaut un pixel de défilement vertical : c'est la même rue, on y entre juste par un autre geste. */
let direct = false, glide = 0, gLast = 0, gT = 0, gV = 0;
let INSTANT = 'instant'; try { scrollTo({ top: scrollY, behavior: 'instant' }); } catch { INSTANT = 'auto'; }
const jump = d => scrollTo({ top: scrollY + d, behavior: INSTANT });
const stopGlide = () => cancelAnimationFrame(glide);
function dragStart(x, t) { stopGlide(); gLast = x; gT = t; gV = 0; direct = true; }
function dragMove(x, t) {
  const dx = gLast - x, dt = Math.max(1, t - gT);
  gV = .7 * (dx / dt) + .3 * gV;          // vitesse lissée, en pixels par milliseconde
  gLast = x; gT = t; jump(dx);
}
function dragEnd(t) {
  direct = false;
  if (RM || t - gT > 90 || Math.abs(gV) < .05) return;      // geste arrêté avant de lâcher : pas d'élan
  let v = clamp(gV, -3, 3), last = performance.now();
  const step = now => {
    const dt = Math.min(34, now - last); last = now;
    jump(v * dt); v *= Math.pow(.996, dt);
    if (Math.abs(v) > .03) glide = requestAnimationFrame(step);
  };
  glide = requestAnimationFrame(step);
}
addEventListener('wheel', stopGlide, { passive: true });
addEventListener('touchstart', stopGlide, { passive: true });

// pavé tactile (deux doigts sur le côté) et molette horizontale ; Maj + molette compte aussi
street.addEventListener('wheel', e => {
  if (e.ctrlKey || !demo.hidden) return;
  let dx = e.deltaX;
  if (e.shiftKey && !dx) dx = e.deltaY;
  else if (Math.abs(dx) <= Math.abs(e.deltaY)) return;        // geste vertical : le navigateur fait défiler tout seul
  e.preventDefault();                                          // sinon le navigateur y voit « page précédente »
  jump(dx * (e.deltaMode === 1 ? 32 : 1));
}, { passive: false });

// doigt : la scène ne laisse au navigateur que le défilement vertical (touch-action dans la feuille de style)
let tX = 0, tY = 0, tDir = 0;      // 0 : pas encore décidé, 1 : sur le côté, -1 : vertical ou plusieurs doigts
stage.addEventListener('touchstart', e => {
  if (e.touches.length !== 1) { tDir = -1; return; }
  tX = e.touches[0].clientX; tY = e.touches[0].clientY; tDir = 0;
}, { passive: true });
stage.addEventListener('touchmove', e => {
  if (tDir < 0 || e.touches.length !== 1) return;
  const x = e.touches[0].clientX, y = e.touches[0].clientY;
  if (!tDir) {
    const ax = Math.abs(x - tX), ay = Math.abs(y - tY);
    if (ax < 8 && ay < 8) return;
    tDir = ax > ay ? 1 : -1;
    if (tDir < 0) return;
    dragStart(x, e.timeStamp);
  }
  if (e.cancelable) e.preventDefault();
  dragMove(x, e.timeStamp);
}, { passive: false });
const touchEnd = e => { if (tDir === 1) dragEnd(e.timeStamp); tDir = 0; };
stage.addEventListener('touchend', touchEnd);
stage.addEventListener('touchcancel', touchEnd);

// souris : on attrape la rue et on la tire ; un vrai clic sur une vitrine reste un clic
if (FINE) {
  let mX = 0, mDown = false, mDrag = false;
  stage.addEventListener('mousedown', e => {
    if (e.button || e.target.closest('input,textarea,select,[contenteditable]')) return;
    mDown = true; mDrag = false; mX = e.clientX;
  });
  addEventListener('mousemove', e => {
    if (!mDown) return;
    if (!mDrag) {
      if (Math.abs(e.clientX - mX) < 6) return;
      mDrag = true; root.classList.add('dragging'); getSelection().removeAllRanges(); dragStart(e.clientX, e.timeStamp);
    }
    e.preventDefault(); dragMove(e.clientX, e.timeStamp);
  });
  addEventListener('mouseup', e => {
    if (!mDown) return; mDown = false;
    if (mDrag) { root.classList.remove('dragging'); dragEnd(e.timeStamp); }
  });
  stage.addEventListener('click', e => { if (mDrag) { mDrag = false; e.preventDefault(); e.stopPropagation(); } }, true);
  stage.addEventListener('dragstart', e => e.preventDefault());
}

// flèches gauche et droite, tant que la rue occupe l'écran et qu'on n'est pas en train d'écrire
addEventListener('keydown', e => {
  if ((e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') || e.altKey || e.metaKey || e.ctrlKey) return;
  if (!demo.hidden || menu.classList.contains('open')) return;
  const el = document.activeElement;
  if (el && (/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) || el.isContentEditable)) return;
  const r = street.getBoundingClientRect();
  if (r.top > innerHeight * .4 || r.bottom < innerHeight * .6) return;
  e.preventDefault(); stopGlide();
  scrollBy({ top: (e.key === 'ArrowRight' ? 1 : -1) * innerWidth * .6, behavior: RM ? 'auto' : 'smooth' });
});

/* ---------------------------------------------------------
   Titres : apparition mot par mot
--------------------------------------------------------- */
$$('.split').forEach(h => {
  let n = 0;
  h.innerHTML = h.innerHTML.split(/\s+/).filter(Boolean).map(w => `<span class="sw"><span style="--n:${n++}">${w}</span></span>`).join(' ');
});
const io = new IntersectionObserver(es => es.forEach(e => {
  if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
}), { threshold: .3 });
$$('.split').forEach(el => io.observe(el));

/* ---------------------------------------------------------
   Avant / après
--------------------------------------------------------- */
const ba = $('#ba'), baRange = $('#baRange');
let baUser = false;
function setBA(p) { p = clamp(p, 2, 98); ba.style.setProperty('--p', p + '%'); baRange.value = p; }
function baFromEvent(e) { const r = ba.getBoundingClientRect(); setBA((e.clientX - r.left) / r.width * 100); }
ba.addEventListener('pointerdown', e => { baUser = true; ba.setPointerCapture(e.pointerId); baFromEvent(e); });
ba.addEventListener('pointermove', e => { if (ba.hasPointerCapture(e.pointerId)) baFromEvent(e); });
baRange.addEventListener('input', () => { baUser = true; setBA(+baRange.value); });
ba.addEventListener('keydown', e => {
  if (e.key === 'ArrowLeft') { baUser = true; setBA(+baRange.value - 4); }
  if (e.key === 'ArrowRight') { baUser = true; setBA(+baRange.value + 4); }
});
new IntersectionObserver((es, o) => es.forEach(e => {
  if (!e.isIntersecting) return; o.disconnect();
  if (RM) return;
  const keys = [[0, 50], [.3, 80], [.75, 14], [1, 40]], t0 = performance.now();
  (function demo(now) {
    if (baUser) return;
    const t = clamp((now - t0) / 2600);
    let i = 0; while (i < keys.length - 2 && t > keys[i + 1][0]) i++;
    const [ta, va] = keys[i], [tb, vb] = keys[i + 1];
    const k = clamp((t - ta) / (tb - ta)), s = k * k * (3 - 2 * k);
    setBA(va + (vb - va) * s);
    if (t < 1) requestAnimationFrame(demo);
  })(t0);
}), { threshold: .55 }).observe(ba);

/* ---------------------------------------------------------
   Ticket de caisse
--------------------------------------------------------- */
const FORMULES = {
  vitrine: { name: 'La vitrine', sub: 'Site une page', items: ['Design sur mesure', 'Version mobile', 'Horaires, adresse, plan', "Bouton d'appel direct", 'Référencement local', 'Fiche Google optimisée', 'Mise en ligne'] },
  boutique: { name: 'La boutique', sub: "Site complet, jusqu'à 5 pages", items: ['Design sur mesure', 'Version mobile', 'Galerie, carte ou catalogue', 'Formulaire ou réservation', 'Fiche Google optimisée', 'Domaine + hébergement (1 an)', 'Mise en ligne'] },
  neuf: { name: 'Le coup de neuf', sub: 'Votre site actuel, refait à neuf', choix: [['1 PAGE', 'vitrine'], ['5 PAGES', 'boutique']], items: ['Audit du site actuel', 'Nouveau design complet', 'Reprise de vos contenus', 'Version mobile', 'Même adresse web conservée', 'Fiche Google optimisée', 'Mise en ligne'] }
};
const paper = $('#paper');
let ticketNo = 0, printTimer;
function barcode() {
  let s = '', seed = 7 + ticketNo * 13;
  for (let i = 0; i < 46; i++) { seed = (seed * 9301 + 49297) % 233280; const w = 1 + Math.floor(seed / 233280 * 4); s += `<i style="width:${w}px;margin-right:${1 + (seed % 3)}px"></i>`; }
  return s;
}
function receiptHTML(key) {
  const f = FORMULES[key], d = new Date();
  const date = d.toLocaleDateString('fr-FR') + ' ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
  const rows = [
    `<div class="r-c r-logo">Zven</div>`,
    `<div class="r-c">Sites web pour commerçants</div>`,
    `<div class="r-sep"></div>`,
    `<div class="r-meta"><span>Ticket n° ${String(ticketNo).padStart(4, '0')}</span><span>${date}</span></div>`,
    `<div class="r-sep"></div>`,
    `<div class="r-name">${f.name}</div>`,
    `<div>${f.sub}</div>`,
    `<div class="r-sep"></div>`,
    ...f.items.map(t => `<div class="rl"><span>1 × ${t}</span><i></i><span>inclus</span></div>`),
    `<div class="r-sep"></div>`,
    `<div class="rl zero"><span>Jargon technique</span><i></i><span>0,00 €</span></div>`,
    `<div class="rl zero"><span>Frais cachés</span><i></i><span>0,00 €</span></div>`,
    `<div class="rl zero"><span>Modèle tout fait</span><i></i><span>0,00 €</span></div>`,
    `<div class="r-sep"></div>`,
    ...(f.choix && f.choix.every(c => PRIX[c[1]])
      // refaire un site : le même prix qu'un site neuf, en une page ou en cinq
      ? [...f.choix.map(([label, k]) => `<div class="rl r-total"><span>TOTAL ${label}</span><i></i><span>dès ${PRIX[k]}</span></div>`),
        `<div class="r-c r-fine">Le même prix qu'un site neuf. Devis précis gratuit.</div>`]
      : [`<div class="rl r-total"><span>TOTAL</span><i></i><span>${PRIX[key] ? 'dès ' + PRIX[key] : 'sur devis gratuit'}</span></div>`,
        ...(PRIX[key] ? [`<div class="r-c r-fine">Prix de départ. Devis précis gratuit.</div>`] : [])]),
    ...(FORFAIT ? [`<div class="r-sep"></div>`, `<div class="rl r-opt"><span>Option suivi mensuel</span><i></i><span>${FORFAIT}/mois</span></div>`, `<div class="r-c r-fine">Hébergement, domaine, modifications.</div>`] : []),
    `<div class="r-bar">${barcode()}</div>`,
    `<div class="r-c">*** Merci de votre visite ***</div>`,
    `<a class="r-cta" href="#contact" data-formule="${f.name}">Demander ce devis →</a>`
  ];
  return rows.map((r, i) => r.replace(/^<(\w+)/, `<$1 style="--n:${i}"`)).join('');
}
function printReceipt(key, instant) {
  clearTimeout(printTimer);
  ticketNo++;
  const feed = () => { paper.innerHTML = receiptHTML(key); void paper.offsetHeight; paper.classList.remove('retract'); paper.classList.add('printed'); };
  if (instant) { paper.classList.add('retract'); paper.classList.remove('printed'); void paper.offsetHeight; return feed(); }
  paper.classList.remove('printed'); paper.classList.add('retract');
  printTimer = setTimeout(feed, 340);
}
$$('.rc-switch button').forEach(b => b.addEventListener('click', () => {
  $$('.rc-switch button').forEach(x => x.setAttribute('aria-checked', x === b));
  printReceipt(b.dataset.f);
}));
// La FAQ reprend le montant du forfait ; sans forfait, ses questions disparaissent
$$('[data-forfait]').forEach(el => el.textContent = FORFAIT);
if (!FORFAIT) $$('.q-forfait').forEach(el => el.hidden = true);
(function faqPrix() {
  const p = [PRIX.vitrine && `une vitrine d'une page démarre à ${PRIX.vitrine}`, PRIX.boutique && `un site complet, jusqu'à 5 pages, à ${PRIX.boutique}`].filter(Boolean);
  if (!p.length && !FORFAIT) return;
  const el = $('#faqPrix'); el.hidden = false;
  el.textContent = [p.length && (p.join(', ') + '.').replace(/^./, c => c.toUpperCase()), p.length && 'Vous avez déjà un site à refaire ? Ce sont les mêmes prix.', FORFAIT && `En option : ${FORFAIT} par mois pour l'hébergement, le nom de domaine et les petites modifications.`].filter(Boolean).join(' ');
})();
paper.classList.add('retract');
new IntersectionObserver((es, o) => es.forEach(e => { if (e.isIntersecting) { o.disconnect(); printReceipt('vitrine', true); } }), { threshold: .2 }).observe($('.printer'));
paper.addEventListener('click', e => {
  const a = e.target.closest('[data-formule]'); if (!a) return;
  const m = $('#form textarea');
  if (!m.value) m.value = `La formule « ${a.dataset.formule} » m'intéresse.`;
});

/* ---------------------------------------------------------
   Questions
--------------------------------------------------------- */
$$('.q button').forEach(b => b.addEventListener('click', () => {
  const q = b.parentElement, open = !q.classList.contains('open');
  $$('.q.open').forEach(o => { o.classList.remove('open'); $('button', o).setAttribute('aria-expanded', false); });
  q.classList.toggle('open', open); b.setAttribute('aria-expanded', open);
}));

/* ---------------------------------------------------------
   Contact
--------------------------------------------------------- */
const form = $('#form'), cycle = $('#cycle');
const PROJETS = ['créer mon premier site', 'refaire mon site', "en discuter d'abord"];
let projet = 0;
cycle.addEventListener('click', () => {
  projet = (projet + 1) % PROJETS.length;
  $('span', cycle).textContent = PROJETS[projet];
  cycle.classList.toggle('spin');
});
const sizer = document.createElement('span');
sizer.style.cssText = 'position:absolute;visibility:hidden;white-space:pre;left:-9999px;top:0';
document.body.appendChild(sizer);
function sizeInput(i) {
  const cs = getComputedStyle(i);
  ['fontFamily','fontSize','fontWeight','fontStretch','letterSpacing'].forEach(k => sizer.style[k] = cs[k]);
  sizer.textContent = i.value || i.placeholder;
  i.style.width = Math.ceil(sizer.getBoundingClientRect().width + 8) + 'px';
}
const inputs = $$('input', form);
inputs.forEach(i => i.addEventListener('input', () => { i.classList.remove('bad'); sizeInput(i); }));
form.addEventListener('submit', async e => {
  e.preventDefault();
  const bad = inputs.filter(i => i.required && (!i.value.trim() || (i.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(i.value))));
  inputs.forEach(i => i.classList.toggle('bad', bad.includes(i)));
  if (bad.length) { bad[0].focus(); return; }
  const data = Object.fromEntries(new FormData(form)); data.projet = PROJETS[projet];
  const ok = () => { form.hidden = true; $('#formOk').hidden = false; };
  if (FORM_ENDPOINT) {
    data._subject = 'Demande de site — ' + (data.commerce || data.nom);
    const send = $('.send', form);
    if (send.disabled) return;
    send.disabled = true;   // pas de double envoi pendant que la demande part
    try {
      const r = await fetch(FORM_ENDPOINT, { method: 'POST', headers: { Accept: 'application/json', 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
      if (!r.ok) throw 0;
      $('#formOk p').textContent = 'Votre demande est bien partie. Je vous réponds sous 24 h.';
      ok();
    } catch { send.disabled = false; $('#formNote').textContent = "L'envoi a échoué. Écrivez-moi directement à " + CONTACT_EMAIL; }
  } else {
    const body = `Bonjour,\n\nJe m'appelle ${data.nom}. Je tiens ${data.commerce || '(commerce non précisé)'} et j'aimerais ${data.projet}.\nVous pouvez me répondre à ${data.email}.\n\n${data.message || ''}`;
    location.href = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent('Demande de site — ' + (data.commerce || data.nom))}&body=${encodeURIComponent(body)}`;
    ok();
  }
});
const mailBtn = $('#mailBtn');
mailBtn.addEventListener('click', async () => {
  try { await navigator.clipboard.writeText(CONTACT_EMAIL); $('#mailText').textContent = 'Adresse copiée !'; }
  catch { location.href = 'mailto:' + CONTACT_EMAIL; return; }
  setTimeout(() => $('#mailText').textContent = CONTACT_EMAIL, 1600);
});

/* ---------------------------------------------------------
   La vôtre : la boutique au nom du visiteur
   Lien personnalisé : ?pour=Boulangerie+Martin&m=boulangerie
   (m = boulangerie | coiffure | fleuriste | restaurant | autre)
--------------------------------------------------------- */
const TRADES = {
  boulangerie: { label: 'Boulangerie', kind: 'Boulangerie artisanale', btn: 'Nos horaires', demo: 'bake', re: /boulang|p[aâ]tiss|fournil|\bpain/i },
  coiffure: { label: 'Salon de coiffure', kind: 'Coiffure · sur rendez-vous', btn: 'Réserver', demo: 'hair', re: /coiff|barb|hair|salon/i },
  fleuriste: { label: 'Fleuriste', kind: 'Fleuriste · bouquets du jour', btn: 'Commander', demo: 'flower', re: /fleur|flor|p[ée]tale|bouquet/i },
  restaurant: { label: 'Restaurant', kind: 'Restaurant · cuisine maison', btn: 'Réserver', demo: 'bistro', re: /resto|restau|bistro|brasserie|pizz|caf[ée]|cr[êe]p|traiteur|cuisine|\btable/i },
  autre: { label: 'Commerce', kind: 'Ouvert en ligne, 24 h / 24', btn: 'Nous trouver', demo: 'autre' }
};
const youEl = $('#you'), youInput = $('#youName'), youVit = $('#youVit'), youSign = $('#youSign'), youCopy = $('#youCopy');
const you = { name: '', trade: 'autre', locked: false };
const slug = t => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 30) || 'votre-commerce';
function fitSign() {
  youSign.style.transform = '';
  const w = youSign.offsetWidth, max = youSign.parentElement.clientWidth * .88;
  if (w > max) youSign.style.transform = `scale(${max / w})`;
}
function fitYouTitle() {
  // plus grand corps possible sans couper un mot ni déborder de la vitrine
  const title = $('#youTitle'), box = title.parentElement, mini = box.parentElement;
  if (!mini.clientHeight) return;
  for (const fs of [3, 2.6, 2.3, 2, 1.8, 1.6, 1.45, 1.3, 1.15, 1, .9]) {
    title.style.setProperty('--fs', fs + 'em');
    if (title.scrollWidth <= title.clientWidth + 1 && box.offsetHeight <= mini.clientHeight * .86) break;
  }
}
function renderYou() {
  const name = you.name.trim(), built = !!name, was = youEl.className;
  if (!you.locked) you.trade = Object.keys(TRADES).find(k => TRADES[k].re && TRADES[k].re.test(name)) || 'autre';
  const t = TRADES[you.trade], cls = 'shop s-you' + (built ? ' built t-' + you.trade : '');
  if (cls !== was.replace(' pop', '')) {
    youEl.className = cls;
    if (built && !RM) { void youEl.offsetWidth; youEl.classList.add('pop'); }
  }
  youSign.textContent = built ? name : 'Votre enseigne ici';
  $('#youUrl').textContent = slug(name) + '.fr';
  $('#youKind').textContent = t.kind;
  $('#youBtn').textContent = t.btn;
  $('#youTitle').textContent = name;
  $('#youTag').textContent = built ? (night ? 'Fermé' : 'Ouvert') : 'Bientôt';
  $('#youCapName').textContent = built ? name : 'La vôtre';
  $('#youCapKind').textContent = built ? t.label : 'À inventer ensemble';
  $('#youCapTag').hidden = !built;
  youCopy.hidden = !built;
  $$('.you-trades button').forEach(b => b.setAttribute('aria-checked', built && b.dataset.t === you.trade));
  if (built) {
    youVit.setAttribute('role', 'button'); youVit.tabIndex = 0;
    youVit.setAttribute('aria-label', 'Voir un exemple de site complet pour ' + name);
    youVit.dataset.cursor = 'Entrer';
  } else { youVit.removeAttribute('role'); youVit.removeAttribute('tabindex'); youVit.removeAttribute('aria-label'); delete youVit.dataset.cursor; }
  fitSign(); fitYouTitle();
  // le formulaire de contact reprend le nom, tant que le visiteur ne l'a pas écrit lui-même
  const fc = form.elements.commerce;
  if (!fc.dataset.user) { fc.value = name; sizeInput(fc); }
}
youInput.addEventListener('input', () => { you.name = youInput.value.slice(0, 34); renderYou(); });
youInput.addEventListener('keydown', e => { if (e.key === 'Enter') youInput.blur(); });
$$('.you-trades button').forEach(b => b.addEventListener('click', () => {
  you.trade = b.dataset.t; you.locked = true;
  if (!you.name.trim()) { youInput.focus(); $$('.you-trades button').forEach(x => x.setAttribute('aria-checked', x === b)); return; }
  renderYou();
}));
form.elements.commerce.addEventListener('input', e => { e.target.dataset.user = 1; });
youCopy.addEventListener('click', async () => {
  const url = location.origin + location.pathname + '?pour=' + encodeURIComponent(you.name.trim()).replace(/%20/g, '+') + '&m=' + you.trade;
  try { await navigator.clipboard.writeText(url); youCopy.textContent = 'Lien copié !'; }
  catch { youCopy.textContent = 'Copie impossible ici'; }
  setTimeout(() => youCopy.textContent = 'Copier le lien de cette vitrine', 1800);
});
function goToShop(el) {
  const top = street.getBoundingClientRect().top + scrollY;
  const x = el.offsetLeft + el.offsetWidth / 2 - innerWidth / 2;
  scrollTo({ top: top + clamp(x, 0, maxX), behavior: RM ? 'auto' : 'smooth' });
}
// arrivée par un lien personnalisé
(function fromLink() {
  const qs = new URLSearchParams(location.search);
  const pour = (qs.get('pour') || '').replace(/[_\s]+/g, ' ').trim().slice(0, 34);
  if (!pour) return;
  you.name = pour; youInput.value = pour;
  const m = qs.get('m'); if (TRADES[m]) { you.trade = m; you.locked = true; }
  renderYou();
  $('#shTxt').textContent = `Bonjour ${pour}, on lève le rideau…`;
  const link = $('.hero-cta .link');
  link.textContent = `Voir la vitrine de ${pour}`;
  link.addEventListener('click', e => { e.preventDefault(); goToShop(youEl); });
})();

/* ---------------------------------------------------------
   Vitrines : on entre voir le site en entier
--------------------------------------------------------- */
const DEMOS = {
  bake: { brand: 'Maison Lemoine', url: 'maison-lemoine.fr' },
  hair: { brand: 'Atelier Nova', url: 'atelier-nova.fr' },
  flower: { brand: 'Pétale', url: 'petale-fleurs.fr' },
  bistro: { brand: 'Chez Simone', url: 'chez-simone.fr' },
  autre: { brand: 'Votre commerce', url: 'votre-commerce.fr' }
};
const demo = $('#demo'), demoPage = $('#demoPage'), demoScroll = $('#demoScroll');
let demoFrom = null, demoName = '', demoBusy = false;
const FULL = 'inset(0px 0px 0px 0px round 0px)';
function rectClip(el) {
  const r = el.getBoundingClientRect();
  return `inset(${r.top}px ${innerWidth - r.right}px ${innerHeight - r.bottom}px ${r.left}px round 8px)`;
}
function fitDemo() {
  const d = $('.d', demoPage); if (!d) return;
  const em = parseFloat(getComputedStyle(d).fontSize);
  $$('[data-fit]', demoPage).forEach(el => {
    const s = el.firstElementChild;
    el.style.fontSize = '100px';
    const w = s.getBoundingClientRect().width || 1;
    el.style.fontSize = Math.min(+el.dataset.fit * em, 100 * el.clientWidth * .98 / w) + 'px';
  });
}
function openDemo(key, from, custom) {
  const tpl = $('#demo-' + key); if (!tpl || demoBusy) return;
  demoFrom = from; demoName = custom || DEMOS[key].brand;
  demoPage.replaceChildren(tpl.content.cloneNode(true));
  if (custom) $$('[data-brand]', demoPage).forEach(el => el.textContent = custom);
  $$('[data-fit]', demoPage).forEach(el => {
    const s = document.createElement('span'); s.style.display = 'inline-block'; s.textContent = el.textContent; el.replaceChildren(s);
  });
  $('#demoUrl').textContent = custom ? slug(custom) + '.fr' : DEMOS[key].url;
  $('#demoTag').textContent = custom ? 'Exemple à votre nom' : 'Concept fictif';
  $('#demoCta span').textContent = custom ? 'Je veux ce site pour de vrai' : 'Je veux le même pour mon commerce';
  demo.hidden = false; root.classList.add('locked'); demoScroll.scrollTop = 0;
  fitDemo();
  if (window.demoInit) demoInit(key, demoPage, demoScroll);
  if (!RM && from) demo.animate({ clipPath: [rectClip(from), FULL] }, { duration: 750, easing: 'cubic-bezier(.16,1,.3,1)' });
  $('#demoClose').focus({ preventScroll: true });
  setTimeout(() => settleBars(false), 300);
}
function closeDemo(after) {
  if (demo.hidden || demoBusy) return;
  const end = () => {
    demoBusy = false; demo.hidden = true; root.classList.remove('locked'); if (window.demoEnd) demoEnd(); demoPage.textContent = '';
    if (after) after(); else { if (demoFrom) demoFrom.focus({ preventScroll: true }); settleBars(); }
  };
  if (RM || !demoFrom || after) return end();
  demoBusy = true;
  demo.animate({ clipPath: [FULL, rectClip(demoFrom)] }, { duration: 420, easing: 'cubic-bezier(.7,0,.3,1)' }).finished.then(end, end);
}
function demoTrigger(v) {
  if (v === youVit) { if (you.name.trim()) openDemo(TRADES[you.trade].demo, v, you.name.trim()); }
  else openDemo(v.dataset.demo, v);
}
$$('.vit[data-demo]').concat(youVit).forEach(v => {
  v.addEventListener('click', () => demoTrigger(v));
  v.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); demoTrigger(v); } });
  const door = $('.door', v.parentElement);
  if (door) { door.style.cursor = 'pointer'; door.addEventListener('click', () => demoTrigger(v)); }
});
$('#demoClose').addEventListener('click', () => closeDemo());
addEventListener('keydown', e => { if (e.key === 'Escape') closeDemo(); });
$('#demoCta').addEventListener('click', e => {
  e.preventDefault();
  closeDemo(() => {
    const m = form.elements.message;
    if (!m.value) m.value = `J'ai vu l'exemple « ${demoName} » et j'aimerais un site dans cet esprit.`;
    $('#contact').scrollIntoView();
  });
});

/* ---------------------------------------------------------
   Titres ajustés + mot géant du pied de page
--------------------------------------------------------- */
function fitTitles() {
  $$('.fit').forEach(el => {
    const s = el.firstElementChild;
    el.style.fontSize = '100px';
    el.style.fontSize = Math.min(100 * el.clientWidth / s.getBoundingClientRect().width, innerHeight * .5) + 'px';
  });
}
const word = $('#word'), letters = $$('span', word);
let wordX = null, wordSeen = false;
function fitWord() {
  letters.forEach(l => l.style.setProperty('--w', 90));
  word.style.fontSize = '100px';
  const w = letters.reduce((a, l) => a + l.getBoundingClientRect().width, 0) || 1;
  word.style.fontSize = (100 * (word.clientWidth * .98) / w) + 'px';
}
$('#foot').addEventListener('pointermove', e => { wordX = e.clientX; });
$('#foot').addEventListener('pointerleave', () => { wordX = null; });
new IntersectionObserver(es => es.forEach(e => wordSeen = e.isIntersecting)).observe(word);
function updateWord(t) {
  if (!wordSeen) return;
  const W = innerWidth, near = wordX !== null && FINE;
  const mids = near ? letters.map(l => { const r = l.getBoundingClientRect(); return r.left + r.width / 2; }) : null;
  letters.forEach((l, i) => {
    let v;
    if (near) {
      const d = Math.abs(wordX - mids[i]) / W;
      v = 62 + 63 * Math.pow(clamp(1 - d * 2.4), 1.6);
    } else v = 92 + 30 * Math.sin(t / 900 - i * .9);
    const cur = parseFloat(l.style.getPropertyValue('--w')) || 90;
    l.style.setProperty('--w', (cur + (v - cur) * .12).toFixed(2));
  });
}

/* ---------------------------------------------------------
   Étiquette curseur + boutons aimantés
--------------------------------------------------------- */
const cursor = $('#cursor');
let cx = 0, cy = 0, mx = 0, my = 0;
if (FINE) {
  addEventListener('pointermove', e => {
    mx = e.clientX; my = e.clientY;
    const t = e.target.closest ? e.target.closest('[data-cursor]') : null;
    cursor.classList.toggle('on', !!t);
    if (t) $('span', cursor).textContent = t.dataset.cursor;
  }, { passive: true });
  $$('.magnet').forEach(m => {
    m.addEventListener('pointermove', e => {
      const r = m.getBoundingClientRect();
      m.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * .22}px,${(e.clientY - r.top - r.height / 2) * .3}px)`;
    });
    m.addEventListener('pointerleave', () => { m.style.transform = ''; });
  });
}

/* ---------------------------------------------------------
   Menu mobile + nav
--------------------------------------------------------- */
const menu = $('#menu'), menuBtn = $('#menuBtn'), nav = $('#nav');
function toggleMenu(o) {
  menu.classList.toggle('open', o);
  menuBtn.setAttribute('aria-expanded', o);
  menuBtn.textContent = o ? 'Fermer' : 'Menu';
}
menuBtn.addEventListener('click', () => { const o = !menu.classList.contains('open'); toggleMenu(o); if (!o) settleBars(); });
$$('a', menu).forEach(a => a.addEventListener('click', () => toggleMenu(false)));
// la nuit ne tombe que sur le haut de page et la rue : la barre du haut prend leurs couleurs quand elle passe dessus
const nightZones = new Set();
const nightIO = new IntersectionObserver(es => {
  es.forEach(e => e.isIntersecting ? nightZones.add(e.target) : nightZones.delete(e.target));
  nav.classList.toggle('over-night', nightZones.size > 0);
}, { rootMargin: '0px 0px -93% 0px' });
[$('#hero'), street].forEach(z => nightIO.observe(z));


/* ---------------------------------------------------------
   Boucle principale
--------------------------------------------------------- */
function layoutAll() {
  layoutStreet(); measureBands(); fitTitles(); fitWord(); inputs.forEach(sizeInput);
  updateStreet(); curX = tgtX;
}
let lastY = scrollY, vel = 0, lastT = performance.now(), rz, lastW = innerWidth;
addEventListener('resize', () => {
  // Sur iPhone, Safari déclenche « resize » chaque fois que ses barres se replient en plein défilement :
  // tout remesurer à ce moment-là fige la page et fait sauter la rue. Seule une vraie largeur nouvelle compte.
  if (!FINE && innerWidth === lastW) return;
  lastW = innerWidth;
  clearTimeout(rz); rz = setTimeout(() => { buildPoster(); layoutAll(); fitSign(); fitYouTitle(); if (!demo.hidden) fitDemo(); }, 120); });
addEventListener('load', () => { buildPoster(); layoutAll(); });

function frame(now) {
  const dt = Math.min(.05, (now - lastT) / 1000); lastT = now;
  const y = scrollY, dy = y - lastY; lastY = y;
  vel += (dy - vel) * .18;

  if (FINE) { cx += (mx - cx) * .22; cy += (my - cy) * .22; cursor.style.transform = `translate3d(${cx}px,${cy}px,0)`; }
  // pendant qu'un site de boutique est ouvert par-dessus, la page derrière ne bouge plus
  if (!demo.hidden) { requestAnimationFrame(frame); return; }

  if (dy) {
    if (y < innerHeight * 1.2) kick(clamp(dy * .0035, -.35, .35));
    nav.classList.toggle('hide', dy > 0 && y > innerHeight * .6 && !menu.classList.contains('open'));
    updateMani(); updateStreet();
  }
  stepPendulum(dt);

  // bandeaux
  bands.forEach(b => {
    if (!b.seen) return;
    b.x += (70 + Math.abs(vel) * 9) * dt * (vel < -1 ? -1 : 1) * b.dir * -1;
    b.x = ((b.x % b.unitW) + b.unitW) % b.unitW;
    b.el.style.transform = `translate3d(${-b.x - b.unitW}px,0,0)`;
  });

  // rue
  if (Math.abs(tgtX - curX) > .05) {
    // la rue suit le défilement de près (même vitesse à 60 ou 120 images/s), pour ne pas donner l'impression de traîner
    curX = Math.abs(tgtX - curX) < .5 || RM || direct ? tgtX : curX + (tgtX - curX) * (1 - Math.exp(-dt * 24));   // tirée à la main, la rue colle au geste
    track.style.transform = `translate3d(${curX}px,0,0)`;
    clouds.forEach((c, i) => c.style.transform = `translate3d(${curX * (.12 + i * .06)}px,0,0)`);
    ground.style.setProperty('--gx', (((curX % 150) + 150) % 150) + 'px');
  }

  updateWord(now);
  requestAnimationFrame(frame);
}
updateMani();
requestAnimationFrame(frame);
