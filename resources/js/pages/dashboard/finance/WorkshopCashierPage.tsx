import React, { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { paymentsApi } from '../../../services/api';
import { useAuth } from '../../../context/AuthContext';
import { Card, CardContent } from '../../../components/ui/card';
import { Button } from '../../../components/ui/button';
import { Input } from '../../../components/ui/input';
import { Badge } from '../../../components/ui/badge';
import {
  Table,
  TableHeader,
  TableRow,
  TableHead,
  TableBody,
  TableCell,
} from '../../../components/ui/table';
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from '../../../components/ui/dropdown-menu';
import {
  Wrench,
  Search,
  CheckCircle2,
  Clock,
  ShieldCheck,
  Printer,
  FileText,
  Landmark,
  MoreHorizontal,
} from 'lucide-react';
import { VerifyPaymentModal } from '../../../components/finance/VerifyPaymentModal';

export const WorkshopCashierPage: React.FC = () => {
  const { user } = useAuth();
  const [search, setSearch] = useState('');
  const [selectedVerifyPayment, setSelectedVerifyPayment] = useState<any>(null);

  const { data: summaryRes } = useQuery({
    queryKey: ['financial-summary'],
    queryFn: () => paymentsApi.getFinancialSummary(),
  });

  const {
    data: paymentsRes,
    isLoading,
  } = useQuery({
    queryKey: ['workshop-payments-list'],
    queryFn: () =>
      paymentsApi.getPayments({
        category: 'WORKSHOP',
        status: 'PENDING_VERIFICATION',
      }),
  });

  const items: any[] = paymentsRes?.data?.items || [];
  const workshopSummary = summaryRes?.data?.byCategory?.WORKSHOP || {
    totalReceived: 0,
    pendingCount: 0,
    outstanding: 0,
  };

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    if (!q) return items;
    return items.filter((p) => {
      const wo = p.work_order || p.workOrder;
      return (
        (p.payment_number || p.paymentNumber || '').toLowerCase().includes(q) ||
        (wo?.order_number || wo?.orderNumber || '').toLowerCase().includes(q) ||
        (wo?.invoice_number || '').toLowerCase().includes(q) ||
        (wo?.display_license_plate || '').toLowerCase().includes(q) ||
        (wo?.customer?.fullName || wo?.customer?.full_name || '').toLowerCase().includes(q)
      );
    });
  }, [items, search]);

  const isFinanceOrAdmin =
    user?.role === 'FINANCE_STAFF' ||
    user?.role === 'ADMIN' ||
    user?.role === 'MANAGEMENT';

  const formatRupiah = (val?: number | string | null) =>
    `Rp ${(Number(val) || 0).toLocaleString('id-ID')}`;

  return (
    <div className="space-y-5 font-sans">
      <div>
        <h1 className="text-xl md:text-2xl font-heading font-bold tracking-tight text-zinc-900">
          Kasir Bengkel
        </h1>
        <p className="text-xs text-zinc-500 mt-0.5 max-w-2xl leading-relaxed">
          Loket kasir servis bengkel terpusat. Cocokkan kertas fisik estimasi/invoice yang dibawa pelanggan dengan data sistem, terima pembayaran, lalu verifikasi lunas & terbitkan kuitansi resmi.
        </p>
      </div>

      {/* Banner Rekening Resmi Showroom */}
      <Card className="rounded-[12px] bg-emerald-50/50 border border-emerald-200/80 shadow-xs">
        <CardContent className="p-3.5 flex items-center gap-3 text-xs">
          <div className="h-9 w-9 rounded-lg bg-emerald-100 flex items-center justify-center text-emerald-700 shrink-0">
            <Landmark className="h-4 w-4" />
          </div>
          <div>
            <span className="text-[10px] font-mono font-bold text-emerald-700 uppercase block select-text">
              Rekening Giro Resmi Showroom (Terpusat)
            </span>
            <span className="font-mono font-bold text-zinc-900 select-text">
              BANK BCA 888-091-2345 a/n PT AutoMobil
            </span>
          </div>
        </CardContent>
      </Card>

      {/* Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <Card className="rounded-[14px] bg-white border border-zinc-200/80 shadow-xs">
          <CardContent className="p-4">
            <div className="flex items-center justify-between text-zinc-500">
              <span className="text-[11px] font-medium uppercase">Pemasukan Bengkel Lunas</span>
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            </div>
            <div className="text-2xl font-bold font-mono text-emerald-700 mt-1.5 select-text">
              {formatRupiah(workshopSummary.totalReceived)}
            </div>
            <p className="text-[11px] text-zinc-500 mt-0.5">Pembukuan khusus jasa teknisi & suku cadang</p>
          </CardContent>
        </Card>

        <Card className="rounded-[14px] bg-white border border-zinc-200/80 shadow-xs">
          <CardContent className="p-4">
            <div className="flex items-center justify-between text-zinc-500">
              <span className="text-[11px] font-medium uppercase">Tagihan Menunggu Bayar</span>
              <Clock className="h-4 w-4 text-amber-600" />
            </div>
            <div className="text-2xl font-bold font-mono text-amber-700 mt-1.5 select-text">
              {workshopSummary.pendingCount} SPK
            </div>
            <p className="text-[11px] text-zinc-500 mt-0.5">
              Nilai tertunda: <span className="font-mono font-semibold select-text">{formatRupiah(workshopSummary.outstanding)}</span>
            </p>
          </CardContent>
        </Card>

        <Card className="rounded-[14px] bg-white border border-zinc-200/80 shadow-xs">
          <CardContent className="p-4">
            <div className="flex items-center justify-between text-zinc-500">
              <span className="text-[11px] font-medium uppercase">Antrean Loket Kasir</span>
              <Wrench className="h-4 w-4 text-primary" />
            </div>
            <div className="text-2xl font-bold font-mono text-zinc-900 mt-1.5 select-text">
              {items.length} Tagihan
            </div>
            <p className="text-[11px] text-zinc-500 mt-0.5">Pos terpisah dari Kasir Showroom & OTC</p>
          </CardContent>
        </Card>
      </div>

      {/* Filter */}
      <Card className="rounded-[14px] bg-white border border-zinc-200/80 shadow-xs">
        <CardContent className="p-3">
          <div className="relative w-full">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-zinc-400" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari No. Pembayaran, No. SPK, No. Faktur, Plat Nomor, atau Nama Pelanggan..."
              className="pl-9 h-9 text-xs rounded-lg border-zinc-200/80"
            />
          </div>
        </CardContent>
      </Card>

      {/* Table */}
      <Card className="rounded-[14px] bg-white border border-zinc-200/80 shadow-xs overflow-hidden">
        <Table>
          <TableHeader className="bg-zinc-50/75">
            <TableRow>
              <TableHead className="text-xs font-semibold text-zinc-600">No. Pembayaran / Faktur</TableHead>
              <TableHead className="text-xs font-semibold text-zinc-600">SPK & Kendaraan</TableHead>
              <TableHead className="text-xs font-semibold text-zinc-600">Rincian Biaya</TableHead>
              <TableHead className="text-xs font-semibold text-zinc-600">Nominal</TableHead>
              <TableHead className="text-xs font-semibold text-zinc-600">Status</TableHead>
              <TableHead className="text-xs font-semibold text-zinc-600 text-right">Aksi Kasir</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={6} className="p-8 text-center text-xs text-zinc-500">
                  Memuat antrean tagihan servis bengkel...
                </TableCell>
              </TableRow>
            ) : filtered.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="p-8 text-center text-xs text-zinc-500">
                  Tidak ada antrean tagihan servis bengkel yang menunggu pembayaran.
                </TableCell>
              </TableRow>
            ) : (
              filtered.map((p: any) => {
                const wo = p.work_order || p.workOrder;
                const payNum = p.payment_number || p.paymentNumber;
                const payMethod = p.payment_method || p.paymentMethod;
                const partsCount = (wo?.parts_used || wo?.partsUsed || []).length;
                return (
                  <TableRow key={p.id} className="hover:bg-zinc-50/70 transition-colors">
                    <TableCell className="text-xs align-top">
                      <div className="font-mono font-bold text-zinc-900 select-text">{payNum}</div>
                      <div className="text-[11px] font-mono text-zinc-500 select-text">{wo?.invoice_number || '-'}</div>
                    </TableCell>
                    <TableCell className="text-xs align-top">
                      <div className="font-bold text-zinc-900 select-text">
                        {wo?.order_number || '-'} &bull; <span className="font-mono">{wo?.display_license_plate || '-'}</span>
                      </div>
                      <div className="text-[11px] text-zinc-500 select-text">
                        {wo?.customer?.fullName || wo?.customer?.full_name || 'Pelanggan Umum'}
                      </div>
                    </TableCell>
                    <TableCell className="text-xs align-top text-zinc-600">
                      <div>Jasa: <span className="font-mono select-text">{formatRupiah(wo?.labor_cost)}</span></div>
                      <div className="text-[11px]">
                        Sparepart ({partsCount} item): <span className="font-mono select-text">{formatRupiah(wo?.parts_cost)}</span>
                      </div>
                      {Number(wo?.warranty_discount_amount) > 0 && (
                        <div className="text-[10px] text-emerald-600 font-medium">
                          Garansi: -{formatRupiah(wo?.warranty_discount_amount)}
                        </div>
                      )}
                    </TableCell>
                    <TableCell className="text-xs align-top font-mono font-bold text-zinc-900">
                      <div className="select-text">{formatRupiah(p.amount)}</div>
                      {payMethod && payMethod !== 'PENDING' && (
                        <div className="text-[10px] font-normal text-zinc-500 select-text">{payMethod}</div>
                      )}
                    </TableCell>
                    <TableCell className="text-xs align-top">
                      {p.status === 'VERIFIED' ? (
                        <Badge variant="outline" className="bg-emerald-50 text-emerald-700 border-emerald-200 text-[10px] font-semibold select-text">
                          Lunas
                        </Badge>
                      ) : p.status === 'REJECTED' ? (
                        <Badge variant="outline" className="bg-rose-50 text-rose-700 border-rose-200 text-[10px] font-semibold select-text">
                          Ditolak
                        </Badge>
                      ) : (
                        <Badge variant="outline" className="bg-amber-50 text-amber-700 border-amber-200 text-[10px] font-semibold select-text">
                          <Clock className="h-3 w-3 mr-1" />
                          Perlu Verifikasi
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-xs align-top text-right">
                      <div className="flex justify-end">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-8 w-8 p-0 rounded-lg hover:bg-zinc-100 text-zinc-600 data-[state=open]:bg-zinc-100"
                            >
                              <span className="sr-only">Buka menu aksi kasir</span>
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-48 rounded-[10px] p-1 shadow-md border-zinc-200/80 bg-white">
                            {p.status === 'PENDING_VERIFICATION' && isFinanceOrAdmin && (
                              <DropdownMenuItem
                                onClick={() => setSelectedVerifyPayment(p)}
                                className="cursor-pointer text-xs font-semibold text-emerald-700 focus:text-emerald-800 focus:bg-emerald-50 rounded-md py-1.5"
                              >
                                <ShieldCheck className="w-3.5 h-3.5 mr-2 text-emerald-600" />
                                Terima & Verifikasi
                              </DropdownMenuItem>
                            )}

                            {wo?.id && (
                              <DropdownMenuItem asChild className="cursor-pointer text-xs rounded-md py-1.5">
                                <Link to={`/dashboard/workshop/invoices/${wo.id}`} target="_blank">
                                  <FileText className="w-3.5 h-3.5 mr-2 text-zinc-600" />
                                  Buka Faktur Invoice
                                </Link>
                              </DropdownMenuItem>
                            )}

                            {p.status === 'VERIFIED' && (
                              <DropdownMenuItem asChild className="cursor-pointer text-xs rounded-md py-1.5">
                                <Link to={`/dashboard/finance/payments/${p.id}/receipt`} target="_blank">
                                  <Printer className="w-3.5 h-3.5 mr-2 text-primary" />
                                  Cetak Kwitansi Sah
                                </Link>
                              </DropdownMenuItem>
                            )}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </Card>

      <VerifyPaymentModal
        isOpen={!!selectedVerifyPayment}
        onClose={() => setSelectedVerifyPayment(null)}
        payment={selectedVerifyPayment}
        onSuccess={(verifiedPayment) => {
          if (verifiedPayment?.id) {
            window.open(`/dashboard/finance/payments/${verifiedPayment.id}/receipt`, '_blank');
          }
        }}
      />
    </div>
  );
};

export default WorkshopCashierPage;

