import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { AxiosError } from 'axios';
import { Navigate } from 'react-router-dom';
import { useToast } from '../../../context/ToastContext';
import { customerPortalApi, vehicleApi } from '../../../services/api';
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
import { UnauthorizedView } from '../../../layouts/components/UnauthorizedView';
import { formatCustomerDate, getCustomerVehicleTitle } from '../../../components/customer/customerStatusMapper';
import {
  AlertTriangle,
  Car,
  Loader2,
  MessageSquare,
  RefreshCw,
  Send,
  WifiOff,
} from 'lucide-react';

interface ChatMessageItem {
  id: number;
  senderType: 'GUEST' | 'STAFF';
  message: string;
  createdAt: string;
}

export const CustomerChatPage: React.FC = () => {
  const { toast } = useToast();

  const [roomId, setRoomId] = useState<number | null>(null);
  const [roomStatus, setRoomStatus] = useState<'OPEN' | 'CLOSED' | null>(null);
  const [messages, setMessages] = useState<ChatMessageItem[]>([]);
  const [inputMessage, setInputMessage] = useState('');
  const [selectedVehicleId, setSelectedVehicleId] = useState<string>('none');
  const [isLoadingRoom, setIsLoadingRoom] = useState(true);
  const [authErrorStatus, setAuthErrorStatus] = useState<401 | 403 | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isPollingDegraded, setIsPollingDegraded] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [isRateLimited, setIsRateLimited] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const lastMessageIdRef = useRef<number>(0);

  const { data: vehiclesRes } = useQuery({
    queryKey: ['customer-chat-vehicles'],
    queryFn: () => vehicleApi.getVehicles({ status: 'AVAILABLE', limit: 30 }),
  });

  const availableVehicles = useMemo(() => {
    const raw = vehiclesRes?.data;
    if (Array.isArray(raw)) return raw;
    if (Array.isArray(raw?.items)) return raw.items;
    return [];
  }, [vehiclesRes]);

  const loadInitialRoom = async () => {
    setIsLoadingRoom(true);
    setLoadError(null);
    setAuthErrorStatus(null);
    try {
      const res = await customerPortalApi.getChatRoom();
      const payload = res?.data;
      const loadedMessages: ChatMessageItem[] = Array.isArray(payload?.messages) ? payload.messages : [];
      setRoomId(payload?.roomId ?? null);
      setRoomStatus(payload?.status ?? null);
      setMessages(loadedMessages);
      if (payload?.vehicleId) {
        setSelectedVehicleId(String(payload.vehicleId));
      }
      lastMessageIdRef.current = loadedMessages.length > 0 ? loadedMessages[loadedMessages.length - 1].id : 0;
    } catch (err) {
      const status = (err as AxiosError)?.response?.status;
      if (status === 401 || status === 403) {
        setAuthErrorStatus(status);
      } else {
        setLoadError('Gagal memuat ruang chat sales.');
      }
    } finally {
      setIsLoadingRoom(false);
    }
  };

  useEffect(() => {
    loadInitialRoom();
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  useEffect(() => {
    if (!roomId || roomStatus === 'CLOSED' || authErrorStatus) {
      return;
    }

    const pollMessages = async () => {
      if (document.visibilityState !== 'visible') return;
      try {
        const res = await customerPortalApi.getChatMessages(roomId, lastMessageIdRef.current || undefined);
        const payload = res?.data;
        setIsPollingDegraded(false);

        if (payload?.status === 'CLOSED') {
          setRoomStatus('CLOSED');
        }

        const incoming: ChatMessageItem[] = Array.isArray(payload?.messages) ? payload.messages : [];
        if (incoming.length > 0) {
          setMessages((prev) => {
            const existingIds = new Set(prev.map((m) => m.id));
            const unique = incoming.filter((m) => !existingIds.has(m.id));
            return unique.length > 0 ? [...prev, ...unique] : prev;
          });
          lastMessageIdRef.current = incoming[incoming.length - 1].id;
        }
      } catch (err) {
        const status = (err as AxiosError)?.response?.status;
        if (status === 401 || status === 403) {
          setAuthErrorStatus(status);
          return;
        }
        setIsPollingDegraded(true);
      }
    };

    const intervalId = window.setInterval(pollMessages, 5000);
    return () => window.clearInterval(intervalId);
  }, [roomId, roomStatus, authErrorStatus]);

  if (authErrorStatus === 401) {
    return <Navigate to="/login" replace />;
  }
  if (authErrorStatus === 403) {
    return <UnauthorizedView />;
  }

  const handleStartNewSession = () => {
    setRoomId(null);
    setRoomStatus('OPEN');
    setMessages([]);
    lastMessageIdRef.current = 0;
    setIsPollingDegraded(false);
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = inputMessage.trim();
    if (!text || isSending || isRateLimited || roomStatus === 'CLOSED') return;

    if (text.length > 1000) {
      toast.error('Pesan maksimal 1000 karakter.', 'Validasi Pesan');
      return;
    }

    setIsSending(true);
    try {
      const res = await customerPortalApi.sendChatMessage({
        message: text,
        vehicleId: selectedVehicleId !== 'none' ? Number(selectedVehicleId) : null,
        roomId: roomId ?? null,
      });

      const payload = res?.data;
      if (payload?.roomId) {
        setRoomId(payload.roomId);
        setRoomStatus('OPEN');
      }
      if (payload?.message) {
        setMessages((prev) => {
          const exists = prev.some((m) => m.id === payload.message.id);
          return exists ? prev : [...prev, payload.message];
        });
        lastMessageIdRef.current = payload.message.id;
      }
      setInputMessage('');
    } catch (err) {
      const axiosErr = err as AxiosError<{ message?: string }>;
      const status = axiosErr?.response?.status;
      if (status === 401 || status === 403) {
        setAuthErrorStatus(status);
      } else if (status === 409) {
        setRoomStatus('CLOSED');
        toast.info('Sesi chat telah ditutup oleh tim sales. Klik Mulai Sesi Baru untuk melanjutkan.', 'Sesi Selesai');
      } else if (status === 429) {
        setIsRateLimited(true);
        toast.info('Terlalu banyak permintaan, coba lagi sebentar.', 'Batas Pengiriman');
        window.setTimeout(() => setIsRateLimited(false), 5000);
      } else {
        toast.error(axiosErr?.response?.data?.message || 'Gagal mengirim pesan. Coba lagi.', 'Gagal Mengirim');
      }
    } finally {
      setIsSending(false);
    }
  };

  const statusBadge =
    roomStatus === 'CLOSED'
      ? { label: 'Selesai', variant: 'secondary' as const }
      : roomId
      ? { label: 'Aktif', variant: 'success' as const }
      : { label: 'Menunggu Balasan', variant: 'warning' as const };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">Chat Sales</h1>
          <p className="text-sm text-muted-foreground">
            Konsultasi langsung dengan tim sales showroom untuk ketersediaan unit, harga, dan pengajuan kredit.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {isPollingDegraded && (
            <Badge variant="warning" className="gap-1">
              <WifiOff className="h-3 w-3" strokeWidth={1.75} />
              Koneksi terganggu
            </Badge>
          )}
          <Badge variant={statusBadge.variant}>{statusBadge.label}</Badge>
        </div>
      </div>

      {isLoadingRoom ? (
        <div className="rounded-xl border border-border bg-card p-6 space-y-3">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin text-flush-orange-600" strokeWidth={1.75} />
            <span>Memuat percakapan dengan tim sales...</span>
          </div>
          <div className="h-64 w-full rounded-lg bg-stone-100 animate-pulse" />
        </div>
      ) : loadError ? (
        <div className="rounded-xl border border-border bg-card p-8 text-center space-y-3">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-rose-50 border border-rose-200 text-rose-600">
            <AlertTriangle className="h-5 w-5" strokeWidth={1.75} />
          </div>
          <p className="text-sm font-semibold text-foreground">{loadError}</p>
          <Button variant="outline" size="sm" onClick={loadInitialRoom}>
            Coba Lagi
          </Button>
        </div>
      ) : (
        <Card className="rounded-xl border border-border bg-card overflow-hidden">
          <CardHeader className="border-b border-border bg-stone-50/70 py-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <CardTitle className="text-base font-semibold flex items-center gap-2">
                  <MessageSquare className="h-4 w-4 text-flush-orange-600" strokeWidth={1.75} />
                  Ruang Konsultasi Sales
                </CardTitle>
                <CardDescription>
                  Pesan Anda langsung masuk ke panel Pesan Masuk Web tim sales AutoMobil.
                </CardDescription>
              </div>
              <div className="w-full sm:w-72">
                <Select value={selectedVehicleId} onValueChange={setSelectedVehicleId} disabled={roomStatus === 'CLOSED'}>
                  <SelectTrigger className="rounded-lg">
                    <div className="flex items-center gap-2 truncate">
                      <Car className="h-4 w-4 text-muted-foreground shrink-0" strokeWidth={1.75} />
                      <SelectValue placeholder="Pilih unit referensi (opsional)" />
                    </div>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Tanpa unit referensi</SelectItem>
                    {availableVehicles.map((v: any) => (
                      <SelectItem key={v.id} value={String(v.id)}>
                        {getCustomerVehicleTitle(v)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardHeader>

          <CardContent className="p-0">
            <div className="h-[420px] overflow-y-auto p-4 space-y-3 bg-stone-50/40">
              {messages.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center space-y-2 px-4">
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-flush-orange-50 border border-flush-orange-200 text-flush-orange-600">
                    <MessageSquare className="h-5 w-5" strokeWidth={1.75} />
                  </div>
                  <p className="text-sm font-semibold text-foreground">Belum Ada Percakapan</p>
                  <p className="text-xs text-muted-foreground max-w-sm">
                    Ketik pesan pertama Anda di bawah untuk terhubung langsung dengan sales consultant kami.
                  </p>
                </div>
              ) : (
                messages.map((msg) => {
                  const isCustomer = msg.senderType === 'GUEST';
                  return (
                    <div key={msg.id} className={`flex ${isCustomer ? 'justify-end' : 'justify-start'}`}>
                      <div
                        className={`max-w-[78%] rounded-xl px-4 py-2.5 text-sm space-y-1 ${
                          isCustomer
                            ? 'bg-flush-orange-600 text-white'
                            : 'bg-card border border-border text-foreground'
                        }`}
                      >
                        <p className="whitespace-pre-wrap break-words leading-relaxed">{msg.message}</p>
                        <p
                          className={`text-[11px] tabular-nums ${
                            isCustomer ? 'text-flush-orange-100 text-right' : 'text-muted-foreground'
                          }`}
                        >
                          {isCustomer ? 'Anda' : 'Tim Sales'} • {formatCustomerDate(msg.createdAt, true)}
                        </p>
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={messagesEndRef} />
            </div>

            {roomStatus === 'CLOSED' ? (
              <div className="border-t border-border bg-stone-100 p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <p className="text-xs text-muted-foreground font-medium">
                  Sesi chat selesai. Klik tombol di samping jika Anda ingin memulai konsultasi baru.
                </p>
                <Button size="sm" onClick={handleStartNewSession}>
                  <RefreshCw className="h-4 w-4 mr-1.5" strokeWidth={1.75} />
                  Mulai Sesi Baru
                </Button>
              </div>
            ) : (
              <form onSubmit={handleSendMessage} className="border-t border-border bg-card p-4 flex items-center gap-2">
                <Input
                  value={inputMessage}
                  onChange={(e) => setInputMessage(e.target.value)}
                  placeholder="Tulis pesan untuk tim sales..."
                  maxLength={1000}
                  className="rounded-lg"
                  disabled={isSending || isRateLimited}
                />
                <Button
                  type="submit"
                  disabled={isSending || isRateLimited || inputMessage.trim().length === 0}
                  className="shrink-0"
                >
                  {isSending ? (
                    <Loader2 className="h-4 w-4 animate-spin mr-1.5" strokeWidth={1.75} />
                  ) : (
                    <Send className="h-4 w-4 mr-1.5" strokeWidth={1.75} />
                  )}
                  Kirim
                </Button>
              </form>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default CustomerChatPage;
