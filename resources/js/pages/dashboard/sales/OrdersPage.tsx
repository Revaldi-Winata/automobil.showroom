import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from '../../../context/LanguageContext';
import { useAuth } from '../../../context/AuthContext';
import { useQuery } from '@tanstack/react-query';
import { salesApi } from '../../../services/api';
import { SalesOrderItem } from '../../../types/sales';
import { ViewSalesOrderModal } from '../../../components/sales/ViewSalesOrderModal';
import { PrintSalesOrderModal } from '../../../components/sales/PrintSalesOrderModal';
import { Card, CardContent } from '../../../components/ui/card';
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
  Table,
  TableHeader,
  TableRow,
  TableHead,
  TableBody,
  TableCell,
} from '../../../components/ui/table';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '../../../components/ui/dropdown-menu';
import {
  Receipt,
  CheckCircle2,
  Clock,
  Search,
  Eye,
  Printer,
  Filter,
  Truck,
  CreditCard,
  XCircle,
  MoreHorizontal,
} from 'lucide-react';

export const OrdersPage: React.FC = () => {
  const { t, language } = useLanguage();
  const { role } = useAuth();
  const navigate = useNavigate();

  const [searchQuery, setSearchQuery] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');

  // State Modal Dialogs
  const [isViewModalOpen, setIsViewModalOpen] = useState<boolean>(false);
  const [isPrintModalOpen, setIsPrintModalOpen] = useState<boolean>(false);
  const [selectedOrder, setSelectedOrder] = useState<SalesOrderItem | null>(null);

  const getVehicleLabel = (v?: any) => {
    if (!v) return '-';
    const brand = typeof v.brand === 'object' ? v.brand?.name : v.brand;
    const model = typeof v.model === 'object' ? v.model?.name : v.model;
    const variant = typeof v.variant === 'object' ? v.variant?.name : v.variant;
    const year = v.manufactureYear || v.year || '';
    return `${brand || ''} ${model || ''} ${variant || ''} ${year ? `(${year})` : ''}`.trim();
  };

  const {
    data: ordersData,
    isLoading,
    refetch,
    isFetching,
  } = useQuery({
    queryKey: ['sales-orders-list', statusFilter],
    queryFn: () =>
      salesApi.getSalesOrders({
        status: statusFilter !== 'ALL' ? statusFilter : undefined,
        limit: 100,
      }),
  });

  const orders: SalesOrderItem[] = ordersData?.data || [];

  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      const matchStatus = statusFilter === 'ALL' || o.status === statusFilter;
      const search = searchQuery.toLowerCase().trim();
      const matchSearch =
        !search ||
        o.orderNumber.toLowerCase().includes(search) ||
        o.customer?.fullName?.toLowerCase().includes(search) ||
        getVehicleLabel(o.vehicle).toLowerCase().includes(search);
      return matchStatus && matchSearch;
    });
  }, [orders, statusFilter, searchQuery]);

  const stats = useMemo(() => {
    const total = orders.length;
    const confirmed = orders.filter((o) => o.status === 'CONFIRMED').length;
    const paid = orders.filter((o) => o.status === 'PAID').length;
    const delivered = orders.filter((o) => o.status === 'DELIVERED').length;
    return { total, confirmed, paid, delivered };
  }, [orders]);

  const formatCurrency = (val: number | string) => {
    return new Intl.NumberFormat(language === 'id' ? 'id-ID' : 'en-US', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0,
    }).format(Number(val) || 0);
  };

  const formatDate = (isoString?: string | null) => {
    if (!isoString) return '-';
    try {
      return new Date(isoString).toLocaleDateString(
        language === 'id' ? 'id-ID' : 'en-US',
        { dateStyle: 'medium' }
      );
    } catch {
      return isoString;
    }
  };

  return (
    <div className="space-y-5">
      {/* 1. Header & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-foreground">
            Surat Pesanan (SPK)
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5 max-w-2xl leading-relaxed">
            Meja kerja penerbitan berkas perdata SPK, perhitungan OTR bersih, rekonsiliasi pembayaran kasir & leasing, hingga serah terima unit (BASTK).
          </p>
        </div>
      </div>

      {/* 2. KPI Telemetry Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
        <Card className="rounded-[14px] bg-card border border-border/80 p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Total Berkas SPK</span>
            <Receipt className="h-4 w-4 text-muted-foreground" />
          </div>
          <div className="text-2xl font-bold font-mono tracking-tight mt-2 text-foreground select-text">
            {stats.total}
          </div>
        </Card>

        <Card className="rounded-[14px] bg-card border border-border/80 p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">SPK Terkonfirmasi</span>
            <CheckCircle2 className="h-4 w-4 text-blue-600" />
          </div>
          <div className="text-2xl font-bold font-mono tracking-tight mt-2 text-blue-600 select-text">
            {stats.confirmed}
          </div>
        </Card>

        <Card className="rounded-[14px] bg-card border border-border/80 p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Lunas / PO Terbit</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-bold font-mono tracking-tight mt-2 text-emerald-600 select-text">
            {stats.paid}
          </div>
        </Card>

        <Card className="rounded-[14px] bg-card border border-border/80 p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Diserahterimakan (SOLD)</span>
            <Truck className="h-4 w-4 text-purple-600" />
          </div>
          <div className="text-2xl font-bold font-mono tracking-tight mt-2 text-purple-600 select-text">
            {stats.delivered}
          </div>
        </Card>
      </div>

      {/* 3. Search & Compact Filter Bar */}
      <Card className="rounded-[14px] bg-card border border-border/80 shadow-xs">
        <CardContent className="p-4 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            {/* Input Pencarian di KIRI */}
            <div className="relative w-full sm:w-80">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                type="text"
                placeholder="Cari no. SPK, pelanggan, unit..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 h-9 text-xs rounded-lg"
              />
            </div>

            {/* Filter Status Menggunakan Dropdown Select Rapi di KANAN */}
            <div className="w-full sm:w-auto">
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-full sm:w-64 h-9 rounded-lg text-xs bg-muted/30">
                  <div className="flex items-center gap-2 truncate">
                    <Filter className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                    <SelectValue placeholder="Pilih Status SPK" />
                  </div>
                </SelectTrigger>
                <SelectContent className="rounded-lg">
                  <SelectItem value="ALL">Semua Status SPK</SelectItem>
                  <SelectItem value="DRAFT">Draft SPK</SelectItem>
                  <SelectItem value="CONFIRMED">Terkonfirmasi (Confirmed)</SelectItem>
                  <SelectItem value="PROCESSING_FINANCE">Proses Leasing (Financing)</SelectItem>
                  <SelectItem value="PAID">Lunas (Paid / PO Verified)</SelectItem>
                  <SelectItem value="DELIVERED">Diserahterimakan (Delivered / SOLD)</SelectItem>
                  <SelectItem value="CANCELLED">Dibatalkan (Cancelled)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Table Sales Orders */}
          <div className="rounded-[10px] border border-border/80 overflow-hidden">
            <Table>
              <TableHeader className="bg-muted/40">
                <TableRow>
                  <TableHead className="text-xs font-semibold">{t('sales.colOrderNo')}</TableHead>
                  <TableHead className="text-xs font-semibold">{t('sales.colCustomer')}</TableHead>
                  <TableHead className="text-xs font-semibold">{t('sales.colVehicle')}</TableHead>
                  <TableHead className="text-xs font-semibold">{t('sales.colTotal')}</TableHead>
                  <TableHead className="text-xs font-semibold">{t('sales.colPaid')}</TableHead>
                  <TableHead className="text-xs font-semibold">{t('sales.colBalance')}</TableHead>
                  <TableHead className="text-xs font-semibold">{t('sales.colStatus')}</TableHead>
                  <TableHead className="text-xs font-semibold text-right">{t('sales.colActions')}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center py-12 text-xs font-mono">
                      {t('common.loading')}
                    </TableCell>
                  </TableRow>
                ) : filteredOrders.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center py-12 text-xs text-muted-foreground">
                      {t('sales.noOrders')}
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredOrders.map((o) => (
                    <TableRow key={o.id} className="hover:bg-muted/30 transition-colors">
                      <TableCell>
                        <span className="font-mono font-bold text-xs text-foreground block">
                          {o.orderNumber}
                        </span>
                        <span className="text-[10px] text-muted-foreground">
                          {formatDate(o.createdAt)}
                        </span>
                      </TableCell>

                      <TableCell>
                        <div className="space-y-0.5 text-xs">
                          <span className="font-semibold text-foreground block">
                            {o.customer?.fullName}
                          </span>
                          <span className="text-[10px] text-muted-foreground font-mono">
                            {o.customer?.phone}
                          </span>
                        </div>
                      </TableCell>

                      <TableCell>
                        <span className="text-xs font-medium text-foreground block">
                          {getVehicleLabel(o.vehicle)}
                        </span>
                      </TableCell>

                      <TableCell>
                        <span className="font-mono font-bold text-xs text-foreground block">
                          {formatCurrency(o.totalOrderPrice)}
                        </span>
                      </TableCell>

                      <TableCell>
                        <span className="font-mono text-xs text-emerald-500 font-medium block">
                          {formatCurrency(o.totalPaidAmount)}
                        </span>
                      </TableCell>

                      <TableCell>
                        <span className="font-mono text-xs text-primary font-bold block">
                          {formatCurrency(o.outstandingBalance || 0)}
                        </span>
                      </TableCell>

                      <TableCell>
                        {o.status === 'DRAFT' && (
                          <Badge variant="secondary" className="gap-1 font-sans">
                            <Clock className="h-3 w-3" />
                            Draf
                          </Badge>
                        )}
                        {o.status === 'CONFIRMED' && (
                          <Badge variant="info" className="gap-1 font-sans">
                            <CheckCircle2 className="h-3 w-3" />
                            Terkonfirmasi
                          </Badge>
                        )}
                        {o.status === 'PROCESSING_FINANCE' && (
                          <Badge variant="warning" className="gap-1 font-sans">
                            <CreditCard className="h-3 w-3" />
                            Proses Leasing
                          </Badge>
                        )}
                        {o.status === 'PAID' && (
                          <Badge variant="success" className="gap-1 font-sans">
                            <CheckCircle2 className="h-3 w-3" />
                            Lunas
                          </Badge>
                        )}
                        {o.status === 'DELIVERED' && (
                          <Badge variant="success" className="gap-1 font-sans">
                            <Truck className="h-3 w-3" />
                            Sudah Diserahkan
                          </Badge>
                        )}
                        {o.status === 'CANCELLED' && (
                          <Badge variant="danger" className="gap-1 font-sans">
                            <XCircle className="h-3 w-3" />
                            Dibatalkan
                          </Badge>
                        )}
                      </TableCell>

                      <TableCell className="text-right">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8 rounded-lg text-muted-foreground hover:text-foreground cursor-pointer"
                              aria-label={`Aksi untuk ${o.orderNumber}`}
                            >
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-48 rounded-lg p-1">
                            {o.status === 'PAID' && (
                              <DropdownMenuItem
                                onClick={() => navigate(`/dashboard/after-sales?tab=handovers&salesOrderId=${o.id}&action=schedule`)}
                                className="text-xs rounded-md cursor-pointer text-emerald-700 focus:text-emerald-800 focus:bg-emerald-50"
                              >
                                <Truck className="h-3.5 w-3.5 mr-2 text-emerald-600" />
                                Serah Terima (BASTK)
                              </DropdownMenuItem>
                            )}
                            <DropdownMenuItem
                              onClick={() => {
                                setSelectedOrder(o);
                                setIsViewModalOpen(true);
                              }}
                              className="text-xs rounded-md cursor-pointer"
                            >
                              <Eye className="h-3.5 w-3.5 mr-2 text-muted-foreground" />
                              {t('sales.btnViewDetail')}
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => {
                                setSelectedOrder(o);
                                setIsPrintModalOpen(true);
                              }}
                              className="text-xs rounded-md cursor-pointer"
                            >
                              <Printer className="h-3.5 w-3.5 mr-2 text-muted-foreground" />
                              {t('sales.btnPrintOrder')}
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Modals and Dialogs */}
      <ViewSalesOrderModal
        open={isViewModalOpen}
        onOpenChange={setIsViewModalOpen}
        order={selectedOrder}
        onOpenPrintModal={(o) => {
          setSelectedOrder(o);
          setIsPrintModalOpen(true);
        }}
      />

      <PrintSalesOrderModal
        open={isPrintModalOpen}
        onOpenChange={setIsPrintModalOpen}
        order={selectedOrder}
      />
    </div>
  );
};

