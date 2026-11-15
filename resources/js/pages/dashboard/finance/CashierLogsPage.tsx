import React, { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { format, startOfDay, endOfDay, subDays, startOfMonth } from 'date-fns';
import { paymentsApi } from '../../../services/api';
import { useAuth } from '../../../context/AuthContext';
import { Card, CardContent } from '../../../components/ui/card';
import { Button } from '../../../components/ui/button';
import { Input } from '../../../components/ui/input';
import { Badge } from '../../../components/ui/badge';
import { DatePicker } from '../../../components/ui/date-picker';
import { Popover, PopoverContent, PopoverTrigger } from '../../../components/ui/popover';
import { cn } from '../../../lib/utils';
import {
  Table,
  TableHeader,
  TableRow,
  TableHead,
  TableBody,
  TableCell,
} from '../../../components/ui/table';
import {
  History,
  Search,
  RefreshCw,
  FileText,
  Printer,
  RotateCcw,
  CalendarDays,
  X,
} from 'lucide-react';
import { RefundModal } from '../../../components/finance/RefundModal';

type CashierCategory = 'ALL' | 'SALES' | 'WORKSHOP' | 'SPARE_PARTS';

export const CashierLogsPage: React.FC = () => {
  const { user } = useAuth();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<CashierCategory>('ALL');
  const [startDate, setStartDate] = useState<Date | undefined>(undefined);
  const [endDate, setEndDate] = useState<Date | undefined>(undefined);
  const [isDateOpen, setIsDateOpen] = useState(false);
  const [selectedRefundPayment, setSelectedRefundPayment] = useState<any>(null);

  const startDateStr = startDate ? format(startDate, 'yyyy-MM-dd') : undefined;
  const endDateStr = endDate
    ? format(endDate, 'yyyy-MM-dd')
    : startDate
    ? format(startDate, 'yyyy-MM-dd')
    : undefined;

  const { data: paymentsRes, isLoading, isFetching, refetch } = useQuery({
    queryKey: ['cashier-logs-list', category, startDateStr, endDateStr],
    queryFn: () =>
      paymentsApi.getPayments({
        status: 'VERIFIED',
        category: category === 'ALL' ? undefined : category,
        startDate: startDateStr,
        endDate: endDateStr,
        limit: 200,
      }),
  });

  const items: any[] = paymentsRes?.data?.items || [];
  const isManagementOrAdmin = user?.role === 'ADMIN' || user?.role === 'MANAGEMENT';

  const filtered = useMemo(() => {
    let result = items;

    // Filter by Date / Date Range
    if (startDate) {
      const s = startOfDay(startDate).getTime();
      const e = endDate ? endOfDay(endDate).getTime() : endOfDay(startDate).getTime();
      result = result.filter((p: any) => {
        const itemDateStr = p.paid_at || p.paidAt || p.created_at;
        if (!itemDateStr) return false;
        const itemTime = new Date(itemDateStr).getTime();
        return itemTime >= s && itemTime <= e;
      });
    } else if (endDate) {
      const e = endOfDay(endDate).getTime();
      result = result.filter((p: any) => {
        const itemDateStr = p.paid_at || p.paidAt || p.created_at;
        if (!itemDateStr) return false;
        const itemTime = new Date(itemDateStr).getTime();
        return itemTime <= e;
      });
    }

    const q = search.toLowerCase().trim();
    if (!q) return result;

    return result.filter((p: any) => {
      const so = p.sales_order || p.salesOrder;
      const wo = p.work_order || p.workOrder;
      const sp = p.spare_part_sale || p.sparePartSale;
      const payNum = p.payment_number || p.paymentNumber || '';
      const refProof = p.reference_proof || p.referenceProof || '';
      return (
        payNum.toLowerCase().includes(q) ||
        (so?.order_number || so?.orderNumber || '').toLowerCase().includes(q) ||
        (so?.customer?.fullName || so?.customer?.full_name || '').toLowerCase().includes(q) ||
        (wo?.order_number || wo?.orderNumber || '').toLowerCase().includes(q) ||
        (wo?.invoice_number || '').toLowerCase().includes(q) ||
        (wo?.customer?.fullName || wo?.customer?.full_name || '').toLowerCase().includes(q) ||
        (sp?.receipt_number || '').toLowerCase().includes(q) ||
        (sp?.buyer_name || '').toLowerCase().includes(q) ||
        refProof.toLowerCase().includes(q)
      );
    });
  }, [items, search, startDate, endDate]);

  const formatRupiah = (val?: number | string | null) =>
    `Rp ${(Number(val) || 0).toLocaleString('id-ID')}`;

  const formatDate = (dateStr?: string | null) => {
    if (!dateStr) return '-';
    try {
      return new Intl.DateTimeFormat('id-ID', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }).format(new Date(dateStr));
    } catch {
      return dateStr;
    }
  };

  const getCategoryBadge = (cat?: string) => {
    switch (cat) {
      case 'WORKSHOP':
        return (
          <Badge variant="outline" className="bg-indigo-50 text-indigo-700 border-indigo-200 text-[10px] font-semibold">
            Kasir Bengkel
          </Badge>
        );
      case 'SPARE_PARTS':
        return (
          <Badge variant="outline" className="bg-amber-50 text-amber-800 border-amber-200 text-[10px] font-semibold">
            Kasir Sparepart
          </Badge>
        );
      default:
        return (
          <Badge variant="outline" className="bg-emerald-50 text-emerald-700 border-emerald-200 text-[10px] font-semibold">
            Kasir Showroom
          </Badge>
        );
    }
  };

  return (
    <div className="space-y-5 font-sans">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl md:text-2xl font-bold tracking-tight text-zinc-900">
            Log Transaksi Kasir
          </h1>
          <p className="text-xs text-zinc-500 mt-0.5 max-w-2xl leading-relaxed">
            Arsip terpusat seluruh transaksi lunas dari Kasir Showroom, Kasir Bengkel, dan Kasir Sparepart.
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={() => refetch()}
          disabled={isFetching}
          className="rounded-lg text-xs h-9 self-start"
        >
          <RefreshCw className={`h-3.5 w-3.5 mr-1.5 ${isFetching ? 'animate-spin' : ''}`} />
          Segarkan
        </Button>
      </div>

      {/* Filter Toolbar: Search + 1-Button Date Filter + Kategori Kasir Tabs */}
      <Card className="rounded-xl bg-white border border-zinc-200/80 shadow-xs">
        <CardContent className="p-3 flex flex-col md:flex-row gap-2.5 items-stretch md:items-center justify-between">
          <div className="flex flex-1 items-center gap-2">
            {/* Search Input */}
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3 top-2.5 text-zinc-400" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari No. Kwitansi, No. SPK, No. Invoice, Nota, Pelanggan..."
                className="pl-9 h-9 text-xs rounded-lg"
              />
            </div>

            {/* 1 Button Date Filter Popover */}
            <Popover open={isDateOpen} onOpenChange={setIsDateOpen}>
              <PopoverTrigger asChild>
                <Button
                  variant={startDate ? 'default' : 'outline'}
                  size="sm"
                  className={cn(
                    'h-9 text-xs rounded-lg gap-2 shrink-0 border-zinc-200',
                    startDate
                      ? 'bg-zinc-900 text-white hover:bg-zinc-800'
                      : 'text-zinc-700 bg-white hover:bg-zinc-50'
                  )}
                >
                  <CalendarDays className="w-3.5 h-3.5" />
                  <span>
                    {!startDate
                      ? 'Filter Tanggal'
                      : startDate && endDate && format(startDate, 'yyyy-MM-dd') === format(endDate, 'yyyy-MM-dd')
                      ? format(startDate, 'dd MMM yyyy')
                      : startDate && endDate
                      ? `${format(startDate, 'dd MMM')} - ${format(endDate, 'dd MMM yyyy')}`
                      : format(startDate, 'dd MMM yyyy')}
                  </span>
                  {startDate && (
                    <span
                      role="button"
                      tabIndex={0}
                      onClick={(e) => {
                        e.stopPropagation();
                        setStartDate(undefined);
                        setEndDate(undefined);
                      }}
                      className="p-0.5 hover:bg-zinc-700 rounded text-zinc-300 hover:text-white transition-colors"
                      title="Reset tanggal"
                    >
                      <X className="w-3 h-3" />
                    </span>
                  )}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-[320px] p-3 rounded-xl border border-zinc-200/90 shadow-xl bg-white space-y-3" align="start">
                <div className="flex items-center justify-between pb-1 border-b border-zinc-100">
                  <span className="text-xs font-bold text-zinc-900">Pilih Periode Transaksi</span>
                  {(startDate || endDate) && (
                    <button
                      type="button"
                      onClick={() => {
                        setStartDate(undefined);
                        setEndDate(undefined);
                      }}
                      className="text-[11px] text-zinc-500 hover:text-red-600 transition-colors"
                    >
                      Reset
                    </button>
                  )}
                </div>

                {/* Quick Presets */}
                <div className="grid grid-cols-4 gap-1">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      const today = new Date();
                      setStartDate(today);
                      setEndDate(today);
                    }}
                    className="h-7 px-1 text-[11px] rounded-md border-zinc-200 hover:bg-zinc-100"
                  >
                    Hari Ini
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      const yesterday = subDays(new Date(), 1);
                      setStartDate(yesterday);
                      setEndDate(yesterday);
                    }}
                    className="h-7 px-1 text-[11px] rounded-md border-zinc-200 hover:bg-zinc-100"
                  >
                    Kemarin
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setStartDate(subDays(new Date(), 6));
                      setEndDate(new Date());
                    }}
                    className="h-7 px-1 text-[11px] rounded-md border-zinc-200 hover:bg-zinc-100"
                  >
                    7 Hari
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setStartDate(startOfMonth(new Date()));
                      setEndDate(new Date());
                    }}
                    className="h-7 px-1 text-[11px] rounded-md border-zinc-200 hover:bg-zinc-100"
                  >
                    Bulan Ini
                  </Button>
                </div>

                {/* Custom Date / Range */}
                <div className="space-y-2 pt-1">
                  <div>
                    <label className="text-[11px] font-medium text-zinc-500 block mb-1">
                      Dari Tanggal
                    </label>
                    <DatePicker
                      value={startDate}
                      onChange={(d) => setStartDate(d)}
                      placeholder="Pilih tanggal mulai..."
                      className="h-8 text-xs w-full"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-medium text-zinc-500 block mb-1">
                      Sampai Tanggal (Opsional)
                    </label>
                    <DatePicker
                      value={endDate}
                      onChange={(d) => setEndDate(d)}
                      placeholder="Pilih tanggal akhir..."
                      className="h-8 text-xs w-full"
                      minDate={startDate}
                    />
                  </div>
                  <p className="text-[10px] text-zinc-400">
                    *Kosongkan tanggal akhir jika hanya ingin memfilter 1 hari tertentu.
                  </p>
                </div>

                {/* Apply Button */}
                <div className="pt-1">
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => setIsDateOpen(false)}
                    className="w-full h-8 text-xs font-semibold rounded-lg bg-zinc-900 hover:bg-zinc-800 text-white"
                  >
                    Terapkan Filter
                  </Button>
                </div>
              </PopoverContent>
            </Popover>
          </div>

          {/* Kasir Tabs */}
          <div className="flex items-center gap-1 overflow-x-auto">
            {([
              { key: 'ALL', label: 'Semua Kasir' },
              { key: 'SALES', label: 'Showroom' },
              { key: 'WORKSHOP', label: 'Bengkel' },
              { key: 'SPARE_PARTS', label: 'Sparepart' },
            ] as const).map((tab) => (
              <Button
                key={tab.key}
                size="sm"
                variant={category === tab.key ? 'default' : 'outline'}
                onClick={() => setCategory(tab.key)}
                className="h-8 text-xs rounded-lg shrink-0 font-medium"
              >
                {tab.label}
              </Button>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Table */}
      <Card className="rounded-xl bg-white border border-zinc-200/80 shadow-xs overflow-hidden">
        <Table>
          <TableHeader className="bg-zinc-50/75">
            <TableRow>
              <TableHead className="text-xs">Waktu Lunas</TableHead>
              <TableHead className="text-xs">No. Transaksi</TableHead>
              <TableHead className="text-xs">Kasir</TableHead>
              <TableHead className="text-xs">Pelanggan & Referensi</TableHead>
              <TableHead className="text-xs">Metode</TableHead>
              <TableHead className="text-xs text-right">Nominal</TableHead>
              <TableHead className="text-xs text-right">Dokumen</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={7} className="p-8 text-center text-xs text-zinc-500">
                  Memuat log transaksi kasir...
                </TableCell>
              </TableRow>
            ) : filtered.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="p-10 text-center text-xs text-zinc-500 space-y-1.5">
                  <History className="w-8 h-8 text-zinc-300 mx-auto" />
                  <div>Belum ada transaksi lunas pada kategori ini.</div>
                </TableCell>
              </TableRow>
            ) : (
              filtered.map((p: any) => {
                const so = p.sales_order || p.salesOrder;
                const wo = p.work_order || p.workOrder;
                const sp = p.spare_part_sale || p.sparePartSale;
                const payNum = p.payment_number || p.paymentNumber;
                const payType = p.payment_type || p.paymentType;
                const payMethod = p.payment_method || p.paymentMethod;
                const cat = p.transaction_category || p.transactionCategory || (wo ? 'WORKSHOP' : sp ? 'SPARE_PARTS' : 'SALES');

                return (
                  <TableRow key={p.id}>
                    <TableCell className="text-xs text-zinc-600 whitespace-nowrap">
                      {formatDate(p.paid_at || p.paidAt || p.updated_at)}
                    </TableCell>
                    <TableCell className="text-xs font-mono font-bold text-zinc-900 whitespace-nowrap">
                      {payNum}
                    </TableCell>
                    <TableCell className="text-xs">
                      {getCategoryBadge(cat)}
                    </TableCell>
                    <TableCell className="text-xs">
                      {so ? (
                        <>
                          <div className="font-semibold text-zinc-900">{so.customer?.fullName || so.customer?.full_name || '-'}</div>
                          <div className="text-[11px] font-mono text-zinc-500">{so.order_number || so.orderNumber}</div>
                        </>
                      ) : wo ? (
                        <>
                          <div className="font-semibold text-zinc-900">{wo.customer?.fullName || wo.customer?.full_name || 'Pelanggan Umum'}</div>
                          <div className="text-[11px] font-mono text-zinc-500">
                            {wo.invoice_number || wo.order_number} • {wo.display_license_plate || '-'}
                          </div>
                        </>
                      ) : sp ? (
                        <>
                          <div className="font-semibold text-zinc-900">{sp.buyer_name}</div>
                          <div className="text-[11px] font-mono text-zinc-500">{sp.receipt_number}</div>
                        </>
                      ) : (
                        <span className="text-zinc-400">-</span>
                      )}
                    </TableCell>
                    <TableCell className="text-xs font-mono text-zinc-700">
                      {payMethod}
                    </TableCell>
                    <TableCell className="text-xs text-right font-mono font-bold text-emerald-700 whitespace-nowrap">
                      {formatRupiah(p.amount)}
                    </TableCell>
                    <TableCell className="text-xs text-right">
                      <div className="flex justify-end gap-1.5">
                        <Button
                          asChild
                          size="sm"
                          variant="outline"
                          className="h-7 text-[11px] rounded-lg"
                        >
                          <Link to={`/dashboard/finance/payments/${p.id}/receipt`} target="_blank">
                            <FileText className="w-3 h-3 mr-1" />
                            Kwitansi
                          </Link>
                        </Button>
                        {wo?.id && (
                          <Button asChild size="sm" variant="outline" className="h-7 text-[11px] rounded-lg">
                            <Link to={`/dashboard/workshop/invoices/${wo.id}`} target="_blank">
                              <Printer className="w-3 h-3 mr-1" />
                              Invoice
                            </Link>
                          </Button>
                        )}
                        {payType === 'BOOKING_FEE' && !p.refund && isManagementOrAdmin && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setSelectedRefundPayment(p)}
                            className="h-7 text-[11px] rounded-lg text-amber-700 border-amber-200 hover:bg-amber-50"
                          >
                            <RotateCcw className="w-3 h-3 mr-1" />
                            Refund
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </Card>

      {selectedRefundPayment && (
        <RefundModal
          isOpen={!!selectedRefundPayment}
          onClose={() => setSelectedRefundPayment(null)}
          payment={selectedRefundPayment}
        />
      )}
    </div>
  );
};

export default CashierLogsPage;

