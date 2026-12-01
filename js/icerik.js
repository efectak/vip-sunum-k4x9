// Kitap metninin tek kaynağı: 3D sayfalar da yazı görünümü de buradan üretilir.
// Metinler taslaktır; program adı, saat, sayı gibi bilgiler kurumdan gelmeden yazılmaz.
const ACIKLAMA = 'Açıklama kurumdan alınacak.';

export const KITAPLAR = {
  lise: {
    kimlik: 'lise',
    ad: 'Lise · YKS',
    renk: '#0a2a6b',
    taslak: true,
    aciklama: 'Kitap açıklaması kurumdan alınacak.', // okuyucu panelinde görünür
    basvuru: 'https://vipkampus.edesis.com/account/sinav-kayit?formId=4118',
    telefon: '+905454529990',
    telefonYazi: '0545 452 99 90',
    sayfalar: [
      {baslik: 'Lise · YKS', paragraflar: ['Bu kitapta lise programını ve bir öğrencinin haftasını anlatıyoruz.']},
      {baslik: 'Kimler için', paragraflar: ['Lise öğrencileri ve üniversite sınavına hazırlananlar.', 'Sınıflar kurumdan alınacak.']},
      {baslik: 'Programlar', maddeler: [{ad: 'Program adı 1'}, {ad: 'Program adı 2'}, {ad: 'Program adı 3'}],
       paragraflar: ['Adlar kurumdan alınacak.']},
      {baslik: 'Bir öğrencinin haftası', maddeler: [{ad: 'Ders', not: ACIKLAMA}, {ad: 'Etüt', not: ACIKLAMA}]},
      {baslik: 'Haftanın devamı', maddeler: [{ad: 'Deneme sınavı', not: ACIKLAMA}, {ad: 'Rehberlik', not: ACIKLAMA}]},
      {baslik: 'Başvuru', paragraflar: ['Başvuru ve bilgi için kitabın altındaki düğmeleri kullanın.', '0545 452 99 90']}
    ]
  }
};
