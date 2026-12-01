// İki RGBA piksel dizisinin ortalama renk farkı (0..255). Saydamlık sayılmaz.
export function ortalamaFark(a, b) {
  if (a.length !== b.length) throw new Error(`dizi boyları farklı: ${a.length} ≠ ${b.length}`);
  if (!a.length) return 0;
  let toplam = 0;
  for (let i = 0; i < a.length; i += 4) {
    toplam += Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]);
  }
  return toplam / ((a.length / 4) * 3);
}
