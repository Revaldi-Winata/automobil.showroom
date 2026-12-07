import React, { useState, useEffect } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import axios from 'axios';
import {
  Menu,
  X,
  Car,
  ArrowUpRight,
  ArrowUp,
  Instagram,
  Youtube,
  MapPin,
  ChevronDown,
  Scale,
  ShieldCheck,
  Calculator,
  CalendarCheck,
  RefreshCw,
  MessageCircle,
  Send,
  Lock,
  Clock,
  Wrench,
} from 'lucide-react';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { NumericInput } from '../components/ui/numeric-input';
import { Textarea } from '../components/ui/textarea';
import { useAuth } from '../context/AuthContext';

const serviceMegaItems = [
  {
    icon: Scale,
    title: 'Komparasi Harga & Unit',
    desc: 'Bandingkan spesifikasi dan harga antar unit.',
    to: '/compare',
  },
  {
    icon: CalendarCheck,
    title: 'Jadwal Test Drive',
    desc: 'Uji berkendara langsung di showroom kami.',
    to: '/test-drive',
  },
  {
    icon: RefreshCw,
    title: 'Trade-In Mobil Lama',
    desc: 'Tukar tambah unit lama dengan penaksiran transparan.',
    to: '/trade-in',
  },
  {
    icon: ShieldCheck,
    title: 'Garansi & After-Sales',
    desc: 'Garansi mesin 1 tahun & dukungan darurat.',
    to: '/warranty',
  },
  {
    icon: Calculator,
    title: 'Simulasi Kredit & Pembiayaan',
    desc: 'Hitung estimasi cicilan dengan rekanan leasing resmi.',
    to: '/financing',
    fullWidth: true,
  },
];

const navLinks = [
  { label: 'Beranda', to: '/' },
  { label: 'Katalog', to: '/catalog' },
  { label: 'Workshop', to: '/workshop' },
];

interface GuestChatMessage {
  id: string;
  sender: 'guest' | 'admin';
  text: string;
  time: string;
}

interface GuestChatSession {
  sessionId: string;
  phone: string;
  name?: string;
  status: 'WAITING' | 'ACTIVE' | 'CLOSED';
  messages: GuestChatMessage[];
}

const CHAT_STORAGE_KEY = 'automobil_guest_chat_session_v1';

export const PublicLayout: React.FC = () => {
  const { isAuthenticated } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const location = useLocation();
  const isHome =
    location.pathname === '/' ||
    location.pathname === '/catalog' ||
    location.pathname === '/workshop' ||
    location.pathname === '/compare' ||
    location.pathname === '/test-drive' ||
    location.pathname === '/trade-in' ||
    location.pathname === '/warranty' ||
    location.pathname === '/financing' ||
    location.pathname === '/partner';

  useEffect(() => {
    if (!location.hash) {
      window.scrollTo(0, 0);
    }
  }, [location.pathname, location.hash]);

  useEffect(() => {
    const onScroll = () => {
      const next = window.scrollY > 40;
      setScrolled((prev) => (prev === next ? prev : next));
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Di atas hero: pill transparan; saat scroll: pill flat putih solid (tanpa glass)
  const overHero = isHome && !scrolled;

  return (
    <div className="min-h-screen bg-[#FAFAF9] text-[#1C1917] flex flex-col">
      {/* Floating Pill Topbar (Transparent over Hero, Flat White on Scroll) */}
      <header className="fixed top-4 left-0 right-0 z-50 px-4 sm:px-6">
        <div
          className={`mx-auto max-w-6xl rounded-full px-3 sm:px-4 h-14 flex items-center justify-between gap-4 transition-all duration-200 ${
            overHero
              ? 'bg-transparent text-white border border-transparent shadow-none'
              : 'bg-white text-stone-900 border border-stone-200 shadow-[0_10px_30px_rgba(28,25,23,0.08)]'
          }`}
        >
          {/* Brand */}
          <Link
            to="/"
            className={`flex items-center gap-2.5 pl-1.5 font-semibold tracking-tight shrink-0 ${
              overHero ? 'text-white' : 'text-stone-900'
            }`}
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-flush-orange-600 text-white">
              <Car className="h-4 w-4" strokeWidth={2} />
            </span>
            <span className="text-sm sm:text-base tracking-tight">
              Auto<span className="text-flush-orange-500">Mobil</span>
            </span>
          </Link>

          {/* Center Nav (Stone Segmented Pill Track) */}
          <nav
            className={`hidden md:flex items-center gap-0.5 rounded-full p-1 transition-colors duration-200 ${
              overHero ? 'bg-stone-900/75' : 'bg-stone-100'
            }`}
          >
            {navLinks.map((item) => {
              const active =
                item.to === '/'
                  ? location.pathname === '/'
                  : !item.to.includes('#') && location.pathname.startsWith(item.to);
              const isHash = item.to.includes('#');

              const cls = `px-4 py-1.5 rounded-full text-[13px] font-medium tracking-tight transition-all duration-200 ${
                active
                  ? 'bg-flush-orange-600 text-white shadow-sm'
                  : overHero
                    ? 'text-stone-300 hover:text-white'
                    : 'text-stone-600 hover:text-stone-900'
              }`;

              return isHash ? (
                <a key={item.to} href={item.to} className={cls}>
                  {item.label}
                </a>
              ) : (
                <Link key={item.to} to={item.to} className={cls}>
                  {item.label}
                </Link>
              );
            })}

            {/* Wide Layanan Mega-Dropdown */}
            <div className="relative group">
              {(() => {
                const isServiceActive = serviceMegaItems.some((s) =>
                  location.pathname.startsWith(s.to)
                );
                return (
                  <button
                    type="button"
                    className={`inline-flex items-center gap-1 px-4 py-1.5 rounded-full text-[13px] font-medium tracking-tight transition-all duration-200 ${
                      isServiceActive
                        ? 'bg-flush-orange-600 text-white shadow-sm'
                        : overHero
                          ? 'text-stone-300 hover:text-white'
                          : 'text-stone-600 hover:text-stone-900'
                    }`}
                  >
                    Layanan
                    <ChevronDown className="h-3.5 w-3.5 transition-transform duration-200 group-hover:rotate-180" />
                  </button>
                );
              })()}

              <div className="pointer-events-none opacity-0 translate-y-2 group-hover:pointer-events-auto group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-200 absolute left-1/2 -translate-x-1/2 top-full pt-3 w-[540px]">
                <div className="rounded-3xl bg-white border border-stone-200 shadow-xl p-4 grid grid-cols-2 gap-2 text-left">
                  {serviceMegaItems.map((srv) => {
                    const subActive = location.pathname.startsWith(srv.to);
                    return (
                      <Link
                        key={srv.title}
                        to={srv.to}
                        className={`flex items-start gap-3 rounded-2xl p-3 border-b border-dashed border-stone-200 transition-colors ${
                          subActive
                            ? 'bg-flush-orange-50/90'
                            : srv.fullWidth
                              ? 'col-span-2 bg-stone-50/70 border-b-0 hover:bg-stone-100/70'
                              : 'hover:bg-stone-50'
                        } ${srv.fullWidth ? 'col-span-2 border-b-0' : ''}`}
                      >
                        <span
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                            subActive
                              ? 'bg-flush-orange-600 text-white'
                              : 'bg-flush-orange-50 text-flush-orange-600'
                          }`}
                        >
                          <srv.icon className="h-4 w-4" strokeWidth={1.75} />
                        </span>
                        <div>
                          <p
                            className={`text-xs font-semibold ${
                              subActive ? 'text-flush-orange-700' : 'text-stone-900'
                            }`}
                          >
                            {srv.title}
                          </p>
                          <p className="text-[11px] text-stone-500 mt-0.5 leading-snug">{srv.desc}</p>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              </div>
            </div>

            <Link
              to="/partner"
              className={`px-4 py-1.5 rounded-full text-[13px] font-medium tracking-tight transition-colors duration-200 ${
                location.pathname === '/partner'
                  ? 'bg-flush-orange-600 text-white shadow-sm'
                  : overHero
                    ? 'text-stone-300 hover:text-white'
                    : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              Partner
            </Link>
          </nav>

          {/* Right Actions */}
          <div className="hidden md:flex items-center gap-2 shrink-0">
            <Link
              to={
                isAuthenticated
                  ? '/dashboard'
                  : `/login?redirect=${encodeURIComponent(location.pathname + location.search)}`
              }
              className={`px-3.5 py-1.5 rounded-full text-[13px] font-medium transition-colors duration-200 ${
                overHero
                  ? 'text-stone-200 hover:text-white hover:bg-black/20'
                  : 'text-stone-600 hover:text-stone-900 hover:bg-stone-100'
              }`}
            >
              {isAuthenticated ? 'Dashboard' : 'Masuk'}
            </Link>
            <span
              className={`h-4 w-px ${overHero ? 'bg-white/20' : 'bg-stone-200'}`}
              aria-hidden="true"
            />
            <Button
              asChild
              size="sm"
              className="group rounded-full bg-flush-orange-600 hover:bg-flush-orange-700 text-white h-9 px-4 text-[13px] font-medium transition-colors duration-200"
            >
              <Link to="/test-drive" className="flex items-center gap-1.5">
                Test Drive
                <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </Link>
            </Button>
          </div>

          {/* Mobile Hamburger */}
          <button
            type="button"
            aria-label={mobileOpen ? 'Tutup menu' : 'Buka menu'}
            onClick={() => setMobileOpen((prev) => !prev)}
            className={`md:hidden flex h-9 w-9 items-center justify-center rounded-full transition-colors ${
              overHero
                ? 'bg-white/10 text-white hover:bg-white/20'
                : 'bg-stone-100 text-stone-800 hover:bg-stone-200'
            }`}
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>

        {/* Mobile Flat Drawer */}
        {mobileOpen && (
          <div
            className={`md:hidden mx-auto max-w-6xl mt-2 rounded-3xl border p-4 space-y-2 shadow-lg ${
              overHero
                ? 'bg-[#141210] border-white/15 text-white'
                : 'bg-white border-stone-200 text-stone-900'
            }`}
          >
            {navLinks.map((item) => (
              <a
                key={item.to}
                href={item.to}
                onClick={() => setMobileOpen(false)}
                className={`block px-4 py-2.5 rounded-2xl text-sm font-medium transition-colors ${
                  overHero
                    ? 'text-stone-200 hover:bg-white/10'
                    : 'text-stone-700 hover:bg-stone-100'
                }`}
              >
                {item.label}
              </a>
            ))}
            <div className="pt-2 border-t border-stone-200/20 flex flex-col gap-2">
              <Button
                asChild
                variant="outline"
                className={`w-full h-10 rounded-full ${
                  overHero
                    ? 'border-white/20 bg-transparent text-white hover:bg-white/10'
                    : 'border-stone-200 bg-white text-stone-800'
                }`}
              >
                <Link
                  to={
                    isAuthenticated
                      ? '/dashboard'
                      : `/login?redirect=${encodeURIComponent(location.pathname + location.search)}`
                  }
                  onClick={() => setMobileOpen(false)}
                >
                  {isAuthenticated ? 'Dashboard' : 'Masuk'}
                </Link>
              </Button>
              <Button
                asChild
                className="w-full h-10 rounded-full bg-flush-orange-600 hover:bg-flush-orange-700 text-white"
              >
                <Link to="/test-drive" onClick={() => setMobileOpen(false)}>
                  Booking Test Drive
                </Link>
              </Button>
            </div>
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="flex-1">
        <Outlet />
      </main>

      {/* Minimalist Contrasting Dark Footer with Full-Width Submerged AUTOMOBIL */}
      <footer className="mt-24 min-h-[70vh] bg-[#141210] text-stone-400 pt-16 flex flex-col justify-between overflow-hidden">
        <div className="mx-auto max-w-6xl w-full px-4 sm:px-6 space-y-12">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
            <div className="md:col-span-5 space-y-3">
              <p className="text-xl sm:text-2xl font-semibold tracking-tight text-white">
                Auto<span className="text-flush-orange-500">Mobil</span> Showroom
              </p>
              <p className="text-sm text-stone-400 max-w-sm leading-relaxed">
                Showroom mobil pilihan dengan inspeksi 150+ titik, riwayat servis
                transparan, dan layanan bengkel resmi.
              </p>
            </div>

            <div className="md:col-span-7 flex md:justify-end">
              <div className="space-y-3 text-xs text-stone-400 text-justify max-w-md">
                <a
                  href="https://maps.google.com/?q=Universitas+Pamulang+Kampus+2+Viktor+Jl.+Raya+Puspitek+Buaran+Pamulang+Tangerang+Selatan"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-start gap-2 text-stone-200 hover:text-flush-orange-400 transition-colors"
                >
                  <MapPin className="h-4 w-4 text-flush-orange-500 shrink-0 mt-0.5" />
                  <span>
                    Jl. Raya Puspitek, Buaran, Kec. Pamulang, Kota Tangerang Selatan, Banten 15310
                  </span>
                </a>

                <div className="flex flex-col items-start gap-1.5">
                  <p className="inline-flex items-center gap-2 text-stone-300">
                    <Clock className="h-3.5 w-3.5 text-flush-orange-500 shrink-0" />
                    <span>Showroom: Buka Setiap Hari · 09.00 – 18.00 WIB</span>
                  </p>
                  <p className="inline-flex items-center gap-2 text-stone-300">
                    <Wrench className="h-3.5 w-3.5 text-flush-orange-500 shrink-0" />
                    <span>Bengkel &amp; Workshop: Buka Setiap Hari · 09.00 – 17.00 WIB</span>
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <a
                    href="https://instagram.com/automobil.official"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 h-8 px-3.5 rounded-full border border-white/15 text-stone-300 hover:text-white hover:border-white/40 transition-colors"
                  >
                    <Instagram className="h-3.5 w-3.5 text-flush-orange-400" />
                    <span>@automobil.official</span>
                  </a>
                  <a
                    href="https://youtube.com/@automobil.official"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 h-8 px-3.5 rounded-full border border-white/15 text-stone-300 hover:text-white hover:border-white/40 transition-colors"
                  >
                    <Youtube className="h-3.5 w-3.5 text-flush-orange-400" />
                    <span>automobil.official</span>
                  </a>
                </div>
              </div>
            </div>
          </div>

          <div className="pt-8 border-t border-white/10 grid grid-cols-1 sm:grid-cols-3 items-center gap-4 text-xs">
            <span className="text-stone-300">
              © {new Date().getFullYear()} AutoMobil. All rights reserved.
            </span>

            <div className="flex sm:justify-center">
              <button
                type="button"
                aria-label="Back to Top"
                onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                className="group flex h-9 w-9 items-center justify-center rounded-full border border-white/15 text-stone-200 hover:text-white hover:bg-white/10 transition-colors"
              >
                <ArrowUp className="h-4 w-4 transition-transform duration-200 group-hover:-translate-y-0.5" />
              </button>
            </div>

            <div className="flex items-center sm:justify-end gap-2.5 text-stone-400">
              <Link to="/privacy" className="hover:text-white transition-colors">
                Kebijakan Privasi
              </Link>
              <span className="text-stone-600">/</span>
              <Link to="/terms" className="hover:text-white transition-colors">
                Syarat &amp; Ketentuan
              </Link>
            </div>
          </div>
        </div>

        {/* Giant Edge-to-Edge Half-Submerged Wordmark (40% Opacity) */}
        <div
          aria-hidden="true"
          className="mt-10 w-full select-none overflow-hidden flex justify-between font-bold uppercase text-white/40 leading-[0.74] text-[13.5vw] translate-y-[22%]"
        >
          {'AUTOMOBIL'.split('').map((char, idx) => (
            <span key={idx}>{char}</span>
          ))}
        </div>
      </footer>

      {/* Guest Sales Chat Pop-up Widget (No Login Required, Immutable History) */}
      <GuestSalesChatWidget />
    </div>
  );
};

const GuestSalesChatWidget: React.FC = () => {
  const [open, setOpen] = useState(false);
  const [phone, setPhone] = useState('');
  const [name, setName] = useState('');
  const [message, setMessage] = useState('');
  const [replyText, setReplyText] = useState('');
  const [session, setSession] = useState<GuestChatSession | null>(() => {
    try {
      const raw = localStorage.getItem(CHAT_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as GuestChatSession) : null;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    if (!location.hash) {
      window.scrollTo(0, 0);
    }
  }, [location.pathname, location.hash]);

  useEffect(() => {
    if (session) {
      localStorage.setItem(CHAT_STORAGE_KEY, JSON.stringify(session));
    }
  }, [session]);

  const startChat = (e: React.FormEvent) => {
    e.preventDefault();
    if (!phone.trim() || !message.trim()) return;

    const now = new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
    const newSession: GuestChatSession = {
      sessionId: `guest-${Date.now()}`,
      phone: phone.trim(),
      name: name.trim() || undefined,
      status: 'WAITING',
      messages: [
        {
          id: `msg-${Date.now()}`,
          sender: 'guest',
          text: message.trim(),
          time: now,
        },
      ],
    };
    setSession(newSession);
    // Kirim inquiry ke CRM backend secara non-blocking
    axios
      .post('/api/crm/inquiries', {
        name: name.trim() || 'Pengunjung Portal',
        phone: phone.trim(),
        message: message.trim(),
        source: 'WEB_CHAT',
      })
      .catch(() => {});
    setMessage('');
  };

  const sendFollowUp = (e: React.FormEvent) => {
    e.preventDefault();
    if (!session || session.status === 'CLOSED' || !replyText.trim()) return;
    const now = new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
    setSession({
      ...session,
      messages: [
        ...session.messages,
        {
          id: `msg-${Date.now()}`,
          sender: 'guest',
          text: replyText.trim(),
          time: now,
        },
      ],
    });
    setReplyText('');
  };

  return (
    <div className="fixed bottom-5 right-5 z-50">
      {open && (
        <div className="mb-3 w-[340px] sm:w-[370px] rounded-3xl bg-white border border-stone-200 shadow-2xl overflow-hidden flex flex-col">
          {/* Header */}
          <div className="bg-[#141210] text-white px-5 py-4 flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold">Chat Sales AutoMobil</p>
              <p className="text-[11px] text-stone-400">
                {session
                  ? session.status === 'CLOSED'
                    ? 'Sesi ditutup oleh admin'
                    : session.status === 'ACTIVE'
                      ? 'Terhubung dengan Sales'
                      : 'Menunggu balasan admin...'
                  : 'Tanya unit, kredit, atau test drive'}
              </p>
            </div>
            <button
              type="button"
              aria-label="Tutup chat"
              onClick={() => setOpen(false)}
              className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Body */}
          {!session ? (
            <form onSubmit={startChat} className="p-5 space-y-3.5">
              <div className="space-y-1">
                <label className="text-xs font-medium text-stone-700">
                  No. HP / WhatsApp <span className="text-flush-orange-600">*</span>
                </label>
                <NumericInput
                  required
                  value={phone}
                  onValueChange={setPhone}
                  placeholder="Contoh: 081234567890"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-medium text-stone-700">
                  Nama <span className="text-stone-400">(Opsional)</span>
                </label>
                <Input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Nama Anda"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-medium text-stone-700">
                  Pesan <span className="text-flush-orange-600">*</span>
                </label>
                <Textarea
                  required
                  rows={3}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Tulis pertanyaan Anda..."
                />
              </div>

              <Button
                type="submit"
                className="w-full rounded-full bg-flush-orange-600 hover:bg-flush-orange-700 text-white h-10"
              >
                Mulai Chat
                <Send className="h-3.5 w-3.5 ml-1.5" />
              </Button>
            </form>
          ) : (
            <div className="flex flex-col h-80">
              {/* Progressing & Immutable Chat History */}
              <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-stone-50">
                <div className="text-center text-[10px] text-stone-400 flex items-center justify-center gap-1">
                  <Lock className="h-3 w-3" />
                  Riwayat chat tersimpan permanen
                </div>
                {session.messages.map((m) => (
                  <div
                    key={m.id}
                    className={`flex flex-col ${
                      m.sender === 'guest' ? 'items-end' : 'items-start'
                    }`}
                  >
                    <div
                      className={`max-w-[82%] rounded-2xl px-3.5 py-2 text-xs leading-relaxed ${
                        m.sender === 'guest'
                          ? 'bg-flush-orange-600 text-white'
                          : 'bg-white border border-stone-200 text-stone-800'
                      }`}
                    >
                      {m.text}
                    </div>
                    <span className="text-[10px] text-stone-400 mt-1 tabular-nums">{m.time}</span>
                  </div>
                ))}
              </div>

              {session.status === 'CLOSED' ? (
                <div className="p-3 bg-stone-100 border-t border-stone-200 text-center text-[11px] text-stone-600">
                  Sesi chat telah ditutup oleh admin. Riwayat tetap tersimpan.
                </div>
              ) : (
                <form
                  onSubmit={sendFollowUp}
                  className="p-3 bg-white border-t border-stone-200 flex items-center gap-2"
                >
                  <Input
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder="Ketik pesan lanjutan..."
                    className="h-9 rounded-full text-xs"
                  />
                  <Button
                    type="submit"
                    size="icon"
                    className="h-9 w-9 shrink-0 rounded-full bg-flush-orange-600 hover:bg-flush-orange-700 text-white"
                  >
                    <Send className="h-3.5 w-3.5" />
                  </Button>
                </form>
              )}
            </div>
          )}
        </div>
      )}

      {/* Floating Toggle Button (hilang saat pop-up terbuka) */}
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="inline-flex items-center gap-2 h-12 px-5 rounded-full bg-flush-orange-600 hover:bg-flush-orange-700 text-white text-xs font-semibold shadow-lg transition-colors"
        >
          <MessageCircle className="h-4 w-4" />
          Chat Sales
        </button>
      )}
    </div>
  );
};
