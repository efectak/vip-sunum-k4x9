// Telefon denemesi için hız özeti. Adrese ?olcum eklenince kullanılır.
export function olcumOzet(kareMs) {
  if (!kareMs.length) return {fps: 0, enYavasMs: 0};
  const toplam = kareMs.reduce((a, b) => a + b, 0);
  return {fps: Math.round(kareMs.length / (toplam / 1000)), enYavasMs: Math.round(Math.max(...kareMs))};
}
