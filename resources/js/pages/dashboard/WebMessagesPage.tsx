import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { formatDistanceToNow, format } from 'date-fns';
import { id as idLocale } from 'date-fns/locale';
import {
  Inbox,
  Search,
  ExternalLink,
  UserPlus,
  CheckCircle,
  Send,
  Loader2,
  Download,
  MessageSquare,
  ChevronDown,
  PhoneCall,
  FileText,
  Lock,
  Receipt,
  Filter,
  RotateCcw,
  AlertTriangle,
} from 'lucide-react';
import { webChatApi } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { WebChatRoomListItem, WebChatMessageItem, WebChatRoomStatus } from '../../types/chat';
import { generateWaLink } from '../../utils/whatsapp';

import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { NumericInput } from '../../components/ui/numeric-input';
import { Badge } from '../../components/ui/badge';
import { Avatar, AvatarFallback } from '../../components/ui/avatar';
import { Textarea } from '../../components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../components/ui/select';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '../../components/ui/dropdown-menu';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../../components/ui/dialog';
import { Label } from '../../components/ui/label';
import { DatePicker } from '../../components/ui/date-picker';

// Modal untuk Bridge Transaksi Penjualan Showroom
import { CreateBookingModal } from '../../components/sales/CreateBookingModal';

export const WebMessagesPage: React.FC = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  // State Filter & Selection
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedRoomId, setSelectedRoomId] = useState<number | null>(null);

  // Chat Input State
  const [replyMessage, setReplyMessage] = useState<string>('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Modal States
  const [convertLeadOpen, setConvertLeadOpen] = useState<boolean>(false);
  const [leadBudget, setLeadBudget] = useState<string>('');
  const [leadNotes, setLeadNotes] = useState<string>('');

  const [closeConfirmOpen, setCloseConfirmOpen] = useState<boolean>(false);
  const [exportModalOpen, setExportModalOpen] = useState<boolean>(false);
  const [exportStartDate, setExportStartDate] = useState<string>('');
  const [exportEndDate, setExportEndDate] = useState<string>('');
  const [isExporting, setIsExporting] = useState<boolean>(false);

  // Transaction Bridge Modal
  const [bookingModalOpen, setBookingModalOpen] = useState<boolean>(false);

  const isFiltered = searchQuery.trim() !== '' || statusFilter !== 'ALL';

  const handleResetFilters = () => {
    setSearchQuery('');
    setStatusFilter('ALL');
  };

  // 1. Fetch Rooms List (TanStack Query dengan polling 5s)
  const {
    data: roomsData,
    isLoading: isRoomsLoading,
    isError: isRoomsError,
    refetch: refetchRooms,
  } = useQuery({
    queryKey: ['admin-web-chat-rooms', statusFilter, searchQuery],
    queryFn: () =>
      webChatApi.getRooms({
        status: statusFilter,
        search: searchQuery || undefined,
      }),
    refetchInterval: 5000,
  });

  const rooms: WebChatRoomListItem[] = roomsData?.data?.items || [];

  // Auto-select room pertama jika belum ada yang dipilih dan rooms tersedia
  useEffect(() => {
    if (!selectedRoomId && rooms.length > 0) {
      setSelectedRoomId(rooms[0].id);
    }
  }, [rooms, selectedRoomId]);

  // 2. Fetch Detail Room & Messages (Polling 3s untuk chat real-time)
  const {
    data: roomDetailData,
    isLoading: isMessagesLoading,
    isError: isMessagesError,
    refetch: refetchMessages,
  } = useQuery({
    queryKey: ['admin-web-chat-messages', selectedRoomId],
    queryFn: () => webChatApi.getRoomMessages(selectedRoomId!),
    enabled: !!selectedRoomId,
    refetchInterval: 3000,
  });

  const activeRoom = roomDetailData?.data?.room;
  const messages: WebChatMessageItem[] = roomDetailData?.data?.messages || [];

  // Scroll otomatis ke bawah jika ada pesan baru
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // 3. Mutasi Balas Pesan Admin
  const sendReplyMutation = useMutation({
    mutationFn: async (text: string) => {
      if (!selectedRoomId) throw new Error('Ruang obrolan belum dipilih');
      return webChatApi.sendAdminMessage(selectedRoomId, text);
    },
    onSuccess: () => {
      setReplyMessage('');
      queryClient.invalidateQueries({ queryKey: ['admin-web-chat-messages', selectedRoomId] });
      queryClient.invalidateQueries({ queryKey: ['admin-web-chat-rooms'] });
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || 'Gagal mengirim balasan pesan.');
    },
  });

  // 4. Mutasi Tutup Percakapan
  const closeRoomMutation = useMutation({
    mutationFn: async () => {
      if (!selectedRoomId) throw new Error('Ruang obrolan belum dipilih');
      return webChatApi.closeRoom(selectedRoomId);
    },
    onSuccess: () => {
      toast.success('Percakapan berhasil ditutup.');
      setCloseConfirmOpen(false);
      queryClient.invalidateQueries({ queryKey: ['admin-web-chat-messages', selectedRoomId] });
      queryClient.invalidateQueries({ queryKey: ['admin-web-chat-rooms'] });
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || 'Gagal menutup percakapan.');
    },
  });

  // 5. Mutasi Konversi ke Lead CRM
  const convertLeadMutation = useMutation({
    mutationFn: async () => {
      if (!selectedRoomId) throw new Error('Ruang obrolan belum dipilih');
      return webChatApi.convertLead(selectedRoomId, {
        budgetRange: leadBudget ? parseFloat(leadBudget) : undefined,
        notes: leadNotes || undefined,
      });
    },
    onSuccess: (res: any) => {
      toast.success(`Berhasil dikonversi menjadi Prospek Lead #${res?.data?.leadId || ''}.`);
      setConvertLeadOpen(false);
      setLeadBudget('');
      setLeadNotes('');
      queryClient.invalidateQueries({ queryKey: ['admin-web-chat-messages', selectedRoomId] });
      queryClient.invalidateQueries({ queryKey: ['admin-web-chat-rooms'] });
      queryClient.invalidateQueries({ queryKey: ['crm-leads'] });
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || 'Gagal mengonversi pesan ke Lead.');
    },
  });

  const handleSendReply = (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyMessage.trim() || sendReplyMutation.isPending || activeRoom?.status === 'CLOSED') {
      return;
    }
    sendReplyMutation.mutate(replyMessage);
  };

  const handleKeyDownTextarea = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendReply(e);
    }
  };

  const handleExportCsv = async () => {
    setIsExporting(true);
    try {
      const blob = await webChatApi.downloadExportCsv(exportStartDate || undefined, exportEndDate || undefined);
      const url = window.URL.createObjectURL(new Blob([blob], { type: 'text/csv' }));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `web-inquiries-export-${format(new Date(), 'yyyy-MM-dd')}.csv`);
      document.body.appendChild(link);
      link.click();
      link.parentNode?.removeChild(link);
      toast.success('Laporan CSV pesan masuk berhasil diunduh.');
      setExportModalOpen(false);
    } catch {
      toast.error('Gagal mengunduh file laporan CSV.');
    } finally {
      setIsExporting(false);
    }
  };

  const getStatusBadge = (status: WebChatRoomStatus) => {
    switch (status) {
      case 'OPEN':
        return <Badge variant="warning">Baru Masuk</Badge>;
      case 'ACTIVE':
        return <Badge variant="success">Aktif</Badge>;
      case 'CONVERTED_LEAD':
        return <Badge variant="info">Terkonversi</Badge>;
      case 'CLOSED':
        return <Badge variant="secondary">Selesai</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-stone-200 pb-6">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            Pesan Masuk Web
          </h1>
          <p className="text-sm text-muted-foreground">
            Pusat komunikasi calon pembeli digital, integrasi respon WhatsApp, dan jembatan transaksi showroom.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={() => setExportModalOpen(true)}>
            <Download className="h-4 w-4 mr-1.5" strokeWidth={1.75} />
            <span>Ekspor CSV</span>
          </Button>
        </div>
      </div>

      {/* Main Container: 2-Panel Layout (35% Left, 65% Right) */}
      <div className="h-[calc(100vh-200px)] min-h-[540px] flex border border-border rounded-xl bg-card overflow-hidden">
        {/* PANEL KIRI: Daftar Percakapan (35% Width) */}
        <div className="w-full sm:w-[35%] min-w-[300px] border-r border-border flex flex-col bg-stone-50/50">
          {/* Header Panel Kiri: Search & Filter */}
          <div className="p-3 border-b border-border space-y-2 bg-card">
            <div className="relative">
              <Search
                className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground"
                strokeWidth={1.75}
              />
              <Input
                placeholder="Cari nama, no. WA, unit..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9"
              />
            </div>

            <div className="flex items-center gap-2">
              <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v)}>
                <SelectTrigger>
                  <Filter className="h-4 w-4 mr-2 text-muted-foreground shrink-0" strokeWidth={1.75} />
                  <SelectValue placeholder="Semua Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">Semua Status</SelectItem>
                  <SelectItem value="OPEN">Baru Masuk</SelectItem>
                  <SelectItem value="ACTIVE">Aktif</SelectItem>
                  <SelectItem value="CONVERTED_LEAD">Terkonversi</SelectItem>
                  <SelectItem value="CLOSED">Selesai</SelectItem>
                </SelectContent>
              </Select>

              {isFiltered && (
                <Button variant="outline" size="sm" onClick={handleResetFilters}>
                  <RotateCcw className="h-4 w-4 mr-1.5" strokeWidth={1.75} />
                  <span>Reset</span>
                </Button>
              )}
            </div>
          </div>

          {/* List Rooms */}
          <div className="flex-1 overflow-y-auto divide-y divide-border">
            {isRoomsLoading ? (
              <div className="p-4 space-y-3">
                <div className="flex items-center justify-center gap-2 py-2 text-xs text-muted-foreground">
                  <Loader2 className="h-4 w-4 animate-spin text-flush-orange-600" strokeWidth={1.75} />
                  <span>Memuat daftar pesan masuk...</span>
                </div>
                <div className="h-10 w-full rounded-lg bg-stone-100 animate-pulse" />
                <div className="h-10 w-full rounded-lg bg-stone-100 animate-pulse" />
                <div className="h-10 w-full rounded-lg bg-stone-100 animate-pulse" />
              </div>
            ) : isRoomsError ? (
              <div className="p-8 text-center space-y-3">
                <AlertTriangle className="h-6 w-6 text-rose-600 mx-auto" strokeWidth={1.75} />
                <p className="text-xs text-rose-600">Gagal memuat daftar percakapan.</p>
                <Button variant="outline" size="sm" onClick={() => refetchRooms()}>
                  Coba Lagi
                </Button>
              </div>
            ) : rooms.length === 0 ? (
              <div className="p-8 text-center space-y-3">
                <div className="h-12 w-12 rounded-full bg-flush-orange-50 border border-flush-orange-200 text-flush-orange-600 flex items-center justify-center mx-auto">
                  <Inbox className="h-5 w-5" strokeWidth={1.75} />
                </div>
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-foreground">Tidak ada pesan masuk</p>
                  <p className="text-xs text-muted-foreground">
                    Tidak ada percakapan yang sesuai dengan filter pencarian.
                  </p>
                </div>
                {isFiltered && (
                  <Button variant="outline" size="sm" onClick={handleResetFilters}>
                    Reset Filter
                  </Button>
                )}
              </div>
            ) : (
              rooms.map((r) => {
                const isSelected = r.id === selectedRoomId;
                const initial = r.guestName.substring(0, 1).toUpperCase();

                return (
                  <div
                    key={r.id}
                    onClick={() => setSelectedRoomId(r.id)}
                    className={`p-3.5 cursor-pointer transition-colors text-left flex gap-3 ${
                      isSelected
                        ? 'bg-flush-orange-50/70 border-l-2 border-l-flush-orange-600'
                        : 'hover:bg-stone-50 bg-card'
                    }`}
                  >
                    <Avatar>
                      <AvatarFallback>{initial}</AvatarFallback>
                    </Avatar>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="font-semibold text-xs text-foreground truncate">
                          {r.guestName}
                        </span>
                        <span className="text-xs text-muted-foreground tabular-nums shrink-0">
                          {r.lastMessageAt
                            ? formatDistanceToNow(new Date(r.lastMessageAt), { addSuffix: true, locale: idLocale })
                            : ''}
                        </span>
                      </div>

                      {/* Badge Unit Mobil & Status */}
                      <div className="flex items-center gap-1.5 flex-wrap mb-1">
                        {r.vehicle && (
                          <Badge variant="outline" className="truncate max-w-[160px]">
                            {r.vehicle.title}
                          </Badge>
                        )}
                        {getStatusBadge(r.status)}
                      </div>

                      {/* Snippet Pesan Terakhir */}
                      <p className="text-xs text-muted-foreground truncate">
                        {r.lastMessage?.text || 'Mulai percakapan baru...'}
                      </p>
                    </div>

                    {/* Unread Count Badge */}
                    {r.unreadCount > 0 && (
                      <div className="shrink-0 flex items-center">
                        <Badge variant="default" className="tabular-nums">
                          {r.unreadCount}
                        </Badge>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* PANEL KANAN: Active Chat Room (65% Width) */}
        <div className="flex-1 flex flex-col h-full bg-card min-w-0">
          {!selectedRoomId || !activeRoom ? (
            /* Empty State */
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center space-y-3">
              <div className="h-12 w-12 rounded-full bg-flush-orange-50 border border-flush-orange-200 text-flush-orange-600 flex items-center justify-center">
                <MessageSquare className="h-5 w-5" strokeWidth={1.75} />
              </div>
              <h3 className="text-sm font-semibold text-foreground">
                Pilih Percakapan untuk Memulai
              </h3>
              <p className="text-xs text-muted-foreground max-w-sm">
                Pilih pesan masuk dari panel sebelah kiri untuk melihat rincian unit, riwayat obrolan, dan opsi penerbitan SPK.
              </p>
            </div>
          ) : (
            <>
              {/* Header Room Chat */}
              <div className="p-3.5 border-b border-border flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-card">
                <div className="flex items-center gap-3 min-w-0">
                  <Avatar>
                    <AvatarFallback>
                      {activeRoom.guestName.substring(0, 1).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h2 className="font-semibold text-sm text-foreground truncate">
                        {activeRoom.guestName}
                      </h2>
                      {getStatusBadge(activeRoom.status)}
                    </div>
                    <div className="flex items-center gap-2 text-xs text-muted-foreground mt-0.5 flex-wrap">
                      <span className="font-mono tabular-nums">{activeRoom.guestPhone}</span>
                      {activeRoom.assignedAdmin && (
                        <>
                          <span>&bull;</span>
                          <span>
                            Ditangani: <strong className="font-medium text-foreground">{activeRoom.assignedAdmin.name}</strong>
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                {/* Header Action Buttons */}
                <div className="flex items-center gap-2 shrink-0">
                  <Button variant="outline" size="sm" asChild>
                    <a
                      href={generateWaLink(
                        activeRoom.guestPhone,
                        activeRoom.guestName,
                        user?.fullName || 'Admin',
                        activeRoom.vehicle?.title
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <PhoneCall className="h-4 w-4 mr-1.5" strokeWidth={1.75} />
                      <span>WhatsApp</span>
                      <ExternalLink className="h-3.5 w-3.5 ml-1 opacity-70" strokeWidth={1.75} />
                    </a>
                  </Button>

                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="outline" size="sm">
                        <span>Aksi &amp; Penjualan</span>
                        <ChevronDown className="h-4 w-4 ml-1.5 text-muted-foreground" strokeWidth={1.75} />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-56">
                      <DropdownMenuLabel>Tindakan Percakapan</DropdownMenuLabel>
                      {activeRoom.status !== 'CONVERTED_LEAD' && activeRoom.status !== 'CLOSED' && (
                        <DropdownMenuItem
                          className="flex items-center justify-between gap-4"
                          onClick={() => setConvertLeadOpen(true)}
                        >
                          <span>Konversi ke Lead</span>
                          <UserPlus className="h-4 w-4 text-flush-orange-600" strokeWidth={1.75} />
                        </DropdownMenuItem>
                      )}

                      <DropdownMenuSeparator />
                      <DropdownMenuLabel>Jembatan Modul Showroom</DropdownMenuLabel>
                      <DropdownMenuItem
                        className="flex items-center justify-between gap-4"
                        onClick={() => navigate('/dashboard/sales/quotations')}
                      >
                        <span>Lihat Penawaran Harga</span>
                        <FileText className="h-4 w-4 text-muted-foreground" strokeWidth={1.75} />
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        className="flex items-center justify-between gap-4"
                        onClick={() => setBookingModalOpen(true)}
                      >
                        <span>Kunci Booking Unit</span>
                        <Lock className="h-4 w-4 text-muted-foreground" strokeWidth={1.75} />
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        className="flex items-center justify-between gap-4"
                        onClick={() => navigate('/dashboard/sales/orders')}
                      >
                        <span>Lihat Surat Pesanan (SPK)</span>
                        <Receipt className="h-4 w-4 text-muted-foreground" strokeWidth={1.75} />
                      </DropdownMenuItem>

                      {activeRoom.status !== 'CLOSED' && (
                        <>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            onClick={() => setCloseConfirmOpen(true)}
                            className="flex items-center justify-between gap-4 text-destructive focus:text-destructive"
                          >
                            <span>Selesaikan Percakapan</span>
                            <CheckCircle className="h-4 w-4" strokeWidth={1.75} />
                          </DropdownMenuItem>
                        </>
                      )}
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </div>

              {/* Vehicle Context Bar */}
              {activeRoom.vehicle && (
                <div className="p-2.5 px-4 bg-stone-50 border-b border-border flex items-center justify-between text-xs">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="text-muted-foreground shrink-0">Unit Terkait:</span>
                    <a
                      href={`/showroom/${activeRoom.vehicle.id}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-medium text-foreground hover:underline inline-flex items-center gap-1 truncate"
                      title="Buka rincian unit di portal katalog showroom"
                    >
                      <span className="truncate">{activeRoom.vehicle.title}</span>
                      <ExternalLink className="h-3.5 w-3.5 shrink-0 opacity-70" strokeWidth={1.75} />
                    </a>
                    {activeRoom.vehicle.status === 'SOLD' && (
                      <Badge variant="destructive" className="ml-2 shrink-0">
                        Terjual
                      </Badge>
                    )}
                  </div>
                  {activeRoom.vehicle.price && (
                    <span className="font-semibold tabular-nums text-foreground shrink-0 ml-2">
                      Rp {new Intl.NumberFormat('id-ID').format(activeRoom.vehicle.price)}
                    </span>
                  )}
                </div>
              )}

              {/* Chat Messages Scrollable Area */}
              <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-stone-50/30">
                {isMessagesLoading ? (
                  <div className="p-4 space-y-3">
                    <div className="flex items-center justify-center gap-2 py-2 text-xs text-muted-foreground">
                      <Loader2 className="h-4 w-4 animate-spin text-flush-orange-600" strokeWidth={1.75} />
                      <span>Memuat riwayat percakapan...</span>
                    </div>
                    <div className="h-10 w-2/3 rounded-lg bg-stone-100 animate-pulse" />
                    <div className="h-10 w-1/2 ml-auto rounded-lg bg-stone-100 animate-pulse" />
                    <div className="h-10 w-3/4 rounded-lg bg-stone-100 animate-pulse" />
                  </div>
                ) : isMessagesError ? (
                  <div className="py-12 text-center space-y-3">
                    <AlertTriangle className="h-6 w-6 text-rose-600 mx-auto" strokeWidth={1.75} />
                    <p className="text-xs text-rose-600">Gagal memuat riwayat percakapan.</p>
                    <Button variant="outline" size="sm" onClick={() => refetchMessages()}>
                      Coba Lagi
                    </Button>
                  </div>
                ) : messages.length === 0 ? (
                  <div className="py-12 text-center text-muted-foreground text-xs">
                    <p>Belum ada pesan yang terekam di ruang obrolan ini.</p>
                  </div>
                ) : (
                  messages.map((m) => {
                    const isAdmin = m.senderType === 'ADMIN';
                    const isSystem = m.senderType === 'SYSTEM';

                    if (isSystem) {
                      return (
                        <div key={m.id} className="text-center my-3">
                          <Badge variant="secondary">{m.message}</Badge>
                        </div>
                      );
                    }

                    return (
                      <div
                        key={m.id}
                        className={`flex flex-col ${isAdmin ? 'items-end' : 'items-start'} max-w-[80%] ${
                          isAdmin ? 'ml-auto' : 'mr-auto'
                        }`}
                      >
                        <div className="text-xs text-muted-foreground px-1 mb-0.5">
                          {isAdmin ? m.senderName || 'Admin' : activeRoom.guestName}
                        </div>
                        <div
                          className={`p-3 rounded-lg text-xs break-words whitespace-pre-wrap ${
                            isAdmin
                              ? 'bg-stone-900 text-white'
                              : 'bg-stone-100 text-foreground border border-stone-200'
                          }`}
                        >
                          {m.message}
                        </div>
                        <div className="text-xs text-muted-foreground tabular-nums mt-0.5 px-1">
                          {m.createdAt ? format(new Date(m.createdAt), 'HH:mm') : ''}
                        </div>
                      </div>
                    );
                  })
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Chat Input Footer */}
              <div className="p-3 border-t border-border bg-card">
                {activeRoom.status === 'CLOSED' ? (
                  <div className="p-2.5 bg-stone-100 rounded-lg text-muted-foreground text-xs text-center flex items-center justify-center gap-1.5 font-medium">
                    <CheckCircle className="h-4 w-4" strokeWidth={1.75} />
                    <span>Sesi percakapan ini telah ditutup oleh admin (Hanya Baca).</span>
                  </div>
                ) : (
                  <form onSubmit={handleSendReply} className="flex gap-2 items-end">
                    <Textarea
                      placeholder="Ketik balasan untuk calon pembeli... (Tekan Enter untuk kirim)"
                      value={replyMessage}
                      onChange={(e) => setReplyMessage(e.target.value)}
                      onKeyDown={handleKeyDownTextarea}
                      rows={2}
                      maxLength={1000}
                      disabled={sendReplyMutation.isPending}
                      className="flex-1"
                    />
                    <Button
                      type="submit"
                      disabled={!replyMessage.trim() || sendReplyMutation.isPending}
                    >
                      {sendReplyMutation.isPending ? (
                        <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.75} />
                      ) : (
                        <>
                          <Send className="h-4 w-4 mr-1.5" strokeWidth={1.75} />
                          <span>Kirim</span>
                        </>
                      )}
                    </Button>
                  </form>
                )}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Modal: Konversi ke Lead CRM */}
      <Dialog open={convertLeadOpen} onOpenChange={setConvertLeadOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <UserPlus className="h-4 w-4 text-flush-orange-600" strokeWidth={1.75} />
              <span>Konversi ke Lead CRM Showroom</span>
            </DialogTitle>
            <DialogDescription>
              Buat data prospek CRM resmi dari sesi obrolan web ini. Unit mobil dan nomor telepon otomatis terikat.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2">
            <div className="p-3 bg-stone-50 rounded-lg text-xs space-y-1 border border-stone-200">
              <p>
                <strong className="font-medium text-foreground">Pelanggan:</strong>{' '}
                {activeRoom?.guestName} (<span className="font-mono tabular-nums">{activeRoom?.guestPhone}</span>)
              </p>
              {activeRoom?.vehicle && (
                <p>
                  <strong className="font-medium text-foreground">Unit:</strong> {activeRoom.vehicle.title}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="leadBudget">Estimasi Anggaran (Rp)</Label>
              <NumericInput
                id="leadBudget"
                placeholder="Contoh: 350000000"
                value={leadBudget}
                onValueChange={setLeadBudget}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="leadNotes">Catatan Pembicaraan</Label>
              <Textarea
                id="leadNotes"
                placeholder="Rincian kebutuhan pelanggan atau rencana skema pembayaran..."
                value={leadNotes}
                onChange={(e) => setLeadNotes(e.target.value)}
                rows={3}
              />
            </div>
          </div>

          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setConvertLeadOpen(false)}
            >
              Batal
            </Button>
            <Button
              type="button"
              onClick={() => convertLeadMutation.mutate()}
              disabled={convertLeadMutation.isPending}
            >
              {convertLeadMutation.isPending && (
                <Loader2 className="h-4 w-4 animate-spin mr-1.5" strokeWidth={1.75} />
              )}
              <span>Simpan Sebagai Lead</span>
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Modal: Konfirmasi Tutup Percakapan */}
      <Dialog open={closeConfirmOpen} onOpenChange={setCloseConfirmOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <CheckCircle className="h-4 w-4 text-flush-orange-600" strokeWidth={1.75} />
              <span>Selesaikan Percakapan?</span>
            </DialogTitle>
            <DialogDescription>
              Sesi percakapan akan ditutup. Riwayat pesan tetap tersimpan permanen untuk kebutuhan audit dan ekspor.
            </DialogDescription>
          </DialogHeader>

          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setCloseConfirmOpen(false)}
            >
              Batal
            </Button>
            <Button
              type="button"
              variant="default"
              onClick={() => closeRoomMutation.mutate()}
              disabled={closeRoomMutation.isPending}
            >
              {closeRoomMutation.isPending && (
                <Loader2 className="h-4 w-4 animate-spin mr-1.5" strokeWidth={1.75} />
              )}
              <span>Tutup Diskusi</span>
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Modal: Export CSV Filter Date Range */}
      <Dialog open={exportModalOpen} onOpenChange={setExportModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Download className="h-4 w-4 text-flush-orange-600" strokeWidth={1.75} />
              <span>Ekspor Laporan Pesan Masuk (CSV)</span>
            </DialogTitle>
            <DialogDescription>
              Unduh rekap seluruh pertanyaan web, status penanganan admin, dan atribusi konversi SPK.
            </DialogDescription>
          </DialogHeader>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 py-2">
            <div className="space-y-1.5">
              <Label>Dari Tanggal</Label>
              <DatePicker
                value={exportStartDate ? new Date(exportStartDate) : undefined}
                onChange={(date) => setExportStartDate(date ? format(date, 'yyyy-MM-dd') : '')}
                placeholder="Pilih tanggal mulai"
              />
            </div>
            <div className="space-y-1.5">
              <Label>Sampai Tanggal</Label>
              <DatePicker
                value={exportEndDate ? new Date(exportEndDate) : undefined}
                onChange={(date) => setExportEndDate(date ? format(date, 'yyyy-MM-dd') : '')}
                placeholder="Pilih tanggal akhir"
              />
            </div>
          </div>

          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setExportModalOpen(false)}
            >
              Batal
            </Button>
            <Button
              type="button"
              onClick={handleExportCsv}
              disabled={isExporting}
            >
              {isExporting && (
                <Loader2 className="h-4 w-4 animate-spin mr-1.5" strokeWidth={1.75} />
              )}
              <span>Unduh File CSV</span>
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Modal Bridge: Create Booking Modal */}
      <CreateBookingModal
        open={bookingModalOpen}
        onOpenChange={setBookingModalOpen}
        preselectedQuotation={null}
      />
    </div>
  );
};
