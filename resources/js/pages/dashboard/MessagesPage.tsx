import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useNotifications, DealershipNotification, NotificationCategory } from '../../context/NotificationContext';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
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
} from 'lucide-react';

export const MessagesPage: React.FC = () => {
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
          item.metadata.referenceNo.toLowerCase().includes(q));

      if (selectedCategory === 'ALL') return matchesSearch;
      if (selectedCategory === 'UNREAD') return matchesSearch && !item.read;
      return matchesSearch && item.category === selectedCategory;
    });
  }, [notifications, searchQuery, selectedCategory]);

  const handleOpenMessage = (item: DealershipNotification) => {
    if (!item.read) {
      markAsRead(item.id);
    }
    navigate(`/dashboard/messages/${item.id}`);
  };

  const getCategoryConfig = (category: NotificationCategory) => {
    switch (category) {
      case 'PAYMENT':
        return {
          icon: Banknote,
          label: 'Kasir & Keuangan',
          badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
        };
      case 'TEST_DRIVE':
        return {
          icon: Calendar,
          label: 'Jadwal Test Drive',
          badgeClass: 'bg-blue-50 text-blue-800 border-blue-200',
        };
      case 'BOOKING':
        return {
          icon: Car,
          label: 'Pemesanan Unit / SPK',
          badgeClass: 'bg-purple-50 text-purple-800 border-purple-200',
        };
      case 'WORKSHOP':
        return {
          icon: Wrench,
          label: 'Bengkel & Parts',
          badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
        };
      case 'CRM':
        return {
          icon: TrendingUp,
          label: 'CRM Leads',
          badgeClass: 'bg-indigo-50 text-indigo-800 border-indigo-200',
        };
      default:
        return {
          icon: Bell,
          label: 'Sistem Dealer',
          badgeClass: 'bg-zinc-100 text-zinc-800 border-zinc-200',
        };
    }
  };

  return (
    <div className="space-y-4">
      {/* 1. Header Pusat Pesan */}
      <div className="bg-white border border-zinc-200/80 rounded-2xl p-5 sm:p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-zinc-900">
              Pusat Pesan & Notifikasi
            </h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-zinc-100 text-zinc-700 border border-zinc-200">
              {notifications.length} Pesan
            </span>
            {unreadCount > 0 && (
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200">
                {unreadCount} Belum Dibaca
              </span>
            )}
          </div>
          <p className="text-xs sm:text-sm text-zinc-500 mt-1">
            Riwayat lengkap pemberitahuan transaksi kasir, booking armada, jadwal test drive, dan instruksi operasional showroom.
          </p>
        </div>

        {unreadCount > 0 && (
          <div className="shrink-0">
            <Button
              variant="outline"
              size="sm"
              onClick={markAllAsRead}
              className="h-9 px-3.5 rounded-lg text-xs font-semibold bg-white hover:bg-zinc-50 border-zinc-200 text-zinc-700 flex items-center gap-1.5 shadow-none"
            >
              <CheckCheck className="h-3.5 w-3.5 text-zinc-500" />
              <span>Mark all as read</span>
            </Button>
          </div>
        )}
      </div>

      {/* 2. Filter Bar & Search (Full Width, Lega Tanpa Redundansi) */}
      <div className="bg-white border border-zinc-200/80 rounded-2xl p-4 shadow-xs space-y-3">
        <div className="relative w-full">
          <Search className="h-3.5 w-3.5 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <Input
            type="text"
            placeholder="Cari berdasarkan judul, nama akun/pelanggan, no. dokumen, atau ID pesan..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9 h-9 text-xs rounded-lg border-zinc-200 bg-zinc-50/70 focus:bg-white w-full"
          />
        </div>

        {/* Filter Pills Tanpa Penumpukan Angka */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs pt-1 border-t border-zinc-100">
          <button
            onClick={() => setSelectedCategory('ALL')}
            className={`px-3 py-1.5 rounded-lg transition-colors font-medium shrink-0 cursor-pointer ${
              selectedCategory === 'ALL'
                ? 'bg-zinc-900 text-white shadow-2xs font-semibold'
                : 'bg-zinc-100/80 text-zinc-600 hover:bg-zinc-200/70'
            }`}
          >
            Semua
          </button>
          <button
            onClick={() => setSelectedCategory('UNREAD')}
            className={`px-3 py-1.5 rounded-lg transition-colors font-medium shrink-0 cursor-pointer ${
              selectedCategory === 'UNREAD'
                ? 'bg-zinc-900 text-white shadow-2xs font-semibold'
                : 'bg-zinc-100/80 text-zinc-600 hover:bg-zinc-200/70'
            }`}
          >
            Belum Dibaca
          </button>
          <button
            onClick={() => setSelectedCategory('PAYMENT')}
            className={`px-3 py-1.5 rounded-lg transition-colors font-medium shrink-0 cursor-pointer ${
              selectedCategory === 'PAYMENT'
                ? 'bg-zinc-900 text-white shadow-2xs font-semibold'
                : 'bg-zinc-100/80 text-zinc-600 hover:bg-zinc-200/70'
            }`}
          >
            Kasir & Keuangan
          </button>
          <button
            onClick={() => setSelectedCategory('TEST_DRIVE')}
            className={`px-3 py-1.5 rounded-lg transition-colors font-medium shrink-0 cursor-pointer ${
              selectedCategory === 'TEST_DRIVE'
                ? 'bg-zinc-900 text-white shadow-2xs font-semibold'
                : 'bg-zinc-100/80 text-zinc-600 hover:bg-zinc-200/70'
            }`}
          >
            Test Drive
          </button>
          <button
            onClick={() => setSelectedCategory('BOOKING')}
            className={`px-3 py-1.5 rounded-lg transition-colors font-medium shrink-0 cursor-pointer ${
              selectedCategory === 'BOOKING'
                ? 'bg-zinc-900 text-white shadow-2xs font-semibold'
                : 'bg-zinc-100/80 text-zinc-600 hover:bg-zinc-200/70'
            }`}
          >
            Booking & SPK
          </button>
          <button
            onClick={() => setSelectedCategory('WORKSHOP')}
            className={`px-3 py-1.5 rounded-lg transition-colors font-medium shrink-0 cursor-pointer ${
              selectedCategory === 'WORKSHOP'
                ? 'bg-zinc-900 text-white shadow-2xs font-semibold'
                : 'bg-zinc-100/80 text-zinc-600 hover:bg-zinc-200/70'
            }`}
          >
            Bengkel Servis
          </button>
          <button
            onClick={() => setSelectedCategory('CRM')}
            className={`px-3 py-1.5 rounded-lg transition-colors font-medium shrink-0 cursor-pointer ${
              selectedCategory === 'CRM'
                ? 'bg-zinc-900 text-white shadow-2xs font-semibold'
                : 'bg-zinc-100/80 text-zinc-600 hover:bg-zinc-200/70'
            }`}
          >
            CRM Leads
          </button>
        </div>
      </div>

      {/* 3. Daftar Pesan Full-Width (Lega, Bersih, Tidak Berdesakan) */}
      <div className="bg-white border border-zinc-200/80 rounded-2xl shadow-xs overflow-hidden divide-y divide-zinc-100">
        {filteredNotifications.length === 0 ? (
          <div className="p-12 text-center space-y-2">
            <Inbox className="h-10 w-10 text-zinc-300 mx-auto" />
            <p className="text-sm font-semibold text-zinc-800">Tidak Ada Pesan</p>
            <p className="text-xs text-zinc-400 max-w-sm mx-auto">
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
                    ? 'bg-sky-50/35 hover:bg-sky-50/60'
                    : 'hover:bg-zinc-50/80'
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
                      <span className="text-[11px] text-zinc-400 flex items-center gap-1">
                        <Layers className="h-3 w-3 text-zinc-400" />
                        <span>{item.sourceModule}</span>
                      </span>
                    </div>

                    <h2 className={`text-sm tracking-tight ${!item.read ? 'font-bold text-zinc-900' : 'font-semibold text-zinc-800'}`}>
                      {item.title}
                    </h2>

                    <p className="text-xs text-zinc-500 line-clamp-2 leading-relaxed">
                      {item.message}
                    </p>

                    {/* Akun Pengirim / Pelanggan Info */}
                    <div className="pt-1 flex flex-wrap items-center gap-3 text-[11px] text-zinc-500">
                      <span className="inline-flex items-center gap-1 font-medium text-zinc-700">
                        <User className="h-3 w-3 text-zinc-400" />
                        <span>{item.sender.accountName}</span>
                        <span className="text-zinc-400 font-mono">({item.sender.accountId})</span>
                      </span>
                      {item.metadata?.vehicleName && (
                        <span className="inline-flex items-center gap-1 text-zinc-600">
                          <Car className="h-3 w-3 text-zinc-400" />
                          <span className="truncate max-w-xs">{item.metadata.vehicleName}</span>
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Kolom Kanan: Waktu & Tombol Navigasi Buka Pesan */}
                <div className="flex md:flex-col items-center md:items-end justify-between md:justify-center gap-2 shrink-0 pt-2 md:pt-0 border-t md:border-t-0 border-zinc-100">
                  <div className="flex items-center gap-1 text-xs text-zinc-400 font-medium">
                    <Clock className="h-3.5 w-3.5 text-zinc-400" />
                    <span>{item.timestamp}</span>
                  </div>

                  <Button
                    variant="outline"
                    size="sm"
                    className="h-9 px-3.5 rounded-lg text-xs font-semibold bg-white border-zinc-200 text-zinc-700 group-hover:bg-zinc-900 group-hover:text-white group-hover:border-zinc-900 transition-colors shadow-none"
                  >
                    Buka Pesan
                  </Button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

export default MessagesPage;
