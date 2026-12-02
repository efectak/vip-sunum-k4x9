// Ana sayfanın kaydırma animasyonları: yumuşak (kütleli) tekerlek kaydırması, kaydırınca beliren öğeler ve
// kaydırmaya bağlı kayma (paralaks). Dokunmatik ekranda yerel kaydırma kalır; "hareketi azalt" açıksa hepsi kapanır.
const hareketsiz = matchMedia('(prefers-reduced-motion: reduce)').matches;
const dokunmatik = matchMedia('(pointer: coarse)').matches;
const kok = document.documentElement;
const katmanAcik = () => document.body.classList.contains('kitaplik-acik');
const $$ = s => [...document.querySelectorAll(s)];
if ('scrollRestoration' in history) history.scrollRestoration = 'manual'; // konum, adresteki bağlantıya göre kurulur (masadan dönüş, yenileme)

// ---- Beliren öğeler (aşağıdan süzülür, hafifçe büyür)
if (hareketsiz || !('IntersectionObserver' in window)) {
  kok.classList.toggle('js', false);
} else {
  const gozcu = new IntersectionObserver(giren => {
    for (const g of giren) if (g.isIntersecting) { g.target.classList.add('gorundu'); gozcu.unobserve(g.target); }
  }, {rootMargin: '0px 0px -10% 0px', threshold: 0.06});
  $$('section .ic > *, footer .ic > *').forEach((e, i) => { e.classList.add('gel'); e.style.transitionDelay = `${(i % 3) * 120}ms`; gozcu.observe(e); });
}

// ---- Kaydırmaya bağlı kayma: öğe ekranın ortasından uzaklaştıkça kendi hızında kayar (derinlik hissi)
const mutlakUst = el => { let t = 0; for (let e = el; e; e = e.offsetParent) t += e.offsetTop; return t; };
const paralaksOgeler = [];
if (!hareketsiz) {
  const ekle = (el, hiz, olcek = 1) => el && paralaksOgeler.push({el, hiz, olcek});
  $$('.kitaplik-kart img').forEach(e => ekle(e, 0.12, 1.2));
  $$('.galeri .foto').forEach((e, i) => ekle(e, [0.07, -0.05, 0.1, -0.03, 0.06, -0.08, 0.04][i % 7]));
  $$('.kadro figure').forEach((e, i) => ekle(e, [0.06, -0.04, 0.09][i % 3]));
  // Yazılar (başlık, paragraf, düğme) paralaksa girmez: ayrı hızlarda kayınca iç içe biniyorlardı. Yalnız görseller kayar.
  $$('.iki > figure, .iki > img, .iki > picture').forEach((e, i) => ekle(e, i % 2 ? -0.04 : 0.05));
}
const heroTuval = document.getElementById('tuval'), heroAlt = document.querySelector('.sahne-alt');
let bekliyor = false;
function paralaksCiz() {
  bekliyor = false;
  if (hareketsiz || katmanAcik()) return;
  const y = scrollY, yari = innerHeight / 2;
  if (y <= 2) {                          // en üstte hero'nun kendi açılış animasyonu geçerli kalsın
    if (heroTuval) heroTuval.style.transform = '';
    if (heroAlt) { heroAlt.style.transform = ''; heroAlt.style.opacity = ''; }
  } else if (y < innerHeight * 1.3) {    // hero: arka plan yavaş, yazı biraz daha yavaş ve solar
    if (heroTuval) heroTuval.style.transform = `translate3d(0,${(y * 0.3).toFixed(1)}px,0) scale(1.05)`;
    if (heroAlt) {
      heroAlt.style.transform = `translate3d(0,${(y * 0.16).toFixed(1)}px,0)`;
      heroAlt.style.opacity = String(Math.max(0, 1 - y / (innerHeight * 0.75)).toFixed(3));
    }
  }
  for (const o of paralaksOgeler) {
    if (o.ust === undefined) o.ust = mutlakUst(o.el) + o.el.offsetHeight / 2;
    const d = o.ust - y - yari;
    if (Math.abs(d) > innerHeight * 1.6) continue;   // ekrandan uzaktakiler güncellenmez
    o.el.style.transform = `translate3d(0,${(-d * o.hiz).toFixed(1)}px,0)${o.olcek !== 1 ? ` scale(${o.olcek})` : ''}`;
  }
}
const planla = () => { if (!bekliyor) { bekliyor = true; requestAnimationFrame(paralaksCiz); } };
addEventListener('scroll', planla, {passive: true});
addEventListener('resize', () => { for (const o of paralaksOgeler) o.ust = undefined; planla(); });
addEventListener('load', () => {
  for (const o of paralaksOgeler) o.ust = undefined;
  // Masadan "Ana sayfa" ile dönünce (#kitaplik-bolum) görüntüler yüklendikten sonra kart yeniden ortalanır.
  const hedefEl = document.getElementById('kitaplik-bolum');
  if (kok.classList.contains('donus')) scrollTo({top: Math.max(0, mutlakUst(hedefEl) - 70), behavior: 'instant'});
  else if (!location.hash) scrollTo({top: 0, behavior: 'instant'});
  planla();
});
planla();

// ---- Yumuşak kaydırma (yalnız fare tekerleği)
if (!hareketsiz && !dokunmatik) {
  let hedef = scrollY, simdi = scrollY, kosuyor = false, son = 0;
  const enAlt = () => Math.max(0, kok.scrollHeight - innerHeight);
  const sinirla = v => Math.min(Math.max(v, 0), enAlt());

  function adim(zaman) {
    const gecen = Math.min(zaman - son, 50); son = zaman;
    simdi += (hedef - simdi) * (1 - Math.exp(-gecen / 210));   // zaman sabiti ~210 ms: uzun, kütleli süzülme
    if (Math.abs(hedef - simdi) < 0.3) { simdi = hedef; kosuyor = false; }
    scrollTo({top: simdi, behavior: 'instant'});
    if (kosuyor) requestAnimationFrame(adim);
  }
  function basla() {
    if (kosuyor) return;
    kosuyor = true; son = performance.now();
    requestAnimationFrame(adim);
  }

  addEventListener('wheel', e => {
    if (e.ctrlKey || katmanAcik() || e.defaultPrevented) return;
    e.preventDefault();
    const birim = e.deltaMode === 1 ? 34 : e.deltaMode === 2 ? innerHeight : 1;
    hedef = sinirla((kosuyor ? hedef : scrollY) + e.deltaY * birim * 1.05);
    basla();
  }, {passive: false});
  // Klavye, sürükleme çubuğu veya başka bir kayma olursa konum eşitlenir.
  addEventListener('scroll', () => { if (!kosuyor) hedef = simdi = scrollY; }, {passive: true});

  // Menü bağlantıları (#kampus ...) aynı yumuşak hareketle gider.
  document.addEventListener('click', e => {
    const a = e.target.closest?.('a[href^="#"]');
    if (!a || a.hasAttribute('data-kitaplik') || katmanAcik()) return;
    const hedefEl = a.getAttribute('href') === '#ust' ? document.body : document.querySelector(a.getAttribute('href'));
    if (!hedefEl) return;
    e.preventDefault();
    hedef = sinirla(hedefEl === document.body ? 0 : mutlakUst(hedefEl) - 70);
    basla();
    history.replaceState(null, '', a.getAttribute('href'));
  });
}
