// Sayfa yazısının yerleşimi. Tuval bilmez: yazı genişliğini dışarıdan verilen olc() ölçer.
export const SAYFA = {en: 1024, boy: 1448, kenar: 96, enKucukYazi: 48};

const SATIR = 1.35;
const BICIM = {
  baslik:    {boyut: 88, agirlik: 800, renk: '#0a2a6b', sonra: 56},
  maddeAdi:  {boyut: 56, agirlik: 700, renk: '#0a1c45', sonra: 4},
  maddeNotu: {boyut: 48, agirlik: 500, renk: '#52607f', sonra: 28},
  paragraf:  {boyut: 52, agirlik: 500, renk: '#0a1c45', sonra: 36}
};

export function satirlaraBol(metin, enCok, olc) {
  const satirlar = [];
  let satir = '';
  for (let sozcuk of metin.split(/\s+/).filter(Boolean)) {
    const aday = satir ? `${satir} ${sozcuk}` : sozcuk;
    if (olc(aday) <= enCok) { satir = aday; continue; }
    if (satir) satirlar.push(satir);
    // Tek başına satıra sığmayan sözcük harf harf bölünür.
    while (olc(sozcuk) > enCok) {
      let i = sozcuk.length - 1;
      while (i > 1 && olc(sozcuk.slice(0, i)) > enCok) i--;
      satirlar.push(sozcuk.slice(0, i));
      sozcuk = sozcuk.slice(i);
    }
    satir = sozcuk;
  }
  if (satir) satirlar.push(satir);
  return satirlar;
}

export function sayfaYerlestir(sayfa, olc) {
  const {en, boy, kenar} = SAYFA;
  const altSinir = boy - kenar - 80; // altta sayfa numarası durur
  const ogeler = [];
  let y = kenar + 72; // üstte TASLAK damgası durur
  let tasti = false;

  function ekle(metin, tur) {
    const {boyut, agirlik, renk, sonra} = BICIM[tur];
    for (const satir of satirlaraBol(metin, en - 2 * kenar, s => olc(s, boyut, agirlik))) {
      if (y + boyut * SATIR > altSinir) tasti = true;
      ogeler.push({metin: satir, x: kenar, y, boyut, agirlik, renk});
      y += boyut * SATIR;
    }
    y += sonra;
  }

  ekle(sayfa.baslik, 'baslik');
  for (const m of sayfa.maddeler ?? []) {
    ekle(m.ad, 'maddeAdi');
    if (m.not) ekle(m.not, 'maddeNotu'); else y += 20;
  }
  for (const p of sayfa.paragraflar ?? []) ekle(p, 'paragraf');
  return {ogeler, tasti};
}
