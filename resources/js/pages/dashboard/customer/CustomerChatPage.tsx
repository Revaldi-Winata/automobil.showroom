import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../../../context/AuthContext';
import { publicApi, vehicleApi } from '../../../services/api';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../../../components/ui/card';
import { Button } from '../../../components/ui/button';
import { Input } from '../../../components/ui/input';
import { Badge } from '../../../components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../../components/ui/select';
import {
  MessageSquare,
  Send,
  Phone,
  Car,
  Clock,
  CheckCheck,
  Sparkles,
  Search,
  ExternalLink,
  Info,
} from 'lucide-react';
import { Link } from 'react-router-dom';

interface ChatMessage {
  id: string;
  sender: 'CUSTOMER' | 'ADVISOR' | 'SYSTEM';
  senderName: string;
  text: string;
  timestamp: string;
  vehicleRef?: {
    id: number;
    title: string;
    price: number;
    photoUrl?: string;
  };
}

export const CustomerChatPage: React.FC = () => {
  const { user } = useAuth();

  // Helper formatting harga aman (mencegah error undefined.toLocaleString)
  const formatPrice = (val?: number | string | null): string => {
    const num = Number(val);
    return isNaN(num) ? '0' : num.toLocaleString('id-ID');
  };

  // Helper ekstraksi nama mobil aman
  const getVehicleTitle = (v: any): string => {
    if (!v) return 'Unit Armada Showroom';
    if (typeof v.title === 'string' && v.title.trim()) return v.title;
    const brandName = typeof v.brand === 'object' ? v.brand?.name : v.brand || v.variant?.model?.brand?.name || '';
    const modelName = typeof v.model === 'object' ? v.model?.name : v.model || v.variant?.model?.name || '';
    const variantName = typeof v.variant === 'object' ? v.variant?.name : v.variant || v.variant?.name || '';
    const combined = `${brandName} ${modelName} ${variantName}`.trim();
    return combined || 'Armada Mobil Showroom';
  };

  // State percakapan dengan sanitasi data tersimpan
  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    try {
      const saved = localStorage.getItem(`customer_chat_${user?.id || 'guest'}`);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed.map((m: any, index: number): ChatMessage => ({
            id: String(m.id || `msg-${index}-${Date.now()}`),
            sender: m.sender === 'CUSTOMER' ? 'CUSTOMER' : m.sender === 'SYSTEM' ? 'SYSTEM' : 'ADVISOR',
            senderName: String(m.senderName || (m.sender === 'CUSTOMER' ? (user?.fullName || 'Anda') : 'AutoMobil Advisor')),
            text: String(m.text || ''),
            timestamp: String(m.timestamp || 'Baru saja'),
            vehicleRef: m.vehicleRef
              ? {
                  id: Number(m.vehicleRef.id) || 0,
                  title: String(m.vehicleRef.title || 'Unit Showroom'),
                  price: Number(m.vehicleRef.price) || 0,
                  photoUrl: m.vehicleRef.photoUrl ? String(m.vehicleRef.photoUrl) : undefined,
                }
              : undefined,
          }));
        }
      }
    } catch (e) {
      console.warn('Gagal membaca percakapan tersimpan:', e);
    }
    return [
      {
        id: 'msg-welcome',
        sender: 'ADVISOR',
        senderName: 'AutoMobil Concierge Advisor',
        text: `Halo ${user?.fullName || 'Bpk/Ibu'}! Selamat datang di layanan live chat resmi AutoMobil IMS. Ada yang bisa kami bantu terkait konsultasi armada showroom, penjadwalan test drive, atau kalkulasi simulasi kredit?`,
        timestamp: 'Hari ini',
      },
    ];
  });

  const [inputMessage, setInputMessage] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [selectedVehicleId, setSelectedVehicleId] = useState<number | undefined>(undefined);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Ambil daftar mobil showroom untuk pilihan referensi cepat
  const { data: vehiclesRes } = useQuery({
    queryKey: ['chat-reference-vehicles'],
    queryFn: () => vehicleApi.getVehicles({ status: 'AVAILABLE', limit: 20 }),
  });

  const availableVehicles = useMemo(() => {
    const raw = vehiclesRes?.data;
    if (Array.isArray(raw)) return raw;
    if (Array.isArray(raw?.items)) return raw.items;
    return [];
  }, [vehiclesRes]);

  // Simpan riwayat chat ke LocalStorage
  useEffect(() => {
    try {
      localStorage.setItem(`customer_chat_${user?.id || 'guest'}`, JSON.stringify(messages));
    } catch (e) {
      console.warn('Gagal menyimpan chat:', e);
    }
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, user?.id]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = inputMessage.trim();
    if (!text && !selectedVehicleId) return;

    const chosenVehicle = availableVehicles.find((v: any) => v && v.id === selectedVehicleId);
    const now = new Date();
    const timeFormatted = now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
    const vehicleTitle = chosenVehicle ? getVehicleTitle(chosenVehicle) : '';

    const customerMsg: ChatMessage = {
      id: `cust-${Date.now()}`,
      sender: 'CUSTOMER',
      senderName: user?.fullName || 'Anda',
      text: text,
      timestamp: timeFormatted,
      vehicleRef: chosenVehicle
        ? {
            id: Number(chosenVehicle.id) || 0,
            title: vehicleTitle,
            price: Number(chosenVehicle.price || chosenVehicle.selling_price || 0),
            photoUrl: chosenVehicle.photos?.[0]?.photo_url || chosenVehicle.primaryPhoto || chosenVehicle.primaryPhotoUrl,
          }
        : undefined,
    };

    setMessages((prev) => [...prev, customerMsg]);
    setInputMessage('');
    setSelectedVehicleId(undefined);
    setIsSending(true);

    // Kirim juga ke backend CRM Inquiries agar sales staff menerima tiket inquiry resmi
    try {
      await publicApi.submitInquiry({
        fullName: user?.fullName || 'Pelanggan Web',
        phone: user?.phone || user?.customerProfile?.phone || '08120000000',
        email: user?.email || user?.customerProfile?.email || undefined,
        vehicleId: chosenVehicle?.id ? Number(chosenVehicle.id) : undefined,
        message: text + (vehicleTitle ? ` (Terkait unit: ${vehicleTitle})` : ''),
        preferredContact: 'WHATSAPP',
      });
    } catch (err) {
      console.warn('Gagal sinkron inquiry ke CRM:', err);
    }

    // Balasan otomatis dari Advisor Dealer
    setTimeout(() => {
      const advisorReply: ChatMessage = {
        id: `adv-${Date.now()}`,
        sender: 'ADVISOR',
        senderName: 'AutoMobil Sales Advisor',
        text: `Terima kasih atas pertanyaan Anda. Pesan ini telah tercatat dalam sistem CRM Showroom kami. Sales consultant kami juga dapat menghubungi Anda langsung via WhatsApp di ${user?.phone || user?.customerProfile?.phone || 'nomor kontak Anda'}. Jika membutuhkan respon instan tanpa menunggu, silakan klik tombol WhatsApp di atas.`,
        timestamp: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
      };
      setMessages((prev) => [...prev, advisorReply]);
      setIsSending(false);
    }, 1200);
  };

  const handleQuickQuestion = (presetText: string) => {
    setInputMessage(presetText);
  };

  return (
    <div className="space-y-4">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-2 border-b border-border/60">
        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-zinc-100 text-zinc-800 text-[11px] font-semibold mb-1">
            <Sparkles className="h-3.5 w-3.5 text-zinc-600" />
            <span>Layanan Tanya & Konsultasi Web</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground font-heading">
            Chat Showroom & Advisor
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Ajukan pertanyaan seputar ketersediaan armada, janji temu test drive, atau negosiasi langsung dengan tim advisor.
          </p>
        </div>

        <a
          href="https://wa.me/6281234567890?text=Halo%20AutoMobil,%20saya%20ingin%20konsultasi%20langsung%20dengan%20sales%20showroom"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-xs font-semibold text-emerald-800 transition-colors shadow-2xs"
        >
          <Phone className="h-3.5 w-3.5 text-emerald-600" />
          <span>Beralih ke WhatsApp Showroom</span>
        </a>
      </div>

      {/* Main Chat Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
        {/* Kolom Info Showroom & Rekomendasi Unit (1 Kolom) */}
        <div className="lg:col-span-1 space-y-3 order-2 lg:order-1">
          <Card className="rounded-[14px] border border-border/80 bg-card shadow-xs">
            <CardContent className="p-4 space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold text-foreground">
                <div className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                <span>Showroom AutoMobil IMS</span>
              </div>
              <p className="text-[11px] text-muted-foreground leading-relaxed">
                Tim Advisor kami aktif melayani konsultasi setiap hari pukul 08:30 - 20:00 WIB. Pertanyaan yang dikirimkan melalui web ini otomatis terdaftar di CRM Sales.
              </p>

              <div className="pt-2 border-t border-border/60 space-y-2">
                <span className="text-[10px] font-bold tracking-wider uppercase text-muted-foreground block">
                  Pertanyaan Populer
                </span>
                <div className="space-y-1.5">
                  {[
                    'Apakah unit yang di katalog siap untuk test drive hari ini?',
                    'Bisa minta rincian simulasi kredit DP 20% tenor 3 tahun?',
                    'Apakah bisa tukar tambah (trade-in) mobil lama saya?',
                  ].map((txt, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleQuickQuestion(txt)}
                      className="w-full text-left p-2 rounded-lg bg-zinc-50 hover:bg-zinc-100 text-[11px] text-zinc-700 font-medium transition-colors border border-zinc-200/60 leading-snug cursor-pointer"
                    >
                      &ldquo;{txt}&rdquo;
                    </button>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Kolom Percakapan Interaktif (3 Kolom) */}
        <div className="lg:col-span-3 order-1 lg:order-2">
          <Card className="rounded-[14px] border border-border/80 bg-card overflow-hidden shadow-xs flex flex-col h-[560px]">
            {/* Header Ruang Chat */}
            <div className="p-3.5 px-4 bg-zinc-50 border-b border-border flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="h-8 w-8 rounded-full bg-zinc-900 text-white flex items-center justify-center font-bold text-xs">
                  AM
                </div>
                <div>
                  <h3 className="text-xs font-bold text-foreground">Sales Advisor AutoMobil</h3>
                  <p className="text-[10px] text-emerald-600 font-medium flex items-center gap-1">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                    Online & Terhubung ke CRM Dealer
                  </p>
                </div>
              </div>

              <Link
                to="/dashboard/catalog"
                className="text-[11px] font-semibold text-zinc-600 hover:text-zinc-900 flex items-center gap-1 transition-colors"
              >
                <Car className="h-3.5 w-3.5 text-zinc-400" />
                <span>Lihat Katalog Armada</span>
              </Link>
            </div>

            {/* List Bubble Chat */}
            <div className="flex-1 p-4 overflow-y-auto space-y-3 bg-slate-50/50">
              {messages.map((m) => {
                const isCustomer = m.sender === 'CUSTOMER';
                return (
                  <div
                    key={m.id}
                    className={`flex flex-col ${isCustomer ? 'items-end' : 'items-start'}`}
                  >
                    <div className="flex items-center gap-1 text-[10px] text-muted-foreground mb-1 px-1">
                      <span>{m.senderName}</span>
                      <span>•</span>
                      <span>{m.timestamp}</span>
                    </div>

                    <div
                      className={`max-w-[85%] sm:max-w-[70%] rounded-2xl p-3 text-xs leading-relaxed shadow-xs ${
                        isCustomer
                          ? 'bg-zinc-900 text-white rounded-tr-xs'
                          : 'bg-white border border-border text-foreground rounded-tl-xs'
                      }`}
                    >
                      {/* Kartu Referensi Mobil jika ada */}
                      {m.vehicleRef && (
                        <div className="mb-2 p-2 rounded-xl bg-black/10 border border-white/20 flex items-center gap-2 text-white">
                          <Car className="h-4 w-4 shrink-0 text-orange-400" />
                          <div className="flex-1 min-w-0">
                            <p className="font-bold truncate text-[11px]">{m.vehicleRef.title || 'Unit Showroom'}</p>
                            <p className="font-mono text-[10px] text-orange-200">
                              Rp {formatPrice(m.vehicleRef.price)}
                            </p>
                          </div>
                        </div>
                      )}

                      <p className="whitespace-pre-wrap">{m.text}</p>
                    </div>
                  </div>
                );
              })}

              {isSending && (
                <div className="flex items-center gap-2 text-xs text-muted-foreground p-2">
                  <div className="flex gap-1">
                    <span className="h-1.5 w-1.5 rounded-full bg-zinc-400 animate-bounce" />
                    <span className="h-1.5 w-1.5 rounded-full bg-zinc-400 animate-bounce [animation-delay:0.2s]" />
                    <span className="h-1.5 w-1.5 rounded-full bg-zinc-400 animate-bounce [animation-delay:0.4s]" />
                  </div>
                  <span className="text-[11px]">Advisor sedang membalas...</span>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Input Form Bar */}
            <form onSubmit={handleSendMessage} className="p-3 bg-card border-t border-border space-y-2 shrink-0">
              {/* Optional: Lampiran Mobil Referensi dengan Reusable Select */}
              {availableVehicles.length > 0 && (
                <div className="flex items-center gap-2">
                  <span className="text-[10px] text-muted-foreground shrink-0 font-medium">Sertakan Unit Mobil:</span>
                  <div className="flex-1 min-w-0">
                    <Select
                      value={selectedVehicleId ? String(selectedVehicleId) : 'NONE'}
                      onValueChange={(val) => setSelectedVehicleId(val === 'NONE' ? undefined : Number(val))}
                    >
                      <SelectTrigger className="w-full h-8 text-xs">
                        <SelectValue placeholder="-- Tanpa Lampiran Unit (Konsultasi Umum) --" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="NONE">-- Tanpa Lampiran Unit (Konsultasi Umum) --</SelectItem>
                        {availableVehicles.map((v: any, idx: number) => {
                          const vId = v && v.id ? String(v.id) : `v-${idx}`;
                          const vTitle = getVehicleTitle(v);
                          const vPrice = formatPrice(v?.price || v?.selling_price);
                          return (
                            <SelectItem key={vId} value={vId}>
                              {vTitle} (Rp {vPrice})
                            </SelectItem>
                          );
                        })}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              )}

              <div className="flex items-center gap-2">
                <Input
                  value={inputMessage}
                  onChange={(e) => setInputMessage(e.target.value)}
                  placeholder="Ketik pertanyaan Anda ke advisor showroom..."
                  className="h-9 text-xs flex-1"
                />
                <Button
                  type="submit"
                  disabled={!inputMessage.trim() && !selectedVehicleId}
                  className="h-9 px-4 text-xs font-semibold rounded-lg bg-zinc-900 text-white hover:bg-zinc-800 gap-1.5 shrink-0 cursor-pointer"
                >
                  <Send className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Kirim</span>
                </Button>
              </div>
            </form>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default CustomerChatPage;
