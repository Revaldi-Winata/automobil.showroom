import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { salesApi } from '../../../services/api';
import { Card, CardContent } from '../../../components/ui/card';
import { Button } from '../../../components/ui/button';
import { Badge } from '../../../components/ui/badge';
import {
  Receipt,
  Car,
  Clock,
  CheckCircle2,
  AlertCircle,
  FileText,
  Printer,
  ChevronDown,
  ChevronUp,
  CreditCard,
  Building2,
  Calendar,
  ExternalLink,
} from 'lucide-react';
import { Link } from 'react-router-dom';

// 5 Tahap Resmi Pembelian Unit Showroom (DESIGN.md / Public Order Stepper)
const ORDER_STEPS = [
  { step: 1, label: 'SPK Diterbitkan', desc: 'Berkas pesanan sah diterbitkan & uang tanda jadi tercatat di kasir.' },
  { step: 2, label: 'Verifikasi Pembayaran & Leasing', desc: 'Pemeriksaan PO leasing atau verifikasi pelunasan tunai.' },
  { step: 3, label: 'Alokasi Unit & PDI 160-Titik', desc: 'Pemeriksaan pra-pengiriman oleh tim mekanik bengkel.' },
  { step: 4, label: 'Pengurusan Berkas & STNK', desc: 'Penerbitan surat jalan sementara atau STNK resmi Samsat.' },
  { step: 5, label: 'Serah Terima Kunci (Handover)', desc: 'Penyerahan unit kendaraan fisik & buku garansi resmi.' },
];

export const CustomerOrdersPage: React.FC = () => {
  const [expandedOrderId, setExpandedOrderId] = useState<number | null>(null);

  const { data: ordersRes, isLoading } = useQuery({
    queryKey: ['customer-orders-list'],
    queryFn: () => salesApi.getSalesOrders(),
  });

  const orders = Array.isArray(ordersRes?.data) ? ordersRes.data : [];

  const formatRupiah = (val?: number | string | null) =>
    `Rp ${(Number(val) || 0).toLocaleString('id-ID')}`;

  const formatDate = (iso?: string | null) => {
    if (!iso) return '-';
    try {
      return new Date(iso).toLocaleDateString('id-ID', { dateStyle: 'medium' });
    } catch {
      return iso;
    }
  };

  const getStageStep = (status: string) => {
    switch (status) {
      case 'PENDING_PAYMENT':
        return 1;
      case 'PAYMENT_VERIFIED':
      case 'FINANCING_APPROVED':
        return 2;
      case 'VEHICLE_ALLOCATED':
      case 'INSPECTION_PENDING':
        return 3;
      case 'READY_FOR_DELIVERY':
        return 4;
      case 'DELIVERED':
        return 5;
      default:
        return 1;
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'DELIVERED':
        return (
          <Badge className="bg-emerald-50 text-emerald-800 border-emerald-200 text-xs">
            <CheckCircle2 className="h-3.5 w-3.5 mr-1" />
            Unit Telah Diterima (Delivered)
          </Badge>
        );
      case 'READY_FOR_DELIVERY':
        return (
          <Badge className="bg-blue-50 text-blue-800 border-blue-200 text-xs">
            <Clock className="h-3.5 w-3.5 mr-1" />
            Siap Serah Terima
          </Badge>
        );
      case 'CANCELLED':
        return (
          <Badge className="bg-rose-50 text-rose-800 border-rose-200 text-xs">
            Dibatalkan
          </Badge>
        );
      default:
        return (
          <Badge className="bg-amber-50 text-amber-800 border-amber-200 text-xs">
            <Clock className="h-3.5 w-3.5 mr-1" />
            Sedang Diproses ({status})
          </Badge>
        );
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground font-heading">
            Pesanan & Dokumen SPK Saya
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Lacak kemajuan penerbitan unit, status pembayaran, dan berkas Surat Pesanan Kendaraan resmi Anda.
          </p>
        </div>
      </div>

      {isLoading ? (
        <div className="p-12 text-center text-xs text-muted-foreground font-mono">
          Memuat data pesanan SPK Anda...
        </div>
      ) : orders.length === 0 ? (
        <div className="p-12 rounded-[14px] border border-dashed border-border bg-card text-center space-y-3">
          <div className="h-12 w-12 rounded-full bg-muted/60 text-muted-foreground flex items-center justify-center mx-auto">
            <Receipt className="h-6 w-6" />
          </div>
          <div className="max-w-md mx-auto">
            <p className="text-sm font-bold text-foreground">Belum Ada Pesanan SPK</p>
            <p className="text-xs text-muted-foreground mt-1">
              Anda belum memiliki Surat Pesanan Kendaraan resmi yang diterbitkan. Silakan jelajahi katalog showroom dan konsultasikan pemesanan unit impian Anda.
            </p>
          </div>
          <Link to="/dashboard/catalog">
            <Button size="sm" className="rounded-lg text-xs mt-2">
              Jelajahi Katalog Mobil
            </Button>
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order: any) => {
            const isExpanded = expandedOrderId === order.id;
            const currentStage = getStageStep(order.status);
            const payments = order.payments || [];

            return (
              <Card
                key={order.id}
                className="rounded-[14px] border border-border/80 bg-card shadow-xs overflow-hidden"
              >
                {/* Header Kartu Pesanan */}
                <div className="p-4 sm:p-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 bg-slate-50/40 border-b border-border/60">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-bold text-foreground font-mono">
                        No. SPK: #{order.order_number || order.orderNumber}
                      </span>
                      <span className="text-xs text-muted-foreground">•</span>
                      <span className="text-xs text-muted-foreground">
                        Tanggal: {formatDate(order.created_at || order.order_date)}
                      </span>
                      {getStatusBadge(order.status)}
                    </div>
                    <p className="text-base font-bold text-foreground">
                      {order.vehicle?.variant?.model?.brand?.name} {order.vehicle?.variant?.model?.name}{' '}
                      {order.vehicle?.variant?.name} ({order.vehicle?.year || order.vehicle?.manufacture_year})
                    </p>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="text-right">
                      <span className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider block">
                        Total Nilai Pesanan
                      </span>
                      <span className="text-base font-bold font-mono text-foreground">
                        {formatRupiah(order.total_order_price || order.totalPrice)}
                      </span>
                    </div>

                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setExpandedOrderId(isExpanded ? null : order.id)}
                      className="h-8 px-2.5 text-xs font-semibold rounded-lg border-border"
                    >
                      {isExpanded ? (
                        <>
                          <span>Tutup</span>
                          <ChevronUp className="h-3.5 w-3.5 ml-1" />
                        </>
                      ) : (
                        <>
                          <span>Detail & Pelacakan</span>
                          <ChevronDown className="h-3.5 w-3.5 ml-1" />
                        </>
                      )}
                    </Button>
                  </div>
                </div>

                {/* Konten Detail Jika Diperluas */}
                {isExpanded && (
                  <CardContent className="p-4 sm:p-6 space-y-6">
                    {/* 5-Stage Visual Stepper (DESIGN.md / Public Spec) */}
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-3">
                        Tahapan Kemajuan Pesanan (Progress Stepper)
                      </p>
                      <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
                        {ORDER_STEPS.map((s) => {
                          const isDone = s.step < currentStage || (s.step === 5 && currentStage === 5);
                          const isCurrent = s.step === currentStage && currentStage !== 5;

                          return (
                            <div
                              key={s.step}
                              className={`p-3 rounded-xl border transition-colors ${
                                isDone
                                  ? 'bg-emerald-50/50 border-emerald-200 text-emerald-950'
                                  : isCurrent
                                  ? 'bg-orange-50/60 border-orange-300 text-orange-950'
                                  : 'bg-muted/30 border-border/60 text-muted-foreground'
                              }`}
                            >
                              <div className="flex items-center gap-2 mb-1.5">
                                <div
                                  className={`h-6 w-6 rounded-full flex items-center justify-center text-xs font-bold font-mono ${
                                    isDone
                                      ? 'bg-emerald-600 text-white'
                                      : isCurrent
                                      ? 'bg-orange-600 text-white animate-pulse'
                                      : 'bg-zinc-200 text-zinc-600'
                                  }`}
                                >
                                  {isDone ? <CheckCircle2 className="h-3.5 w-3.5" /> : s.step}
                                </div>
                                <span className="text-xs font-bold leading-tight line-clamp-1">{s.label}</span>
                              </div>
                              <p className="text-[10px] leading-relaxed opacity-80">{s.desc}</p>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Ringkasan Finansial & Dokumen Pembayaran */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                      {/* Kartu Rincian Finansial */}
                      <div className="p-4 rounded-xl bg-slate-50 border border-border/80 space-y-2 text-xs">
                        <p className="font-bold text-foreground flex items-center gap-1.5">
                          <CreditCard className="h-4 w-4 text-orange-600" />
                          <span>Struktur Pembayaran</span>
                        </p>
                        <div className="space-y-1.5 font-mono pt-1">
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">Harga Unit (OTR):</span>
                            <span>{formatRupiah(order.total_order_price)}</span>
                          </div>
                          {order.trade_in_allowance > 0 && (
                            <div className="flex justify-between text-emerald-700">
                              <span>Potongan Tukar Tambah:</span>
                              <span>- {formatRupiah(order.trade_in_allowance)}</span>
                            </div>
                          )}
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">Uang Muka (DP) Terbayar:</span>
                            <span className="text-emerald-700 font-bold">{formatRupiah(order.down_payment_paid || 0)}</span>
                          </div>
                          <div className="flex justify-between border-t border-border pt-1 font-bold">
                            <span className="text-foreground">Sisa Pembayaran / Leasing:</span>
                            <span className="text-foreground">{formatRupiah(order.outstanding_balance)}</span>
                          </div>
                        </div>
                      </div>

                      {/* Kwitansi Pembayaran Kasir */}
                      <div className="p-4 rounded-xl bg-slate-50 border border-border/80 space-y-2 text-xs">
                        <p className="font-bold text-foreground flex items-center gap-1.5">
                          <FileText className="h-4 w-4 text-emerald-600" />
                          <span>Kwitansi Kasir Resmi</span>
                        </p>
                        {payments.length === 0 ? (
                          <p className="text-[11px] text-muted-foreground pt-1">
                            Belum ada bukti setoran kasir yang terverifikasi untuk SPK ini.
                          </p>
                        ) : (
                          <div className="space-y-2 pt-1">
                            {payments.map((p: any) => (
                              <div
                                key={p.id}
                                className="flex items-center justify-between p-2 rounded-lg bg-white border border-border/80 shadow-xs"
                              >
                                <div>
                                  <p className="font-mono font-bold text-foreground text-[11px]">
                                    {p.payment_number || `KW-${p.id}`}
                                  </p>
                                  <p className="text-[10px] text-muted-foreground">
                                    {p.payment_type} • {formatDate(p.payment_date || p.created_at)}
                                  </p>
                                </div>
                                <div className="flex items-center gap-2">
                                  <span className="font-mono font-bold text-xs text-foreground">
                                    {formatRupiah(p.amount)}
                                  </span>
                                  <Link
                                    to={`/dashboard/finance/payments/${p.id}/receipt`}
                                    target="_blank"
                                    className="p-1 rounded-md hover:bg-muted text-muted-foreground hover:text-foreground"
                                    title="Cetak Kwitansi Resmi"
                                  >
                                    <Printer className="h-3.5 w-3.5 text-zinc-700" />
                                  </Link>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </CardContent>
                )}
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default CustomerOrdersPage;
