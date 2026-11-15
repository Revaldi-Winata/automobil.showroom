/**
 * Utility untuk konversi angka nominal Rupiah menjadi kata-kata (Terbilang) Bahasa Indonesia resmi.
 * e.g. 150000000 -> "Seratus Lima Puluh Juta Rupiah"
 */
export function terbilang(val: number | string): string {
  const num = Math.floor(Math.abs(Number(val) || 0));
  if (num === 0) return 'Nol Rupiah';

  const satuan = [
    '',
    'Satu',
    'Dua',
    'Tiga',
    'Empat',
    'Lima',
    'Enam',
    'Tujuh',
    'Delapan',
    'Sembilan',
    'Sepuluh',
    'Sebelas',
  ];

  function convert(n: number): string {
    if (n < 12) {
      return satuan[n];
    } else if (n < 20) {
      return `${convert(n - 10)} Belas`;
    } else if (n < 100) {
      const sisa = n % 10;
      return `${convert(Math.floor(n / 10))} Puluh ${sisa > 0 ? convert(sisa) : ''}`.trim();
    } else if (n < 200) {
      const sisa = n - 100;
      return `Seratus ${sisa > 0 ? convert(sisa) : ''}`.trim();
    } else if (n < 1000) {
      const sisa = n % 100;
      return `${convert(Math.floor(n / 100))} Ratus ${sisa > 0 ? convert(sisa) : ''}`.trim();
    } else if (n < 2000) {
      const sisa = n - 1000;
      return `Seribu ${sisa > 0 ? convert(sisa) : ''}`.trim();
    } else if (n < 1000000) {
      const sisa = n % 1000;
      return `${convert(Math.floor(n / 1000))} Ribu ${sisa > 0 ? convert(sisa) : ''}`.trim();
    } else if (n < 1000000000) {
      const sisa = n % 1000000;
      return `${convert(Math.floor(n / 1000000))} Juta ${sisa > 0 ? convert(sisa) : ''}`.trim();
    } else if (n < 1000000000000) {
      const sisa = n % 1000000000;
      return `${convert(Math.floor(n / 1000000000))} Milyar ${sisa > 0 ? convert(sisa) : ''}`.trim();
    } else {
      const sisa = n % 1000000000000;
      return `${convert(Math.floor(n / 1000000000000))} Triliun ${sisa > 0 ? convert(sisa) : ''}`.trim();
    }
  }

  const result = convert(num);
  return `${result} Rupiah`;
}

