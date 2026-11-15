import React, { useState, useMemo } from 'react';
import { useLanguage } from '../../../context/LanguageContext';
import { useAuth } from '../../../context/AuthContext';
import { useQuery } from '@tanstack/react-query';
import { salesApi } from '../../../services/api';
import { QuotationItem } from '../../../types/sales';
import { CreateQuotationModal } from '../../../components/sales/CreateQuotationModal';
import { ApproveQuotationModal } from '../../../components/sales/ApproveQuotationModal';
import { ViewQuotationModal } from '../../../components/sales/ViewQuotationModal';
import { CreateBookingModal } from '../../../components/sales/CreateBookingModal';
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
  FileText,
  ShieldAlert,
  CheckCircle2,
  Clock,
  Search,
  Plus,
  Check,
  Eye,
  Lock,
  Filter,
  DollarSign,
  AlertCircle,
} from 'lucide-react';

export const QuotationsPage: React.FC = () => {
  const { t, language } = useLanguage();
  const { role } = useAuth();

  const [searchQuery, setSearchQuery] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');

  // State Modal Dialogs
  const [isCreateModalOpen, setIsCreateModalOpen] = useState<boolean>(false);
  const [isApproveModalOpen, setIsApproveModalOpen] = useState<boolean>(false);
  const [isViewModalOpen, setIsViewModalOpen] = useState<boolean>(false);
  const [isBookingModalOpen, setIsBookingModalOpen] = useState<boolean>(false);

  const [selectedQuotation, setSelectedQuotation] = useState<QuotationItem | null>(null);

  const isManagerOrAdmin = role === 'SALES_MANAGER' || role === 'ADMIN';

  const getVehicleLabel = (v?: any) => {
    if (!v) return '-';
    const brand = typeof v.brand === 'object' ? v.brand?.name : v.brand;
    const model = typeof v.model === 'object' ? v.model?.name : v.model;
    const variant = typeof v.variant === 'object' ? v.variant?.name : v.variant;
    const year = v.manufactureYear || v.year || '';
    return `${brand || ''} ${model || ''} ${variant || ''} ${year ? `(${year})` : ''}`.trim();
  };

  const {
    data: quotationsData,
    isLoading,
    refetch,
    isFetching,
  } = useQuery({
    queryKey: ['quotations-list', statusFilter],
    queryFn: () =>
      salesApi.getQuotations({
        status: statusFilter !== 'ALL' ? statusFilter : undefined,
        limit: 100,
      }),
  });

  const quotations: QuotationItem[] = quotationsData?.data || [];

  const filteredQuotations = useMemo(() => {
    return quotations.filter((q) => {
      const matchStatus = statusFilter === 'ALL' || q.status === statusFilter;
      const search = searchQuery.toLowerCase().trim();
      const matchSearch =
        !search ||
        q.quotationNumber.toLowerCase().includes(search) ||
        q.lead?.customer?.fullName?.toLowerCase().includes(search) ||
        q.lead?.customer?.phone?.includes(search) ||
        getVehicleLabel(q.vehicle).toLowerCase().includes(search);
      return matchStatus && matchSearch;
    });
  }, [quotations, statusFilter, searchQuery]);

  const stats = useMemo(() => {
    const total = quotations.length;
    const draft = quotations.filter((q) => q.status === 'DRAFT').length;
    const issued = quotations.filter((q) => q.status === 'ISSUED').length;
    const accepted = quotations.filter((q) => q.status === 'ACCEPTED').length;
    return { total, draft, issued, accepted };
  }, [quotations]);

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
            Penawaran Harga
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5 max-w-2xl leading-relaxed">
            Penerbitan surat penawaran harga resmi (OTR), kalkulasi estimasi tukar tambah, simulasi pembiayaan, dan persetujuan diskon berjenjang.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Button
            size="sm"
            onClick={() => {
              setSelectedQuotation(null);
              setIsCreateModalOpen(true);
            }}
            className="rounded-lg text-xs font-semibold h-9 px-3.5 bg-primary hover:bg-primary/90 text-primary-foreground shadow-xs flex items-center gap-1.5"
          >
            <Plus className="h-4 w-4" />
            {t('sales.btnNewQuotation')}
          </Button>
        </div>
      </div>

      {/* 2. KPI Telemetry Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
        <Card className="rounded-[14px] bg-card border border-border/80 p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Total Penawaran Terbit</span>
            <FileText className="h-4 w-4 text-muted-foreground" />
          </div>
          <div className="text-2xl font-bold font-mono tracking-tight mt-2 text-foreground select-text">
            {stats.total}
          </div>
        </Card>

        <Card className="rounded-[14px] bg-card border border-border/80 p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Perlu Approval (TC-FIN-01)</span>
            <ShieldAlert className="h-4 w-4 text-amber-600" />
          </div>
          <div className="text-2xl font-bold font-mono tracking-tight mt-2 text-amber-600 select-text">
            {stats.draft}
          </div>
        </Card>

        <Card className="rounded-[14px] bg-card border border-border/80 p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Resmi Terbit (Issued)</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-bold font-mono tracking-tight mt-2 text-emerald-600 select-text">
            {stats.issued}
          </div>
        </Card>

        <Card className="rounded-[14px] bg-card border border-border/80 p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Diterima & Lanjut Booking</span>
            <Lock className="h-4 w-4 text-blue-600" />
          </div>
          <div className="text-2xl font-bold font-mono tracking-tight mt-2 text-blue-600 select-text">
            {stats.accepted}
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
                placeholder="Cari no. penawaran, customer, unit..."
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
                    <SelectValue placeholder="Pilih Status Penawaran" />
                  </div>
                </SelectTrigger>
                <SelectContent className="rounded-lg">
                  <SelectItem value="ALL">Semua Status Penawaran</SelectItem>
                  <SelectItem value="DRAFT">Draft (Perlu Persetujuan Diskon)</SelectItem>
                  <SelectItem value="ISSUED">Resmi Terbit (Issued)</SelectItem>
                  <SelectItem value="ACCEPTED">Disetujui Pelanggan (Accepted)</SelectItem>
                  <SelectItem value="REJECTED">Ditolak (Rejected)</SelectItem>
                  <SelectItem value="EXPIRED">Telah Kadaluwarsa (Expired)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Table Quotations */}
          <div className="rounded-[10px] border border-border/80 overflow-hidden">
            <Table>
              <TableHeader className="bg-muted/40">
                <TableRow>
                  <TableHead className="text-[11px] font-bold">{t('sales.colQuotationNo')}</TableHead>
                  <TableHead className="text-[11px] font-bold">{t('sales.colLead')}</TableHead>
                  <TableHead className="text-[11px] font-bold">{t('sales.colVehicle')}</TableHead>
                  <TableHead className="text-[11px] font-bold">{t('sales.colDiscount')}</TableHead>
                  <TableHead className="text-[11px] font-bold">{t('sales.colNet')}</TableHead>
                  <TableHead className="text-[11px] font-bold">{t('sales.colStatus')}</TableHead>
                  <TableHead className="text-[11px] font-bold text-right">{t('sales.colActions')}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-12 text-xs font-mono">
                      {t('common.loading')}
                    </TableCell>
                  </TableRow>
                ) : filteredQuotations.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-12 text-xs text-muted-foreground">
                      {t('sales.noQuotations')}
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredQuotations.map((q) => {
                    const isHighDiscount = Number(q.discountAmount) > 5_000_000;
                    return (
                      <TableRow key={q.id} className="hover:bg-muted/30 transition-colors">
                        <TableCell>
                          <div className="space-y-0.5">
                            <span className="font-mono font-bold text-xs text-foreground block">
                              {q.quotationNumber}
                            </span>
                            <span className="text-[10px] text-muted-foreground">
                              {formatDate(q.createdAt)}
                            </span>
                          </div>
                        </TableCell>

                        <TableCell>
                          <div className="space-y-0.5 text-xs">
                            <span className="font-semibold text-foreground block">
                              {q.lead?.customer?.fullName || 'Customer'}
                            </span>
                            <span className="text-[10px] text-muted-foreground font-mono">
                              {q.lead?.customer?.phone || '-'}
                            </span>
                          </div>
                        </TableCell>

                        <TableCell>
                          <div className="space-y-0.5 text-xs">
                            <span className="font-medium text-foreground block">
                              {getVehicleLabel(q.vehicle)}
                            </span>
                            <span className="text-[10px] text-muted-foreground font-mono">
                              Base: {formatCurrency(q.vehiclePrice)}
                            </span>
                          </div>
                        </TableCell>

                        {/* Nominal Diskon & Badge TC-FIN-01 */}
                        <TableCell>
                          <div className="space-y-1">
                            <span className="font-mono font-bold text-xs text-foreground block select-text">
                              {formatCurrency(q.discountAmount)}
                            </span>
                            {isHighDiscount ? (
                              <Badge
                                variant="outline"
                                className="text-[10px] bg-amber-50 text-amber-700 border-amber-200 flex items-center gap-1 w-fit rounded-md select-text font-medium"
                              >
                                <ShieldAlert className="h-2.5 w-2.5" />
                                TC-FIN-01 Approval
                              </Badge>
                            ) : (
                              <Badge
                                variant="outline"
                                className="text-[10px] bg-emerald-50 text-emerald-700 border-emerald-200 flex items-center gap-1 w-fit rounded-md select-text font-medium"
                              >
                                <CheckCircle2 className="h-2.5 w-2.5" />
                                Auto-Approved
                              </Badge>
                            )}
                          </div>
                        </TableCell>

                        {/* Net Quotation */}
                        <TableCell>
                          <span className="font-mono font-bold text-xs text-foreground block select-text">
                            {formatCurrency(q.netQuotation)}
                          </span>
                        </TableCell>

                        {/* Status */}
                        <TableCell>
                          {q.status === 'DRAFT' ? (
                            <Badge className="bg-amber-50 text-amber-700 border-amber-200 rounded-md text-[11px] font-sans select-text font-medium">
                              <Clock className="h-3 w-3 mr-1" />
                              DRAFT
                            </Badge>
                          ) : q.status === 'ISSUED' ? (
                            <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200 rounded-md text-[11px] font-sans select-text font-medium">
                              <CheckCircle2 className="h-3 w-3 mr-1" />
                              ISSUED
                            </Badge>
                          ) : q.status === 'ACCEPTED' ? (
                            <Badge className="bg-blue-50 text-blue-700 border-blue-200 rounded-md text-[11px] font-sans select-text font-medium">
                              <CheckCircle2 className="h-3 w-3 mr-1" />
                              ACCEPTED
                            </Badge>
                          ) : (
                            <Badge variant="outline" className="rounded-md text-[11px] font-sans select-text font-medium bg-zinc-100 text-zinc-700 border-zinc-200">
                              {q.status}
                            </Badge>
                          )}
                        </TableCell>

                        {/* Actions */}
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            {/* Tombol Lihat Rincian */}
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => {
                                setSelectedQuotation(q);
                                setIsViewModalOpen(true);
                              }}
                              className="h-8 rounded-lg text-xs font-semibold"
                            >
                              <Eye className="h-3 w-3 mr-1" />
                              {t('sales.btnViewDetail')}
                            </Button>

                            {/* Tombol Persetujuan Diskon Manajer */}
                            {q.status === 'DRAFT' && isManagerOrAdmin && (
                              <Button
                                size="sm"
                                onClick={() => {
                                  setSelectedQuotation(q);
                                  setIsApproveModalOpen(true);
                                }}
                                className="h-8 rounded-[10px] text-[11px] font-semibold bg-amber-600 hover:bg-amber-700 text-white shadow"
                              >
                                <Check className="h-3 w-3 mr-1" />
                                {t('sales.btnApprove')}
                              </Button>
                            )}

                            {/* Lanjut Booking jika sudah ISSUED */}
                            {q.status === 'ISSUED' && (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => {
                                  setSelectedQuotation(q);
                                  setIsBookingModalOpen(true);
                                }}
                                className="h-8 rounded-[10px] text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/10"
                              >
                                <Lock className="h-3 w-3 mr-1" />
                                {t('sales.btnProceedBooking')}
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
          </div>
        </CardContent>
      </Card>

      {/* Modals and Dialogs */}
      <CreateQuotationModal
        open={isCreateModalOpen}
        onOpenChange={setIsCreateModalOpen}
      />

      <ApproveQuotationModal
        open={isApproveModalOpen}
        onOpenChange={setIsApproveModalOpen}
        quotation={selectedQuotation}
      />

      <ViewQuotationModal
        open={isViewModalOpen}
        onOpenChange={setIsViewModalOpen}
        quotation={selectedQuotation}
        onProceedBooking={(q) => {
          setSelectedQuotation(q);
          setIsBookingModalOpen(true);
        }}
      />

      <CreateBookingModal
        open={isBookingModalOpen}
        onOpenChange={setIsBookingModalOpen}
        preselectedQuotation={selectedQuotation}
      />
    </div>
  );
};

