// Açık kitapta sayfa yazısı nereden gelsin: klibin karesinden mi (true), canlı yazı motorundan mı (false)?
// İki motor yazıyı farklı kalınlıkta çizer; bu yüzden duran sayfa da çevirme klibiyle aynı kareden gösterilir.
export function yaziResimden({durakHazir, buyuk, cevirme, klipOynuyor}) {
  if (cevirme) return klipOynuyor;   // klip yoksa canlı 3D yaprak, canlı yazıyla
  return durakHazir && !buyuk;       // büyütünce net canlı yazı; durak inmediyse sayfa boş kalmasın
}

// Görünüm dururken hangi klibin ilk karesi gösterilsin: o sayfadan ileri çevirme klibi, son sayfada öncekinin tersi.
export function durakKlibi(gorunum, klipler) {
  if (klipler.includes(gorunum)) return `${gorunum}`;
  if (klipler.includes(gorunum - 1)) return `${gorunum - 1}-ters`;
  return null;
}
