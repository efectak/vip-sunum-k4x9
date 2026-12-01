// Ana sayfanın yumuşak kaydırması ve kaydırınca beliren öğeler.
// Fare tekerleği hedef konumu belirler, sayfa ona yumuşakça (kütleli) akar. Dokunmatik ekranda yerel kaydırma kalır.
const hareketsiz = matchMedia('(prefers-reduced-motion: reduce)').matches;
const dokunmatik = matchMedia('(pointer: coarse)').matches;
const kok = document.documentElement;
const katmanAcik = () => document.body.classList.contains('kitaplik-acik');

// ---- Beliren öğeler
const adaylar = document.querySelectorAll('section .ic > *, footer .ic > *');
if (hareketsiz || !('IntersectionObserver' in window)) {
  kok.classList.remove('js');
} else {
  const gozcu = new IntersectionObserver(giren => {
    for (const g of giren) if (g.isIntersecting) { g.target.classList.add('gorundu'); gozcu.unobserve(g.target); }
  }, {rootMargin: '0px 0px -12% 0px', threshold: 0.08});
  adaylar.forEach((e, i) => { e.classList.add('gel'); e.style.transitionDelay = `${(i % 3) * 90}ms`; gozcu.observe(e); });
}

// ---- Yumuşak kaydırma (yalnız fare tekerleği)
if (!hareketsiz && !dokunmatik) {
  let hedef = scrollY, simdi = scrollY, kosuyor = false, son = 0;
  const enAlt = () => Math.max(0, kok.scrollHeight - innerHeight);
  const sinirla = v => Math.min(Math.max(v, 0), enAlt());

  function adim(zaman) {
    const gecen = Math.min(zaman - son, 50); son = zaman;
    simdi += (hedef - simdi) * (1 - Math.exp(-gecen / 130));   // zaman sabiti ~130 ms: kütleli, sert değil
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
    hedef = sinirla((kosuyor ? hedef : scrollY) + e.deltaY * birim * 0.9);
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
    const ust = hedefEl === document.body ? 0 : hedefEl.getBoundingClientRect().top + scrollY - 70;
    hedef = sinirla(ust);
    basla();
    history.replaceState(null, '', a.getAttribute('href'));
  });
}
