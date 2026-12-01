// Adres biçimi: #/kitaplik/<kitap>[/<sayfa>]. Adreste sayfa 1'den, kodda 0'dan sayılır.

export function adresCoz(hash, kitaplar) {
  const m = /^#\/kitaplik\/([^/]+)(?:\/([^/]*))?\/?$/.exec(hash);
  if (!m || !Object.hasOwn(kitaplar, m[1])) return null;
  const [, kitap, ham] = m;
  if (ham === undefined || ham === '') return {kitap, sayfa: null};
  const n = kitaplar[kitap].sayfalar.length;
  const sayi = /^\d+$/.test(ham) ? Number(ham) : 1;
  return {kitap, sayfa: Math.min(Math.max(sayi, 1), n) - 1};
}

export const adresYap = (kimlik, sayfa) => `#/kitaplik/${kimlik}${sayfa === null ? '' : `/${sayfa + 1}`}`;
