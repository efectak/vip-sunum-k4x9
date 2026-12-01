// 3D kitap gösterilsin mi? three.js WebGL2 ister; "hareketi azalt" açıksa 3D kullanılmaz.
export function ucBoyutVarMi(tuvalUret, azHareket) {
  if (azHareket) return false;
  try { return Boolean(tuvalUret().getContext('webgl2')); }
  catch { return false; }
}
