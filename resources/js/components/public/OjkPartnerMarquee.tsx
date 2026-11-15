import React from 'react';
import { ShieldCheck } from 'lucide-react';

export interface OjkPartner {
  name: string;
  category: string;
  code: string;
  logo: React.ReactNode;
}

export const OJK_PARTNERS: OjkPartner[] = [
  {
    name: 'BCA Finance',
    category: 'Pembiayaan Kendaraan',
    code: 'BCA',
    logo: (
      <svg viewBox="0 0 36 36" fill="none" className="w-full h-full" aria-label="BCA Finance Logo">
        <rect width="36" height="36" rx="8" fill="#003893" />
        <path d="M18 6 L28 16 L18 26 L8 16 Z" fill="#005BAC" />
        <path d="M18 9 L25 16 L18 23 L11 16 Z" fill="#002868" />
        <path d="M14 16 C14 13.8 15.8 12 18 12 C20.2 12 22 13.8 22 16 C22 18.2 20.2 20 18 20 C15.8 20 14 18.2 14 16 Z" fill="#fcfdfe" />
        <circle cx="18" cy="16" r="2.2" fill="#003893" />
        <text x="18" y="32" textAnchor="middle" fill="#fcfdfe" fontSize="6.5" fontWeight="900" fontFamily="system-ui, sans-serif" letterSpacing="0.8">BCA</text>
      </svg>
    ),
  },
  {
    name: 'Mandiri Utama Finance',
    category: 'Pembiayaan Otomotif BUMN',
    code: 'MUF',
    logo: (
      <svg viewBox="0 0 36 36" fill="none" className="w-full h-full" aria-label="Mandiri Utama Finance Logo">
        <rect width="36" height="36" rx="8" fill="#002D62" />
        <path d="M6 14 C12 8 20 9 30 13 C26 18 18 19 6 14 Z" fill="#F59E0B" />
        <path d="M10 14 C16 11 22 12 28 15 C24 17 18 17 10 14 Z" fill="#D97706" />
        <path d="M8 20 C14 17 22 18 28 22 C22 23 14 23 8 20 Z" fill="#EA580C" opacity="0.9" />
        <text x="18" y="31" textAnchor="middle" fill="#fcfdfe" fontSize="7.5" fontWeight="900" fontFamily="system-ui, sans-serif" letterSpacing="0.5">MUF</text>
      </svg>
    ),
  },
  {
    name: 'Adira Finance',
    category: 'Sahabat Setia Selamanya',
    code: 'ADIRA',
    logo: (
      <svg viewBox="0 0 36 36" fill="none" className="w-full h-full" aria-label="Adira Finance Logo">
        <rect width="36" height="36" rx="8" fill="#F59E0B" />
        <path d="M18 6 L28 16 L23 16 L18 11 L13 16 L8 16 Z" fill="#0F172A" />
        <path d="M18 13 L26 21 L22 21 L18 17 L14 21 L10 21 Z" fill="#0F172A" opacity="0.8" />
        <rect x="7" y="23" width="22" height="7" rx="2" fill="#0F172A" />
        <text x="18" y="28.5" textAnchor="middle" fill="#F59E0B" fontSize="5.5" fontWeight="900" fontFamily="system-ui, sans-serif" letterSpacing="0.8">ADIRA</text>
      </svg>
    ),
  },
  {
    name: 'Astra Credit Companies',
    category: 'Astra Financial Group',
    code: 'ACC',
    logo: (
      <svg viewBox="0 0 36 36" fill="none" className="w-full h-full" aria-label="Astra Credit Companies Logo">
        <rect width="36" height="36" rx="8" fill="#00509E" />
        <circle cx="18" cy="14" r="8" stroke="#fcfdfe" strokeWidth="1.8" fill="none" />
        <path d="M18 8 L18 14 L23 17" stroke="#fcfdfe" strokeWidth="2" strokeLinecap="round" />
        <path d="M18 14 L13 17" stroke="#fcfdfe" strokeWidth="2" strokeLinecap="round" />
        <circle cx="18" cy="14" r="2.5" fill="#fcfdfe" />
        <text x="18" y="30.5" textAnchor="middle" fill="#fcfdfe" fontSize="8" fontWeight="900" fontFamily="system-ui, sans-serif" letterSpacing="1">ACC</text>
      </svg>
    ),
  },
  {
    name: 'Maybank Finance',
    category: 'Pembiayaan Konsumer',
    code: 'MAYBANK',
    logo: (
      <svg viewBox="0 0 36 36" fill="none" className="w-full h-full" aria-label="Maybank Finance Logo">
        <rect width="36" height="36" rx="8" fill="#FBBF24" />
        <path d="M25 11 C24 9 21 8 19 8 C15 8 12 11 11 14 C10 17 11 19 12 21 C14 23 17 24 20 24 C23 24 25 22 26 20 C24 20 23 19 22 18 C24 17 25 16 26 15 C24 14 23 14 22 14 C24 13 25 12 25 11 Z" fill="#18181B" />
        <circle cx="16" cy="13" r="1.2" fill="#FBBF24" />
        <path d="M14 17 C16 18 19 18 21 16" stroke="#FBBF24" strokeWidth="1" strokeLinecap="round" />
        <text x="18" y="32" textAnchor="middle" fill="#18181B" fontSize="5.5" fontWeight="900" fontFamily="system-ui, sans-serif" letterSpacing="0.4">MAYBANK</text>
      </svg>
    ),
  },
  {
    name: 'CIMB Niaga Auto Finance',
    category: 'Leasing Perbankan',
    code: 'CNAF',
    logo: (
      <svg viewBox="0 0 36 36" fill="none" className="w-full h-full" aria-label="CIMB Niaga Auto Finance Logo">
        <rect width="36" height="36" rx="8" fill="#BE123C" />
        <path d="M10 10 L22 10 L26 16 L22 22 L10 22 L14 16 Z" fill="#fcfdfe" />
        <path d="M14 12 L20 12 L23 16 L20 20 L14 20 L16 16 Z" fill="#BE123C" />
        <path d="M18 12 L22 12 L25 16 L22 20 L18 20 L20 16 Z" fill="#881337" />
        <text x="18" y="31" textAnchor="middle" fill="#fcfdfe" fontSize="7" fontWeight="900" fontFamily="system-ui, sans-serif" letterSpacing="0.5">CNAF</text>
      </svg>
    ),
  },
  {
    name: 'BRI Finance',
    category: 'Pembiayaan Terpercaya BUMN',
    code: 'BRI',
    logo: (
      <svg viewBox="0 0 36 36" fill="none" className="w-full h-full" aria-label="BRI Finance Logo">
        <rect width="36" height="36" rx="8" fill="#00529C" />
        <circle cx="18" cy="14" r="8" stroke="#fcfdfe" strokeWidth="2" strokeDasharray="14 3" fill="none" />
        <circle cx="18" cy="14" r="4.5" stroke="#fcfdfe" strokeWidth="1.8" fill="none" />
        <circle cx="18" cy="14" r="2" fill="#fcfdfe" />
        <text x="18" y="30.5" textAnchor="middle" fill="#fcfdfe" fontSize="8" fontWeight="900" fontFamily="system-ui, sans-serif" letterSpacing="0.5">BRI</text>
      </svg>
    ),
  },
  {
    name: 'BSI OTO',
    category: 'Pembiayaan Syariah Berkah',
    code: 'BSI',
    logo: (
      <svg viewBox="0 0 36 36" fill="none" className="w-full h-full" aria-label="BSI OTO Syariah Logo">
        <rect width="36" height="36" rx="8" fill="#0D9488" />
        <path d="M18 6 C13 6 9 10 9 15 C9 20 13 24 18 24 C16 22 15 19 15 15 C15 11 16 8 18 6 Z" fill="#fcfdfe" />
        <path d="M18 7 C21 9 24 12 24 15 C24 18 21 21 18 23 C20 21 21 18 21 15 C21 12 20 9 18 7 Z" fill="#EA580C" />
        <circle cx="18" cy="15" r="2.5" fill="#FBBF24" />
        <text x="18" y="31.5" textAnchor="middle" fill="#fcfdfe" fontSize="7.5" fontWeight="900" fontFamily="system-ui, sans-serif" letterSpacing="0.6">BSI</text>
      </svg>
    ),
  },
  {
    name: 'Garda Oto (Asuransi Astra)',
    category: 'Asuransi All-Risk & TLO',
    code: 'GARDA',
    logo: (
      <svg viewBox="0 0 36 36" fill="none" className="w-full h-full" aria-label="Garda Oto Asuransi Astra Logo">
        <rect width="36" height="36" rx="8" fill="#EA580C" />
        <path d="M18 7 C12 7 9 11 9 16 C9 21 13 25 18 26 C23 25 27 21 27 16 C27 11 24 7 18 7 Z" fill="#0F172A" />
        <path d="M12 15 C14 13 22 13 24 15 C23 18 13 18 12 15 Z" fill="#fcfdfe" />
        <path d="M14 20 L22 20" stroke="#EA580C" strokeWidth="1.5" strokeLinecap="round" />
        <text x="18" y="32" textAnchor="middle" fill="#fcfdfe" fontSize="5.5" fontWeight="900" fontFamily="system-ui, sans-serif" letterSpacing="0.4">GARDA</text>
      </svg>
    ),
  },
  {
    name: 'Asuransi Sinar Mas',
    category: 'Perlindungan Menyeluruh',
    code: 'SINARMAS',
    logo: (
      <svg viewBox="0 0 36 36" fill="none" className="w-full h-full" aria-label="Asuransi Sinar Mas Logo">
        <rect width="36" height="36" rx="8" fill="#DC2626" />
        <circle cx="18" cy="14" r="8" stroke="#fcfdfe" strokeWidth="1.8" fill="none" />
        <path d="M18 6 C18 10 22 14 26 14 C22 14 18 18 18 22 C18 18 14 14 10 14 C14 14 18 10 18 6 Z" fill="#F59E0B" />
        <circle cx="18" cy="14" r="2.5" fill="#fcfdfe" />
        <text x="18" y="30.5" textAnchor="middle" fill="#fcfdfe" fontSize="7" fontWeight="900" fontFamily="system-ui, sans-serif" letterSpacing="0.5">ASM</text>
      </svg>
    ),
  },
  {
    name: 'Zurich Insurance',
    category: 'Proteksi Otomotif Global',
    code: 'ZURICH',
    logo: (
      <svg viewBox="0 0 36 36" fill="none" className="w-full h-full" aria-label="Zurich Insurance Logo">
        <rect width="36" height="36" rx="8" fill="#003399" />
        <circle cx="18" cy="14" r="8.5" stroke="#fcfdfe" strokeWidth="1.8" fill="none" />
        <path d="M13.5 10.5 H22.5 L13.5 17.5 H22.5" stroke="#fcfdfe" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        <text x="18" y="31" textAnchor="middle" fill="#fcfdfe" fontSize="5.5" fontWeight="900" fontFamily="system-ui, sans-serif" letterSpacing="0.5">ZURICH</text>
      </svg>
    ),
  },
];

export const OjkPartnerMarquee: React.FC = () => {
  return (
    <section className="w-full bg-slate-100 dark:bg-slate-900 border-y border-slate-200 dark:border-slate-800 py-6 overflow-hidden select-none">
      <div className="max-w-7xl mx-auto px-4 mb-3.5 flex items-center">
        <div className="flex items-center gap-2 text-slate-700 dark:text-slate-300 font-bold uppercase tracking-wider text-[11px]">
          <ShieldCheck className="h-4 w-4 text-orange-600 shrink-0" />
          <span>Mitra Pembiayaan &amp; Asuransi Terdaftar &amp; Diawasi OJK</span>
        </div>
      </div>

      {/* Marquee Track: pointer-events-none ensures mouse hover NEVER pauses or stops the continuous loop */}
      <div className="relative w-full overflow-hidden pointer-events-none">
        <div className="flex w-max animate-marquee-continuous">
          {/* Loop Sequence 1 */}
          <div className="flex items-center gap-4 sm:gap-6 pr-4 sm:pr-6 shrink-0">
            {OJK_PARTNERS.map((p, idx) => (
              <div
                key={`ojk-seq1-${idx}`}
                className="flex items-center gap-3 px-3.5 py-2 rounded-[14px] bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 shadow-xs shrink-0"
              >
                <div className="h-9 w-9 rounded-[10px] overflow-hidden shrink-0 border border-slate-100 dark:border-slate-800 flex items-center justify-center">
                  {p.logo}
                </div>
                <div>
                  <div className="flex items-center gap-1.5">
                    <p className="text-xs font-bold text-slate-900 dark:text-white leading-tight">{p.name}</p>
                    <span className="text-[9px] font-mono font-bold px-1.5 py-0.2 rounded bg-orange-50 dark:bg-orange-950/40 text-orange-600 dark:text-orange-400 border border-orange-200 dark:border-orange-900/50 leading-none">
                      {p.code}
                    </span>
                  </div>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400 leading-tight mt-0.5">{p.category}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Loop Sequence 2 (Identical Clone for seamless infinite loop) */}
          <div className="flex items-center gap-4 sm:gap-6 pr-4 sm:pr-6 shrink-0" aria-hidden="true">
            {OJK_PARTNERS.map((p, idx) => (
              <div
                key={`ojk-seq2-${idx}`}
                className="flex items-center gap-3 px-3.5 py-2 rounded-[14px] bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 shadow-xs shrink-0"
              >
                <div className="h-9 w-9 rounded-[10px] overflow-hidden shrink-0 border border-slate-100 dark:border-slate-800 flex items-center justify-center">
                  {p.logo}
                </div>
                <div>
                  <div className="flex items-center gap-1.5">
                    <p className="text-xs font-bold text-slate-900 dark:text-white leading-tight">{p.name}</p>
                    <span className="text-[9px] font-mono font-bold px-1.5 py-0.2 rounded bg-orange-50 dark:bg-orange-950/40 text-orange-600 dark:text-orange-400 border border-orange-200 dark:border-orange-900/50 leading-none">
                      {p.code}
                    </span>
                  </div>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400 leading-tight mt-0.5">{p.category}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
