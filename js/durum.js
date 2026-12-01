// Görünüm sırası ve sayfa çevirme durumu. DOM veya 3D bilmez.
// "Görünüm": ekranda aynı anda duran sayfa(lar). Tek sayfada bir sayfa, çiftte iki sayfa.

export const tekSayfaMi = (g, y) => g < 900 || g < y;

export const gorunumSayisi = (n, tek) => (tek ? n : Math.ceil(n / 2));

export function gorunum(i, n, tek) {
  if (tek) return {sol: null, sag: i};
  const sol = 2 * i;
  return {sol, sag: sol + 1 < n ? sol + 1 : null};
}

export function sayfadanGorunum(sayfa, n, tek) {
  const s = Math.min(Math.max(sayfa, 0), n - 1);
  return tek ? s : Math.floor(s / 2);
}

// onYuz: yaprak sağda yatarken görünen sayfa. arkaYuz: solda yatarken görünen. null = boş kâğıt.
export function cevirme(i, yon, n, tek) {
  const hedef = i + yon;
  if (hedef < 0 || hedef >= gorunumSayisi(n, tek)) return null;
  const alt = Math.min(i, hedef); // yaprak, iki görünümden küçüğünün sağ sayfasıdır
  if (tek) return {hedef, onYuz: alt, arkaYuz: null, altSol: null, altSag: alt + 1};
  const sag = 2 * alt + 3;
  return {hedef, onYuz: 2 * alt + 1, arkaYuz: 2 * alt + 2, altSol: 2 * alt, altSag: sag < n ? sag : null};
}

const yumusat = p => (p < 0.5 ? 4 * p * p * p : 1 - ((-2 * p + 2) ** 3) / 2);

export function cevirici({n, tek, sureMs = 700, bas = 0}) {
  let sayfa = Math.min(Math.max(bas, 0), n - 1);
  let gor = sayfadanGorunum(sayfa, n, tek);
  let suren = null; // {adim, yon, p}

  function ilkSayfa() {
    const {sol, sag} = gorunum(gor, n, tek);
    return sol ?? sag;
  }

  function bitir() {
    if (!suren) return;
    gor = suren.adim.hedef;
    sayfa = ilkSayfa();
    suren = null;
  }

  return {
    get durum() {
      const c = suren && {
        ...suren.adim,
        yon: suren.yon,
        yaprakT: suren.yon === 1 ? yumusat(suren.p) : 1 - yumusat(suren.p)
      };
      return {gorunum: gor, sayfa, tek, cevirme: c};
    },
    iste(yon) {
      bitir();
      const adim = cevirme(gor, yon, n, tek);
      if (adim) suren = {adim, yon, p: 0};
    },
    ilerlet(dtMs) {
      if (!suren) return false;
      suren.p = Math.min(1, suren.p + dtMs / sureMs);
      if (suren.p >= 1) bitir();
      return suren !== null;
    },
    git(yeni) {
      bitir();
      sayfa = Math.min(Math.max(yeni, 0), n - 1);
      gor = sayfadanGorunum(sayfa, n, tek);
    },
    // Ekran dönünce görünen sayfa korunur: sayfa değişmez, yalnız görünüm yeniden hesaplanır.
    modDegistir(yeniTek) {
      bitir();
      tek = yeniTek;
      gor = sayfadanGorunum(sayfa, n, tek);
    }
  };
}
