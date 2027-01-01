const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reduit = matchMedia('(prefers-reduced-motion: reduce)').matches;
const garder = { lire(k) { try { return localStorage.getItem(k); } catch { return null; } }, ecrire(k, v) { try { localStorage.setItem(k, v); } catch { /* navigation privée */ } } };

/* ---------- La rue ---------- */
const section = $('#rue'), voile = $('.rue-voile'), replique = $('.replique'), bas = $('.rue-bas');
const REPLIQUES = [[0.9, 3.3, 'Des indices partout.'], [3.9, 6.2, 'Aucun n’a de sens.'], [6.8, 9.3, 'Il suffit de trouver le bon point de vue.']];
const pret = () => { section.classList.add('prete'); replique.textContent = ''; };
async function lancerRue() {
  const test = document.createElement('canvas').getContext('webgl2');
  if (!test) { section.classList.add('sans-3d'); pret(); return; }
  test.getExtension('WEBGL_lose_context')?.loseContext();
  let vu; try { vu = sessionStorage.getItem('intro'); } catch { /* rien */ }
  const demande = new URLSearchParams(location.search).has('intro');
  const intro = !reduit && (demande || !vu) && !location.hash && scrollY < 40;
  if (!intro) section.classList.add('prete');
  try {
    const { ouvrirLaRue } = await import('./rue.js');
    let son; $('.bt-son').addEventListener('click', async (e) => { son ??= await import('./son.js'); const on = son.basculer(); e.target.closest('button').setAttribute('aria-pressed', on); $('.bt-son span').textContent = on ? 'Couper le son' : 'Mettre le son'; });
    const scene = await ouvrirLaRue({
      canvas: $('canvas', section), section, intro, reduit,
      surEtat(e) { if (e > 90) return pret(); const r = REPLIQUES.find(([a, b]) => e > a && e < b), t = r ? r[2] : ''; if (replique.dataset.t !== t) { replique.dataset.t = t; replique.classList.toggle('la', !!t); if (t) replique.textContent = t; } },
      surAllumage() { son?.tonnerre(); replique.classList.remove('la'); pret(); try { sessionStorage.setItem('intro', '1'); } catch { /* rien */ } },
    });
    section.classList.add('en-3d');
    $('.bt-passer').addEventListener('click', () => scene.passer());
    if (import.meta.env.DEV) window.__rue = scene;
  } catch (err) { console.error(err); section.classList.add('sans-3d'); pret(); }
}
const entete = $('.entete');
function surDefilement() {
  entete.classList.toggle('plein', scrollY > Math.max(innerHeight * 0.5, section.offsetHeight - innerHeight * 1.6));
  const h = section.offsetHeight - innerHeight; if (h < 50) return;
  const s = scrollY / h; voile.style.opacity = Math.min(1, Math.max(0, (s - 0.84) / 0.13));
  bas.style.opacity = Math.max(0, 1 - s * 7); bas.style.visibility = s > 0.15 ? 'hidden' : '';
}
addEventListener('scroll', surDefilement, { passive: true }); surDefilement();
$('.bt-porte').addEventListener('click', (e) => {
  const but = $('#une'); if (reduit || section.offsetHeight - innerHeight < 50) return;
  e.preventDefault(); const de = scrollY, a = but.offsetTop, t0 = performance.now(), D = 3400; let stop = false;
  const arret = () => { stop = true; }; addEventListener('wheel', arret, { once: true, passive: true }); addEventListener('touchstart', arret, { once: true, passive: true });
  const pas = (t) => { const x = Math.min(1, (t - t0) / D), k = x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2; scrollTo(0, de + (a - de) * k); if (x < 1 && !stop) requestAnimationFrame(pas); else if (!stop) but.focus({ preventScroll: true }); };
  requestAnimationFrame(pas);
});
lancerRue();

/* ---------- Le tourniquet ---------- */
const tq = $('.tourniquet'), axe = $('.axe', tq), cols = $$('.colonne', tq), PAS = 360 / cols.length;
let angle = 0, vitesse = reduit ? 0 : 0.05, glisse = null, cible = null, vu = false, bouge = 0;
new IntersectionObserver(([e]) => { vu = e.isIntersecting; }).observe(tq);
const poserAxe = () => { axe.style.setProperty('--r', `${angle}deg`); cols.forEach((c, i) => { const d = Math.abs((((angle + i * PAS) % 360) + 540) % 360 - 180); c.style.setProperty('--ombre', Math.min(0.86, d / 105).toFixed(3)); c.toggleAttribute('data-dos', d > 88); }); };
(function tourne() {
  requestAnimationFrame(tourne); if (!vu) return;
  if (cible !== null) { const d = cible - angle; angle += d * 0.1; if (Math.abs(d) < 0.05) { angle = cible; cible = null; } vitesse = 0; }
  else if (!glisse) { angle += vitesse; vitesse *= 0.965; if (!reduit && !tq.matches(':hover, :focus-within') && Math.abs(vitesse) < 0.05) vitesse = 0.05; }
  poserAxe();
})();
poserAxe();
tq.addEventListener('pointerdown', (e) => { glisse = { x: e.clientX, a: angle, d: e.clientX }; cible = null; bouge = 0; });
addEventListener('pointermove', (e) => { if (!glisse) return; const k = e.clientX - glisse.d; glisse.d = e.clientX; bouge += Math.abs(k); angle += k * 0.16; vitesse = k * 0.16; });
for (const t of ['pointerup', 'pointercancel']) addEventListener(t, () => { glisse = null; });
tq.addEventListener('click', (e) => { if (bouge > 8) e.preventDefault(); }, true); tq.addEventListener('dragstart', (e) => e.preventDefault());
const montrer = (i) => { const b = -i * PAS; cible = b + 360 * Math.round((angle - b) / 360); };
cols.forEach((c, i) => c.addEventListener('focusin', (e) => { if (e.target.matches(':focus-visible')) montrer(i); }));
$$('[data-sens]').forEach((b) => b.addEventListener('click', () => { const i = Math.round(-(cible ?? angle) / PAS) + Number(b.dataset.sens) * 2; cible = -i * PAS; }));
$$('.filtres-tq button').forEach((b) => b.addEventListener('click', () => {
  $$('.filtres-tq button').forEach((x) => x.setAttribute('aria-pressed', x === b)); const r = b.dataset.r;
  $$('.livre', tq).forEach((l) => l.classList.toggle('eteint', !!r && l.dataset.r !== r));
  const i = cols.findIndex((c) => $$('.livre', c).some((l) => !r || l.dataset.r === r)); montrer(Math.max(0, i));
}));

/* ---------- L'affaire du jour ---------- */
const aff = $('#affaire'), AFF = JSON.parse($('#donnees-affaires').textContent);
const nu = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/^(le|la|les|l['’]|un|une|the)\s*/, '').replace(/[^a-z0-9]/g, '');
const auj = new Date(), jour = Math.round((Date.UTC(auj.getFullYear(), auj.getMonth(), auj.getDate()) - Date.UTC(2027, 0, 1)) / 864e5), JOUR = Math.max(0, jour);
let num = JOUR, etat;
const CLE = (n) => `affaire-${n}`;
function chargerAffaire(n) { num = n; try { etat = JSON.parse(garder.lire(CLE(n))) || { v: 1, fini: 0 }; } catch { etat = { v: 1, fini: 0 }; } dessinerAffaire(); }
function dessinerAffaire(neuf = false) {
  const A = AFF[num % AFF.length]; $('.aff-no', aff).textContent = num === JOUR ? `Affaire n° ${num + 1}, celle d’aujourd’hui` : `Affaire n° ${num + 1}`;
  $$('.indice', aff).forEach((li, i) => { const ouvert = i < etat.v || etat.fini; li.classList.toggle('ouvert', !!ouvert); li.classList.toggle('neuf', neuf && i === etat.v - 1); $('p', li).textContent = ouvert ? A.i[i] : ''; li.setAttribute('aria-label', ouvert ? `Indice ${i + 1}` : `Indice ${i + 1}, encore caché`); });
  const fin = $('.aff-fin', aff), form = $('form', aff); form.hidden = !!etat.fini; fin.hidden = !etat.fini;
  if (etat.fini) { $('.tampon', fin).textContent = etat.fini > 0 ? 'Résolue' : 'Classée'; $('.aff-rep', fin).innerHTML = ''; const b = document.createElement('strong'); b.textContent = A.t; $('.aff-rep', fin).append(b, ` ${A.a}`);
    $('.aff-score', fin).textContent = etat.fini > 0 ? (etat.fini === 1 ? 'Trouvée au premier indice. Vous étiez sur place ?' : `Trouvée au ${etat.fini}e indice.`) : 'Le coupable court toujours. Il y en aura une autre demain.'; }
  $('.bt-indice', aff).textContent = etat.v < 5 ? 'Un autre indice' : 'Donner ma langue au chat';
}
function avancer(msg) { if (etat.v < 5) etat.v++; else etat.fini = -1; garder.ecrire(CLE(num), JSON.stringify(etat)); dessinerAffaire(true); $('.aff-msg', aff).textContent = etat.fini ? '' : msg; }
$('form', aff).addEventListener('submit', (e) => {
  e.preventDefault(); const c = $('input', aff), v = nu(c.value), A = AFF[num % AFF.length]; if (!v) { $('.aff-msg', aff).textContent = 'Écrivez un titre de livre ou de film.'; return; }
  if ([A.t, ...A.x].some((t) => nu(t) === v)) { etat.fini = etat.v; garder.ecrire(CLE(num), JSON.stringify(etat)); dessinerAffaire(); $('.aff-msg', aff).textContent = ''; } else avancer(`Ce n’est pas « ${c.value.trim()} ». Voici un indice de plus.`);
  c.value = '';
});
$('.bt-indice', aff).addEventListener('click', () => avancer(''));
$('.bt-autre', aff).addEventListener('click', () => { let n; do { n = Math.floor(Math.random() * AFF.length); } while (n === num % AFF.length); chargerAffaire(n); $('input', aff).focus({ preventScroll: true }); });
async function copier(b, texte) { const avant = b.textContent; try { await navigator.clipboard.writeText(texte); b.textContent = 'Copié'; } catch { b.textContent = 'Copie refusée par le navigateur'; } setTimeout(() => { b.textContent = avant; }, 1900); }
$('.bt-partage', aff).addEventListener('click', (e) => { const s = etat.fini; copier(e.target, `L’affaire n° ${num + 1} de L’Art du Polar : ${s > 0 ? `résolue avec ${s} indice${s > 1 ? 's' : ''}` : 'non élucidée'} ${'■'.repeat(s > 0 ? s : 5)}${'□'.repeat(s > 0 ? 5 - s : 0)}\n${location.origin}${location.pathname}#affaire`); });
chargerAffaire(JOUR);

/* ---------- La machine à titres ---------- */
const mac = $('#machine'), M = JSON.parse($('#donnees-machine').textContent), rl = $$('.rouleau', mac), pris = [0, 0, 0], bloque = [false, false, false];
let cov = { scene: 0, pal: 0, auteur: 0 }, tourneMac = false;
const au = (n) => Math.floor(Math.random() * n), phrase = () => `${M.a[pris[0]]} ${M.b[pris[1]]} ${M.c[pris[2]]}`;
function poserCouv() {
  const c = $('.mac-couv', mac), p = M.palettes[cov.pal], t = phrase(); c.style.setProperty('--f', p.f); c.style.setProperty('--e', p.encre);
  $('.couv-art', c).innerHTML = M.scenes[cov.scene][cov.pal]; $('.couv-titre', c).textContent = t; $('.couv-auteur', c).textContent = M.auteurs[cov.auteur]; $('.couv-no', c).textContent = 1 + ((pris[0] * 576 + pris[1] * 24 + pris[2]) % 9999);
  c.style.setProperty('--t', '9.2cqw'); for (let s = 15; s > 6; s -= 0.25) { c.style.setProperty('--t', `${s}cqw`); const e = $('.couv-titre', c), b = $('.couv-bas', c); if (e.scrollWidth <= b.clientWidth + 1 && e.offsetHeight <= c.offsetHeight * 0.235) break; }
}
function rouler(i, duree) {
  const cle = 'abc'[i], r = rl[i], bande = $('.bande', r), n = M[cle].length, but = au(n), suite = [pris[i], ...Array.from({ length: 11 }, () => au(n)), but];
  bande.replaceChildren(...suite.map((k) => { const s = document.createElement('span'); s.textContent = M[cle][k]; return s; })); pris[i] = but;
  const h = bande.firstChild.offsetHeight; const fin = () => { bande.getAnimations().forEach((x) => x.cancel()); bande.replaceChildren(bande.lastChild); };
  if (reduit) { fin(); return Promise.resolve(); }
  return bande.animate([{ transform: 'translateY(0)' }, { transform: `translateY(${-h * 12}px)` }], { duration: duree, easing: 'cubic-bezier(.16,.8,.24,1.04)', fill: 'forwards' }).finished.then(fin);
}
async function tirer() {
  if (tourneMac) return; tourneMac = true; mac.classList.add('tourne');
  await Promise.all([0, 1, 2].filter((i) => !bloque[i]).map((i) => rouler(i, 900 + i * 380)));
  cov = { scene: au(M.scenes.length), pal: au(M.palettes.length), auteur: au(M.auteurs.length) }; poserCouv(); $('.mac-lu', mac).textContent = phrase();
  const c = $('.mac-couv', mac); if (!reduit) c.animate([{ transform: 'rotateY(-95deg) scale(.94)' }, { transform: 'rotateY(0) scale(1)' }], { duration: 620, easing: 'cubic-bezier(.2,.9,.25,1.12)' });
  mac.classList.remove('tourne'); tourneMac = false;
}
$('.bt-tirer', mac).addEventListener('click', tirer);
$$('.garder', mac).forEach((b, i) => b.addEventListener('click', () => { bloque[i] = !bloque[i]; b.setAttribute('aria-pressed', bloque[i]); rl[i].classList.toggle('bloque', bloque[i]); }));
$('.bt-copier', mac).addEventListener('click', (e) => copier(e.target, `« ${phrase()} », de ${M.auteurs[cov.auteur]}. Tiré à la machine à titres de L’Art du Polar.`));
$('.bt-image', mac).addEventListener('click', async () => {
  const W = 1000, H = 1620, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d'), p = M.palettes[cov.pal]; await document.fonts.load('80px "Dela Gothic One"');
  g.fillStyle = p.f; g.fillRect(0, 0, W, H); const im = new Image(); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(M.scenes[cov.scene][cov.pal].replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="1280"')); await im.decode(); g.drawImage(im, 0, 0, W, 1280);
  g.fillStyle = p.encre; g.textBaseline = 'top'; let s = 120, L; const mots = phrase().split(' ');
  for (; s > 40; s -= 2) { g.font = `${s}px "Dela Gothic One"`; L = ['']; for (const m of mots) { const e = L.at(-1); if (e && g.measureText(`${e} ${m}`).width > W - 110) L.push(m); else L[L.length - 1] = e ? `${e} ${m}` : m; } if (L.length * s * 1.08 < 245 && L.every((l) => g.measureText(l).width < W - 100)) break; }
  L.forEach((l, i) => g.fillText(l, 55, 1310 + i * s * 1.08)); g.font = '700 38px "Courier Prime"'; g.fillText(M.auteurs[cov.auteur], 55, H - 62); g.textAlign = 'right'; g.fillText('L’Art du Polar', W - 55, H - 62);
  const a = document.createElement('a'); a.download = 'mon-polar.png'; a.href = cv.toDataURL('image/png'); a.click();
});
rl.forEach((r, i) => { pris[i] = [3, 5, 9][i]; const s = document.createElement('span'); s.textContent = M['abc'[i]][pris[i]]; $('.bande', r).append(s); });
document.fonts.ready.then(poserCouv);

/* ---------- Tirer une piste ---------- */
$('.bt-piste')?.addEventListener('click', async (e) => {
  const b = e.currentTarget; b.disabled = true;
  try { const L = window.__pistes ??= await (await fetch(b.dataset.src)).json(), x = L[au(L.length)], f = $('.piste'); $('a', f).textContent = x.t; $('a', f).href = x.u; $('.piste-src', f).textContent = `${x.h}${x.en ? ', en anglais' : ''}`; f.hidden = false; if (!reduit) f.animate([{ transform: 'translateY(60px) rotate(-5deg)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 480, easing: 'cubic-bezier(.2,.9,.3,1.1)' }); b.textContent = 'Tirer une autre fiche'; }
  catch { b.textContent = 'Le tiroir est coincé. Réessayer'; } b.disabled = false;
});
