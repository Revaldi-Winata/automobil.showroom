import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useNotifications, DealershipNotification, NotificationCategory } from '../../context/NotificationContext';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Badge } from '../../components/ui/badge';
import { Tabs, TabsList, TabsTrigger } from '../../components/ui/tabs';
import {
  Inbox,
  CheckCheck,
  Search,
  Clock,
  Banknote,
  Calendar,
  Car,
  Wrench,
  TrendingUp,
  Bell,
  User,
  Layers,
  ArrowRight,
  ExternalLink,
} from 'lucide-react';

export const MessagesPage: React.FC = () => {
  const { user } = useAuth();
  const isCustomer = user?.role === 'CUSTOMER';
  const {
    notifications,
    unreadCount,
    markAsRead,
    markAllAsRead,
  } = useNotifications();
  const navigate = useNavigate();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');

  // Filter list pesan
  const filteredNotifications = useMemo(() => {
    return notifications.filter((item) => {
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.message.toLowerCase().includes(q) ||
        item.id.toLowerCase().includes(q) ||
        item.sourceModule.toLowerCase().includes(q) ||
        item.sender.accountName.toLowerCase().includes(q) ||
        (item.metadata?.customerName &&
          item.metadata.customerName.toLowerCase().includes(q)) ||
        (item.metadata?.referenceNo &&
          item.metadata.referenceNo.toLowerCase().includes(q)) ||
        (item.metadata?.vehicleName &&
          item.metadata.vehicleName.toLowerCase().includes(q));

      if (selectedCategory === 'ALL') return matchesSearch;
      if (selectedCategory === 'UNREAD') return matchesSearch && !item.read;
      return matchesSearch && item.category === selectedCategory;
    });
  }, [notifications, searchQuery, selectedCategory]);

  const handleOpenMessage = (item: DealershipNotification) => {
    if (!item.read) {
      markAsRead(item.id);
    }
    // Jika notifikasi memiliki aksi tautan langsung ke modul customer (cth: SPK, Servis, Test Drive, Chat)
    if (isCustomer && item.actionUrl) {
      navigate(item.actionUrl);
      return;
    }
    navigate(`/dashboard/messages/${item.id}`);
  };

  const getCategoryConfig = (category: NotificationCategory) => {
    switch (category) {
      case 'PAYMENT':
        return {
          icon: Banknote,
          label: isCustomer ? 'Pembayaran & Kwitansi' : 'Kasir & Keuangan',
          badgeVariant: 'outline' as const,
          badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
        };
      case 'TEST_DRIVE':
        return {
          icon: Calendar,
          label: 'Jadwal Test Drive',
          badgeVariant: 'outline' as const,
          badgeClass: 'bg-blue-50 text-blue-800 border-blue-200',
        };
      case 'BOOKING':
        return {
          icon: Car,
          label: isCustomer ? 'Pesanan & SPK Mobil' : 'Pemesanan Unit / SPK',
          badgeVariant: 'outline' as const,
          badgeClass: 'bg-purple-50 text-purple-800 border-purple-200',
        };
      case 'WORKSHOP':
        return {
          icon: Wrench,
          label: isCustomer ? 'Servis Bengkel Resmi' : 'Bengkel & Parts',
          badgeVariant: 'outline' as const,
          badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
        };
      case 'CRM':
        return {
          icon: TrendingUp,
          label: isCustomer ? 'Chat & Konsultasi' : 'CRM Leads',
          badgeVariant: 'outline' as const,
          badgeClass: 'bg-indigo-50 text-indigo-800 border-indigo-200',
        };
      default:
        return {
          icon: Bell,
          label: 'Sistem Dealer',
          badgeVariant: 'outline' as const,
          badgeClass: 'bg-zinc-100 text-zinc-800 border-zinc-200',
        };
    }
  };

  return (
    <div className="space-y-4">
      {/* 1. Header Pusat Pesan Menggunakan Reusable Card */}
      <Card className="rounded-[14px] border border-border/80 bg-card shadow-xs">
        <CardHeader className="p-5 sm:p-6 pb-4 sm:pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2.5">
              <CardTitle className="text-xl sm:text-2xl font-bold tracking-tight text-foreground font-heading">
                {isCustomer ? 'Pusat Pesan & Notifikasi Akun' : 'Pusat Pesan & Notifikasi Dealer'}
              </CardTitle>
              <Badge variant="outline" className="text-xs font-medium">
                {notifications.length} Pesan
              </Badge>
              {unreadCount > 0 && (
                <Badge variant="destructive" className="text-xs font-semibold">
                  {unreadCount} Baru
                </Badge>
              )}
            </div>
            <CardDescription className="text-xs sm:text-sm text-muted-foreground">
              {isCustomer
                ? 'Pemberitahuan resmi kemajuan surat pesanan (SPK), verifikasi jadwal test drive, pengingat servis berkala, dan balasan chat sales advisor.'
                : 'Riwayat lengkap pemberitahuan transaksi kasir, booking armada, jadwal test drive, dan instruksi operasional showroom.'}
            </CardDescription>
          </div>

          {unreadCount > 0 && (
            <div className="shrink-0">
              <Button
                variant="outline"
                size="sm"
                onClick={markAllAsRead}
                className="h-9 px-3.5 rounded-lg text-xs font-semibold border-border gap-1.5 cursor-pointer"
              >
                <CheckCheck className="h-3.5 w-3.5 text-muted-foreground" />
                <span>Tandai Semua Dibaca</span>
              </Button>
            </div>
          )}
        </CardHeader>

        {/* 2. Filter Bar & Search Reusable */}
        <CardContent className="p-5 sm:p-6 pt-0 space-y-3">
          <div className="relative w-full">
            <Search className="h-3.5 w-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
            <Input
              type="text"
              placeholder={
                isCustomer
                  ? 'Cari notifikasi pesanan, nomor SPK, armada mobil, atau pesan...'
                  : 'Cari berdasarkan judul, nama akun/pelanggan, no. dokumen, atau ID pesan...'
              }
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 h-9 text-xs rounded-lg border-border bg-card w-full"
            />
          </div>

          {/* Filter Kategori Reusable Tabs */}
          <Tabs value={selectedCategory} onValueChange={setSelectedCategory} className="w-full">
            <TabsList className="h-9 bg-zinc-100 p-1 rounded-lg w-full justify-start overflow-x-auto">
              <TabsTrigger value="ALL" className="text-xs rounded-md px-3 py-1 font-medium cursor-pointer">
                Semua
              </TabsTrigger>
              <TabsTrigger value="UNREAD" className="text-xs rounded-md px-3 py-1 font-medium cursor-pointer">
                Belum Dibaca {unreadCount > 0 && `(${unreadCount})`}
              </TabsTrigger>
              <TabsTrigger value="BOOKING" className="text-xs rounded-md px-3 py-1 font-medium cursor-pointer">
                {isCustomer ? 'Pesanan & SPK' : 'Booking & SPK'}
              </TabsTrigger>
              <TabsTrigger value="TEST_DRIVE" className="text-xs rounded-md px-3 py-1 font-medium cursor-pointer">
                Test Drive
              </TabsTrigger>
              <TabsTrigger value="WORKSHOP" className="text-xs rounded-md px-3 py-1 font-medium cursor-pointer">
                Bengkel Servis
              </TabsTrigger>
              <TabsTrigger value="CRM" className="text-xs rounded-md px-3 py-1 font-medium cursor-pointer">
                {isCustomer ? 'Chat Advisor' : 'CRM Leads'}
              </TabsTrigger>
              {!isCustomer && (
                <TabsTrigger value="PAYMENT" className="text-xs rounded-md px-3 py-1 font-medium cursor-pointer">
                  Kasir & Keuangan
                </TabsTrigger>
              )}
            </TabsList>
          </Tabs>
        </CardContent>
      </Card>

      {/* 3. Daftar Pesan Menggunakan Reusable Card */}
      <Card className="rounded-[14px] border border-border/80 bg-card shadow-xs overflow-hidden divide-y divide-border/60">
        {filteredNotifications.length === 0 ? (
          <div className="p-12 text-center space-y-2">
            <Inbox className="h-10 w-10 text-muted-foreground mx-auto" />
            <p className="text-sm font-semibold text-foreground">Tidak Ada Pesan</p>
            <p className="text-xs text-muted-foreground max-w-sm mx-auto">
              Tidak ada notifikasi pesan yang sesuai dengan kriteria filter saat ini.
            </p>
          </div>
        ) : (
          filteredNotifications.map((item) => {
            const config = getCategoryConfig(item.category);
            const Icon = config.icon;

            return (
              <div
                key={item.id}
                onClick={() => handleOpenMessage(item)}
                className={`p-4 sm:p-5 transition-colors cursor-pointer flex flex-col md:flex-row md:items-center justify-between gap-4 group ${
                  !item.read
                    ? 'bg-sky-50/40 hover:bg-sky-50/70'
                    : 'hover:bg-slate-50/70'
                }`}
              >
                {/* Kolom Kiri: Status Dot, Icon, Title, Sender, Message Preview */}
                <div className="flex items-start gap-3.5 min-w-0 flex-1">
                  {/* Status Unread Dot */}
                  <div className="pt-1.5 shrink-0">
                    <span
                      className={`block h-2.5 w-2.5 rounded-full transition-all ${
                        !item.read
                          ? 'bg-blue-600 ring-4 ring-blue-100'
                          : 'bg-zinc-300'
                      }`}
                    />
                  </div>

                  {/* Icon Kategori */}
                  <div className="shrink-0 mt-0.5">
                    <span className={`inline-flex items-center justify-center h-8 w-8 rounded-lg border ${config.badgeClass}`}>
                      <Icon className="h-4 w-4" />
                    </span>
                  </div>

                  {/* Teks Pesan */}
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-[11px] font-semibold text-zinc-500 bg-zinc-100 px-1.5 py-0.5 rounded border border-zinc-200/60">
                        {item.id}
                      </span>
                      <span className={`px-2 py-0.5 rounded text-[10px] font-semibold border ${config.badgeClass}`}>
                        {config.label}
                      </span>
                      <span className="text-[11px] text-muted-foreground flex items-center gap-1">
                        <Layers className="h-3 w-3" />
                        <span>{item.sourceModule}</span>
                      </span>
                    </div>

                    <h2 className={`text-sm tracking-tight ${!item.read ? 'font-bold text-foreground' : 'font-semibold text-zinc-800'}`}>
                      {item.title}
                    </h2>

                    <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                      {item.message}
                    </p>

                    {/* Akun Pengirim / Pelanggan Info */}
                    <div className="pt-1 flex flex-wrap items-center gap-3 text-[11px] text-muted-foreground">
                      <span className="inline-flex items-center gap-1 font-medium text-foreground">
                        <User className="h-3 w-3 text-muted-foreground" />
                        <span>{item.sender.accountName}</span>
                        <span className="text-muted-foreground font-mono">({item.sender.accountId})</span>
                      </span>
                      {item.metadata?.vehicleName && (
                        <span className="inline-flex items-center gap-1 text-zinc-700">
                          <Car className="h-3 w-3 text-muted-foreground" />
                          <span className="truncate max-w-xs">{item.metadata.vehicleName}</span>
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Kolom Kanan: Waktu & Tombol Aksi Reusable Button */}
                <div className="flex md:flex-col items-center md:items-end justify-between md:justify-center gap-2 shrink-0 pt-2 md:pt-0 border-t md:border-t-0 border-border/40">
                  <div className="flex items-center gap-1 text-xs text-muted-foreground font-medium">
                    <Clock className="h-3.5 w-3.5 text-muted-foreground" />
                    <span>{item.timestamp}</span>
                  </div>

                  <Button
                    variant="outline"
                    size="sm"
                    className="h-8 px-3 rounded-lg text-xs font-semibold border-border group-hover:bg-zinc-900 group-hover:text-white group-hover:border-zinc-900 transition-colors shadow-2xs gap-1 cursor-pointer"
                  >
                    <span>{item.actionLabel || 'Buka Rincian'}</span>
                    <ArrowRight className="h-3 w-3" />
                  </Button>
                </div>
              </div>
            );
          })
        )}
      </Card>
    </div>
  );
};

export default MessagesPage;
