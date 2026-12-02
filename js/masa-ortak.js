// Masa sayfasındaki iki modülün ortak durumu: masa-ana.js (masa resmi, kapalı kitap, geçiş) ve
// ana.js (okuyucu: sayfalar, düğmeler, adres). Okuyucu masanın kamerasını ve yerleşimini buradan okur.
export const ortak = {
  veri: null,      // sahne.json
  duzen: null,     // 'yatay' | 'dikey'
  acik: null,      // acik.json
  yer: null,       // şimdiki kapla() sonucu: {olcek, tamEn, tamBoy, x, y}
  en: 0, boy: 0,   // pencere
  hazir: null,     // Promise<boolean>: masa tarafı resimleri ve 3D'yi hazırladı mı
  abone: [],       // yer değişince çağrılır: (yer, en, boy) => void
  duzenAbone: [],  // düzen (yatay/dikey) yenilenince çağrılır: (veri, acik) => void
  perde: 0,        // açık yazı katmanının şimdiki saydamlığı (0: kitap kapalı)
  perdeAbone: [],  // açık yazı katmanının saydamlığı değişince çağrılır (duran sayfa kareleri birlikte belirip solar)
  sahne: null,     // okuyucunun açık sahnesi (ana.js kaydeder; masa-ana geçişte perde()yi çağırır)
  buyut: {acik: false, kayma: {x: 0, y: 0}}, // "Büyüt": kayma ekran pikselidir, masa-ana kırpıp geri yazar
  yenile: null     // masa-ana: görünümü yeniden hesapla ve yerleştir
};

export function yerDegisti() {
  for (const f of ortak.abone) f(ortak.yer, ortak.en, ortak.boy);
}

export function duzenDegisti() {
  for (const f of ortak.duzenAbone) f(ortak.veri, ortak.acik);
}
