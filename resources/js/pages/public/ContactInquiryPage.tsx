import React, { useState } from 'react';
import { publicShowroomApi } from '../../services/api';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Textarea } from '../../components/ui/textarea';
import {
  PhoneCall,
  MessageCircle,
  Mail,
  MapPin,
  Clock,
  ShieldCheck,
  Send,
  CheckCircle2,
  AlertCircle,
  Loader2,
} from 'lucide-react';

export const ContactInquiryPage: React.FC = () => {
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [preferredContact, setPreferredContact] = useState<'WHATSAPP' | 'PHONE' | 'EMAIL'>('WHATSAPP');
  const [message, setMessage] = useState('');
  const [honeypot, setHoneypot] = useState(''); // Anti-bot honeypot
  
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submissionResult, setSubmissionResult] = useState<{ inquiryCode: string; leadCode: string } | null>(null);
  const [errorMessage, setErrorMessage] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setErrorMessage('');

    try {
      const res = await publicShowroomApi.submitInquiry({
        fullName,
        phone,
        email: email || undefined,
        message,
        preferredContact,
        _hp_verification: honeypot,
      });

      if (res.success && res.data) {
        setSubmissionResult(res.data);
      }
    } catch (err: any) {
      setErrorMessage(
        err.response?.data?.message || 'Gagal mengirimkan pesan. Silakan periksa kembali data Anda.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleOpenWhatsApp = () => {
    window.open('https://wa.me/6281200000000?text=Halo%20AutoMobil,%20saya%20ingin%20berkonsultasi%20dengan%20sales', '_blank');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12 space-y-10 sm:space-y-12">
      <div className="text-center max-w-3xl mx-auto space-y-3">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-orange-50 dark:bg-orange-950/60 text-orange-700 dark:text-orange-400 text-xs font-bold border border-orange-200 dark:border-orange-800">
          <PhoneCall className="h-3.5 w-3.5 text-orange-600" />
          <span>Layanan Pelanggan &amp; Konsultasi VIP</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white font-heading">
          Hubungi Konsultan Showroom Kami
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Tim spesialis AutoMobil siap memberikan asistensi teknis, penawaran harga OTR spesial, dan solusi kepemilikan armada kendaraan Anda.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Info Columns (5 Cols) */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 sm:p-8 rounded-[24px] shadow-sm space-y-6">
            <h2 className="text-xl font-bold text-slate-900 dark:text-white font-heading">
              Saluran Komunikasi Resmi
            </h2>

            <div className="space-y-4">
              <div className="flex items-start gap-3 p-3.5 rounded-[14px] bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800">
                <div className="h-10 w-10 rounded-[10px] bg-orange-50 dark:bg-orange-950/60 text-orange-600 flex items-center justify-center shrink-0">
                  <PhoneCall className="h-5 w-5" />
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 uppercase font-bold font-mono">Hotline Bebas Pulsa</span>
                  <p className="font-bold text-sm font-mono text-slate-900 dark:text-white">0800-1-AUTOMOBIL (288-662)</p>
                  <p className="text-[11px] text-slate-500 mt-0.5">Senin - Minggu (08.00 - 20.00 WIB)</p>
                </div>
              </div>

              <div className="flex items-start gap-3 p-3.5 rounded-[14px] bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-100 dark:border-emerald-800/60">
                <div className="h-10 w-10 rounded-[10px] bg-emerald-600 text-white flex items-center justify-center shrink-0">
                  <MessageCircle className="h-5 w-5" />
                </div>
                <div>
                  <span className="text-[10px] text-emerald-700 dark:text-emerald-400 uppercase font-bold font-mono">WhatsApp Resmi</span>
                  <p className="font-bold text-sm font-mono text-slate-900 dark:text-white">+62 812-0000-0000</p>
                  <button
                    onClick={handleOpenWhatsApp}
                    className="text-[11px] text-emerald-600 dark:text-emerald-400 font-bold hover:underline mt-0.5 block"
                  >
                    Buka Obrolan WhatsApp &rarr;
                  </button>
                </div>
              </div>

              <div className="flex items-start gap-3 p-3.5 rounded-[14px] bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800">
                <div className="h-10 w-10 rounded-[10px] bg-orange-50 dark:bg-orange-950/60 text-orange-600 flex items-center justify-center shrink-0">
                  <Mail className="h-5 w-5" />
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 uppercase font-bold font-mono">Email Informasi</span>
                  <p className="font-bold text-sm font-mono text-slate-900 dark:text-white">halo@automobil.co.id</p>
                  <p className="text-[11px] text-slate-500 mt-0.5">Balasan maksimal 1x24 jam kerja</p>
                </div>
              </div>
            </div>

            {/* Emergency Hotline Box - Solid Slate Canvas */}
            <div className="p-4 bg-slate-900 text-slate-100 rounded-[16px] border border-slate-800 space-y-1">
              <span className="text-[10px] text-orange-400 font-bold uppercase tracking-wider block font-mono">
                Bantuan Darurat 24 Jam (ERA)
              </span>
              <p className="text-xl font-black font-mono text-white">1500-888</p>
              <p className="text-xs text-slate-300">
                Layanan derek gratis &amp; perbaikan darurat di jalan seluruh wilayah Indonesia.
              </p>
            </div>
          </div>
        </div>

        {/* Right Form (7 Cols) */}
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 sm:p-8 rounded-[24px] shadow-sm">
          {submissionResult ? (
            <div className="text-center py-12 space-y-4">
              <div className="h-16 w-16 bg-emerald-100 dark:bg-emerald-950 text-emerald-600 rounded-full flex items-center justify-center mx-auto">
                <CheckCircle2 className="h-10 w-10" />
              </div>
              <h3 className="text-2xl font-bold text-slate-900 dark:text-white">Pesan Anda Berhasil Terkirim!</h3>
              <p className="text-sm text-slate-500 max-w-md mx-auto">
                Terima kasih telah menghubungi AutoMobil. Nomor referensi tiket pertanyaan Anda adalah:
              </p>
              <div className="inline-block px-4 py-2 bg-orange-50 dark:bg-orange-950/60 rounded-[12px] border border-orange-200 dark:border-orange-800 text-orange-700 dark:text-orange-400 font-mono font-bold text-base">
                {submissionResult.inquiryCode}
              </div>
              <p className="text-xs text-slate-400">
                Konsultan spesialis kami akan segera menghubungi Anda melalui kontak yang Anda pilih.
              </p>
              <Button
                onClick={() => {
                  setSubmissionResult(null);
                  setMessage('');
                }}
                className="rounded-[12px] bg-orange-600 hover:bg-orange-700 active:bg-orange-800 text-white text-xs mt-4 shadow-sm"
              >
                Kirim Pertanyaan Lain
              </Button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <h2 className="text-xl font-bold text-slate-900 dark:text-white font-heading">
                Kirimkan Pertanyaan atau Permohonan Brosur
              </h2>
              <p className="text-xs text-slate-500">
                Lengkapi formulir di bawah ini dan representatif sales kami akan segera merespons Anda.
              </p>

              {errorMessage && (
                <div className="p-3 bg-rose-50 dark:bg-rose-950 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs rounded-[10px] flex items-center gap-2">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{errorMessage}</span>
                </div>
              )}

              {/* Anti-Bot Honeypot Field (Hidden from humans) */}
              <div style={{ display: 'none' }} aria-hidden="true">
                <input
                  type="text"
                  name="_hp_verification"
                  tabIndex={-1}
                  value={honeypot}
                  onChange={(e) => setHoneypot(e.target.value)}
                  autoComplete="off"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    Nama Lengkap <span className="text-rose-500">*</span>
                  </label>
                  <Input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Contoh: Budi Santoso"
                    className="h-11 rounded-[12px] text-xs bg-slate-50 dark:bg-slate-950 focus-visible:ring-orange-500"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    Nomor WhatsApp / HP <span className="text-rose-500">*</span>
                  </label>
                  <Input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="Contoh: 081234567890"
                    className="h-11 rounded-[12px] text-xs font-mono bg-slate-50 dark:bg-slate-950 focus-visible:ring-orange-500"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  Alamat Email (Opsional)
                </label>
                <Input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="budi@example.com"
                  className="h-11 rounded-[12px] text-xs bg-slate-50 dark:bg-slate-950 focus-visible:ring-orange-500"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  Preferensi Kanal Kontak
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(['WHATSAPP', 'PHONE', 'EMAIL'] as const).map((ch) => (
                    <button
                      type="button"
                      key={ch}
                      onClick={() => setPreferredContact(ch)}
                      className={`py-2 text-xs font-bold rounded-[10px] border transition-all ${
                        preferredContact === ch
                          ? 'bg-orange-600 text-white border-orange-600 shadow-xs'
                          : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      {ch}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  Pesan atau Informasi yang Dibutuhkan <span className="text-rose-500">*</span>
                </label>
                <Textarea
                  required
                  rows={4}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Sebutkan tipe kendaraan yang Anda minati, rencana pembelian, atau pertanyaan lainnya..."
                  className="rounded-[12px] text-xs resize-none bg-slate-50 dark:bg-slate-950 focus-visible:ring-orange-500"
                />
              </div>

              <Button
                type="submit"
                disabled={isSubmitting}
                className="w-full h-12 rounded-[14px] bg-orange-600 hover:bg-orange-700 active:bg-orange-800 text-white font-bold text-sm shadow-sm flex items-center justify-center gap-2 transition-transform active:scale-95 mt-2"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-pulse" />
                    <span>Mengirimkan Pesan...</span>
                  </>
                ) : (
                  <>
                    <Send className="h-4 w-4" />
                    <span>Kirim Pesan ke Konsultan</span>
                  </>
                )}
              </Button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
