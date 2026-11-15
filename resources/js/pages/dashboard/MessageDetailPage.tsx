import React, { useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useNotifications, NotificationCategory } from '../../context/NotificationContext';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Badge } from '../../components/ui/badge';
import { Separator } from '../../components/ui/separator';
import {
  ArrowLeft,
  Clock,
  Banknote,
  Calendar,
  Car,
  Wrench,
  TrendingUp,
  Bell,
  ArrowUpRight,
  ShieldCheck,
  CheckCircle2,
  User,
  Layers,
} from 'lucide-react';

export const MessageDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { getNotificationById, markAsRead } = useNotifications();

  const message = id ? getNotificationById(id) : undefined;

  // Otomatis tandai dibaca saat halaman dibuka
  useEffect(() => {
    if (message && !message.read) {
      markAsRead(message.id);
    }
  }, [message, markAsRead]);

  if (!message) {
    return (
      <Card className="rounded-[14px] border border-border bg-card p-12 text-center space-y-4 shadow-xs">
        <Bell className="h-10 w-10 text-muted-foreground mx-auto" />
        <div className="space-y-1">
          <h2 className="text-base font-bold text-foreground">Pesan Tidak Ditemukan</h2>
          <p className="text-xs text-muted-foreground">
            Pesan dengan ID &ldquo;{id}&rdquo; tidak terdaftar dalam log sistem akun Anda.
          </p>
        </div>
        <div>
          <Button
            onClick={() => navigate('/dashboard/messages')}
            className="h-9 px-4 rounded-lg text-xs font-semibold bg-zinc-900 text-white hover:bg-zinc-800"
          >
            <ArrowLeft className="h-3.5 w-3.5 mr-1.5" />
            <span>Kembali ke Pusat Pesan</span>
          </Button>
        </div>
      </Card>
    );
  }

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
          label: 'Bengkel & Suku Cadang',
          badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
        };
      case 'CRM':
        return {
          icon: TrendingUp,
          label: 'Chat & Konsultasi Showroom',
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

  const config = getCategoryConfig(message.category);
  const IconComponent = config.icon;

  const formatRupiah = (val?: number) => {
    if (!val) return null;
    return `Rp ${val.toLocaleString('id-ID')}`;
  };

  return (
    <div className="space-y-4 max-w-4xl mx-auto">
      {/* 1. Bar Navigasi Kembali */}
      <div className="flex items-center justify-between">
        <Button
          variant="outline"
          size="sm"
          onClick={() => navigate('/dashboard/messages')}
          className="h-9 px-3.5 rounded-lg text-xs font-medium border-border gap-1.5"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Kembali ke Daftar Pesan</span>
        </Button>

        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <span>Status:</span>
          <Badge variant="outline" className="bg-emerald-50 text-emerald-700 border-emerald-200 gap-1 text-[11px]">
            <CheckCircle2 className="h-3 w-3" />
            <span>Sudah Dibaca</span>
          </Badge>
        </div>
      </div>

      {/* 2. Kartu Utama Detail Pesan Menggunakan Reusable Card */}
      <Card className="rounded-[14px] border border-border/80 bg-card shadow-xs overflow-hidden">
        {/* Header Pesan */}
        <CardHeader className="p-6 border-b border-border/60 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold border ${config.badgeClass}`}>
                <IconComponent className="h-3.5 w-3.5" />
                <span>{config.label}</span>
              </span>
              <Badge variant="outline" className="font-mono text-xs">
                {message.id}
              </Badge>
            </div>

            <div className="flex items-center gap-1.5 text-xs text-muted-foreground font-mono">
              <Clock className="h-3.5 w-3.5 text-muted-foreground" />
              <span>{message.timestamp}</span>
              <span>•</span>
              <span>{new Date(message.createdAt).toLocaleString('id-ID')}</span>
            </div>
          </div>

          <CardTitle className="text-xl sm:text-2xl font-bold tracking-tight text-foreground font-heading">
            {message.title}
          </CardTitle>

          {/* Asal Modul Transaksi */}
          <div className="flex items-center gap-2 text-xs text-muted-foreground bg-zinc-50 p-2.5 px-3 rounded-xl border border-border/70">
            <Layers className="h-4 w-4 text-muted-foreground shrink-0" />
            <span>Sumber / Modul Layanan:</span>
            <strong className="text-foreground font-medium">{message.sourceModule}</strong>
          </div>
        </CardHeader>

        {/* User Account / Pengirim Info */}
        <div className="p-6 border-b border-border/60 bg-zinc-50/40">
          <span className="text-[10px] font-bold tracking-wider uppercase text-muted-foreground block mb-3">
            Identitas Akun / Staf Terkait
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <div className="flex items-start gap-3">
              <div className="h-9 w-9 rounded-xl bg-white border border-border flex items-center justify-center text-foreground shrink-0 shadow-2xs">
                <User className="h-4 w-4 text-muted-foreground" />
              </div>
              <div className="min-w-0">
                <span className="text-[11px] text-muted-foreground block">Nama:</span>
                <p className="font-semibold text-foreground truncate">
                  {message.sender.accountName}
                </p>
                {message.sender.email && (
                  <p className="text-[11px] text-muted-foreground truncate">{message.sender.email}</p>
                )}
              </div>
            </div>

            <div>
              <span className="text-[11px] text-muted-foreground block">ID Pengenal / ID Staf:</span>
              <p className="font-mono font-semibold text-foreground mt-1">
                {message.sender.accountId}
              </p>
            </div>

            <div>
              <span className="text-[11px] text-muted-foreground block">Tipe / Peran Akun:</span>
              <p className="font-medium text-foreground mt-1">
                {message.sender.accountRole}
              </p>
            </div>
          </div>
        </div>

        {/* Isi Pesan Lengkap */}
        <CardContent className="p-6 space-y-4">
          <span className="text-[10px] font-bold tracking-wider uppercase text-muted-foreground block">
            Isi Pemberitahuan
          </span>
          <div className="p-4 rounded-xl bg-zinc-50 border border-border/80 text-xs sm:text-sm text-foreground leading-relaxed">
            {message.message}
          </div>

          {/* Rincian Transaksi Terkait (Jika Ada) */}
          {message.metadata && (
            <div className="mt-4 p-4 rounded-xl border border-border/80 bg-card space-y-3">
              <span className="text-[11px] font-bold tracking-wider uppercase text-muted-foreground block">
                Rincian Informasi Transaksi
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs pt-1 border-t border-border/60">
                {message.metadata.referenceNo && (
                  <div>
                    <span className="text-muted-foreground text-[11px] block">Nomor Referensi / SPK / Dokumen:</span>
                    <span className="font-mono font-bold text-foreground text-sm">
                      {message.metadata.referenceNo}
                    </span>
                  </div>
                )}
                {message.metadata.amount && (
                  <div>
                    <span className="text-muted-foreground text-[11px] block">Nominal Pembayaran:</span>
                    <span className="font-mono font-bold text-emerald-700 text-base">
                      {formatRupiah(message.metadata.amount)}
                    </span>
                  </div>
                )}
                {message.metadata.vehicleName && (
                  <div className="sm:col-span-2">
                    <span className="text-muted-foreground text-[11px] block">Unit Armada Terkait:</span>
                    <span className="font-semibold text-foreground text-sm">
                      {message.metadata.vehicleName}
                    </span>
                  </div>
                )}
                {message.metadata.notes && (
                  <div className="sm:col-span-2">
                    <span className="text-muted-foreground text-[11px] block">Catatan Sistem:</span>
                    <span className="text-muted-foreground">{message.metadata.notes}</span>
                  </div>
                )}
              </div>
            </div>
          )}
        </CardContent>

        {/* Footer Tombol Tindakan Operasional */}
        <div className="p-5 px-6 border-t border-border/60 bg-zinc-50/50 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs text-muted-foreground flex items-center gap-1.5">
            <ShieldCheck className="h-4 w-4 text-emerald-600" />
            <span>Pesan resmi tersimpan dalam sistem informasi AutoMobil IMS.</span>
          </div>

          <div className="flex items-center gap-2.5">
            {message.actionUrl && (
              <Button
                onClick={() => navigate(message.actionUrl!)}
                className="h-9 px-4 rounded-lg text-xs font-semibold bg-zinc-900 text-white hover:bg-zinc-800 shadow-xs"
              >
                <span>{message.actionLabel || 'Buka Rincian Transaksi'}</span>
                <ArrowUpRight className="h-3.5 w-3.5 ml-1.5" />
              </Button>
            )}
          </div>
        </div>
      </Card>
    </div>
  );
};

export default MessageDetailPage;
