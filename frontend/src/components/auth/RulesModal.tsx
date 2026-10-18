import React, { useState } from 'react';
import { X, ShieldCheck, FileText, Check } from 'lucide-react';
import { cn } from '../../lib/utils';
import { Button } from '../ui/button';
import { useLanguage } from '../../context/LanguageContext';

export type RulesTab = 'terms' | 'privacy';

interface RulesModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialTab?: RulesTab;
}

export const RulesModal: React.FC<RulesModalProps> = ({
  isOpen,
  onClose,
  initialTab = 'terms',
}) => {
  const [activeTab, setActiveTab] = useState<RulesTab>(initialTab);
  const { t, language } = useLanguage();

  // Sync tab with initialTab when opening
  React.useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
    }
  }, [isOpen, initialTab]);

  // Handle ESC key to close
  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className={cn(
          'relative w-full max-w-lg rounded-2xl',
          'bg-white dark:bg-zinc-900',
          'border border-zinc-200 dark:border-zinc-800',
          'shadow-2xl overflow-hidden flex flex-col max-h-[85vh]',
          'animate-in zoom-in-95 duration-150'
        )}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-100 dark:border-zinc-800/80">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center text-zinc-900 dark:text-zinc-100">
              {activeTab === 'terms' ? <FileText size={16} /> : <ShieldCheck size={16} />}
            </div>
            <div>
              <h2 className="text-sm font-semibold text-zinc-950 dark:text-white">
                {activeTab === 'terms'
                  ? (language === 'en' ? 'Terms & Conditions' : 'Syarat & Ketentuan Layanan')
                  : (language === 'en' ? 'Privacy Policy' : 'Kebijakan Privasi')}
              </h2>
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                AutoMobil Luxury Dealership Portal
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-zinc-400 hover:text-zinc-950 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
            aria-label={language === 'en' ? 'Close' : 'Tutup'}
          >
            <X size={16} />
          </button>
        </div>

        {/* Tab Switcher */}
        <div className="flex border-b border-zinc-100 dark:border-zinc-800/80 px-5 pt-2 gap-2 bg-zinc-50/50 dark:bg-zinc-950/30">
          <button
            type="button"
            onClick={() => setActiveTab('terms')}
            className={cn(
              'pb-2.5 text-xs font-medium border-b-2 transition-colors duration-150',
              activeTab === 'terms'
                ? 'border-zinc-950 text-zinc-950 dark:border-white dark:text-white font-semibold'
                : 'border-transparent text-zinc-500 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-200'
            )}
          >
            {t('common.terms', 'Syarat & Ketentuan')}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('privacy')}
            className={cn(
              'pb-2.5 text-xs font-medium border-b-2 transition-colors duration-150',
              activeTab === 'privacy'
                ? 'border-zinc-950 text-zinc-950 dark:border-white dark:text-white font-semibold'
                : 'border-transparent text-zinc-500 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-200'
            )}
          >
            {t('common.privacy', 'Kebijakan Privasi')}
          </button>
        </div>

        {/* Modal Body / Rules Content */}
        <div className="px-5 py-4 overflow-y-auto space-y-4 text-xs text-zinc-600 dark:text-zinc-300 leading-relaxed max-h-[55vh]">
          {activeTab === 'terms' ? (
            <div className="space-y-3.5">
              <div>
                <h3 className="font-semibold text-zinc-900 dark:text-zinc-100 mb-1">
                  1. Ketentuan Akun Pelanggan
                </h3>
                <p>
                  Akun AutoMobil adalah akses pribadi bagi pelanggan untuk menjelajahi katalog unit showroom, melakukan simulasi angsuran kredit, mengajukan permohonan uji kemudi (*test drive*), dan memantau status pesanan kendaraan.
                </p>
              </div>

              <div>
                <h3 className="font-semibold text-zinc-900 dark:text-zinc-100 mb-1">
                  2. Reservasi Unit & Uji Kemudi (Test Drive)
                </h3>
                <p>
                  Jadwal uji kemudi harus dikonfirmasi oleh Client Advisor resmi showroom. Peserta wajib memiliki Surat Izin Mengemudi (SIM A) yang masih berlaku saat menghadiri sesi uji kemudi di lokasi dealer.
                </p>
              </div>

              <div>
                <h3 className="font-semibold text-zinc-900 dark:text-zinc-100 mb-1">
                  3. Transparansi Harga & Simulasi
                </h3>
                <p>
                  Semua harga unit OTR (*On The Road*), kalkulasi kredit, dan estimasi nilai tukar tambah (*trade-in*) bersifat estimasi resmi dan akan dikonfirmasi kembali saat penandatanganan Surat Pesanan Kendaraan (SPK).
                </p>
              </div>

              <div>
                <h3 className="font-semibold text-zinc-900 dark:text-zinc-100 mb-1">
                  4. Tanggung Jawab Keamanan
                </h3>
                <p>
                  Pengguna bertanggung jawab penuh atas kerahasiaan kata sandi akun dan aktivitas yang dilakukan melalui akun pribadi masing-masing.
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-3.5">
              <div>
                <h3 className="font-semibold text-zinc-900 dark:text-zinc-100 mb-1">
                  1. Pengumpulan Data Pribadi
                </h3>
                <p>
                  Kami hanya mengumpulkan informasi yang diperlukan untuk pemrosesan layanan dealer, termasuk nama lengkap, alamat email, dan nomor telepon aktif untuk konfirmasi jadwal showroom.
                </p>
              </div>

              <div>
                <h3 className="font-semibold text-zinc-900 dark:text-zinc-100 mb-1">
                  2. Penggunaan Informasi
                </h3>
                <p>
                  Data Anda digunakan untuk memproses pengajuan test drive, reservasi unit kendaraan, konsultasi pembelian, dan pengiriman notifikasi status pesanan resmi dari tim dealer AutoMobil.
                </p>
              </div>

              <div>
                <h3 className="font-semibold text-zinc-900 dark:text-zinc-100 mb-1">
                  3. Perlindungan & Keamanan
                </h3>
                <p>
                  AutoMobil tidak membagikan atau menjual data pribadi Anda kepada pihak ketiga yang tidak berwenang. Seluruh transmisi data dilindungi dengan enkripsi standar industri.
                </p>
              </div>

              <div>
                <h3 className="font-semibold text-zinc-900 dark:text-zinc-100 mb-1">
                  4. Hak Pelanggan
                </h3>
                <p>
                  Anda berhak memperbarui informasi profil, meminta salinan data akun, atau mengajukan penghapusan akun kapan saja melalui menu pengaturan akun atau layanan concierge showroom.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-zinc-100 dark:border-zinc-800/80 bg-zinc-50/50 dark:bg-zinc-950/40 flex items-center justify-between">
          <span className="text-[11px] text-zinc-400">
            Terakhir diperbarui: Oktober 2026
          </span>
          <Button
            type="button"
            onClick={onClose}
            className="h-8 px-4 text-xs font-semibold gap-1.5"
          >
            <Check size={13} />
            <span>Saya Mengerti</span>
          </Button>
        </div>
      </div>
    </div>
  );
};
