import React, { useState, useMemo } from 'react';
import { useAuth } from '../../../context/AuthContext';
import { useQuery } from '@tanstack/react-query';
import { financingApi } from '../../../services/api';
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
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from '../../../components/ui/dropdown-menu';
import {
  Building2,
  CheckCircle2,
  Clock,
  Search,
  Plus,
  Filter,
  DollarSign,
  MoreHorizontal,
  ArrowRightCircle,
  Landmark,
} from 'lucide-react';
import { CreateFinancingModal } from '../../../components/finance/CreateFinancingModal';
import { UpdateFinancingStatusModal } from '../../../components/finance/UpdateFinancingStatusModal';

export const FinancingPage: React.FC = () => {
  const { user } = useAuth();

  const [searchQuery, setSearchQuery] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');

  // Modal State
  const [isCreateFinancingOpen, setIsCreateFinancingOpen] = useState(false);
  const [selectedUpdateFinancing, setSelectedUpdateFinancing] = useState<any>(null);

  // Queries
  const {
    data: financingData,
    isLoading: isFinancingLoading,
  } = useQuery({
    queryKey: ['financing-applications', statusFilter],
    queryFn: () =>
      financingApi.getApplications({
        status: statusFilter === 'ALL' ? undefined : statusFilter,
        limit: 100,
      }),
  });

  const rawApps = financingData?.data?.items || [];

  const filteredApps = useMemo(() => {
    return rawApps.filter((f: any) => {
      const matchStatus = statusFilter === 'ALL' || f.status === statusFilter;
      const q = searchQuery.toLowerCase().trim();
      const matchSearch =
        !q ||
        f.leasingProviderName?.toLowerCase().includes(q) ||
        f.salesOrder?.orderNumber?.toLowerCase().includes(q) ||
        f.salesOrder?.customer?.fullName?.toLowerCase().includes(q) ||
        f.approvalNotes?.toLowerCase().includes(q);
      return matchStatus && matchSearch;
    });
  }, [rawApps, statusFilter, searchQuery]);

  const stats = useMemo(() => {
    const total = rawApps.length;
    const inProgress = rawApps.filter((f: any) => f.status === 'SURVEY_IN_PROGRESS' || f.status === 'UNDER_REVIEW').length;
    const approved = rawApps.filter((f: any) => f.status === 'APPROVED').length;
    const disbursed = rawApps.filter((f: any) => f.status === 'DISBURSED').length;
    return { total, inProgress, approved, disbursed };
  }, [rawApps]);

  const isFinanceOrAdmin =
    user?.role === 'FINANCE_STAFF' ||
    user?.role === 'ADMIN' ||
    user?.role === 'MANAGEMENT';

  const formatRupiah = (val?: number | string | null) =>
    `Rp ${(Number(val) || 0).toLocaleString('id-ID')}`;

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'DISBURSED':
        return (
          <Badge variant="outline" className="bg-emerald-50 text-emerald-700 border-emerald-200 text-xs font-medium select-text">
            DISBURSED
          </Badge>
        );
      case 'APPROVED':
        return (
          <Badge variant="outline" className="bg-emerald-50 text-emerald-700 border-emerald-200 text-xs font-medium select-text">
            APPROVED / PO
          </Badge>
        );
      case 'SURVEY_IN_PROGRESS':
      case 'UNDER_REVIEW':
        return (
          <Badge variant="outline" className="bg-amber-50 text-amber-700 border-amber-200 text-xs font-medium select-text">
            SURVEI
          </Badge>
        );
      case 'REJECTED':
        return (
          <Badge variant="outline" className="bg-rose-50 text-rose-700 border-rose-200 text-xs font-medium select-text">
            REJECTED
          </Badge>
        );
      default:
        return (
          <Badge variant="outline" className="bg-zinc-100 text-zinc-700 border-zinc-200 text-xs font-medium select-text">
            {status}
          </Badge>
        );
    }
  };

  return (
    <div className="space-y-5">
      {/* 1. Header & Identitas Leasing Dealer */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl md:text-2xl font-heading font-bold tracking-tight text-zinc-900">
            Aplikasi Pembiayaan & Leasing
          </h1>
          <p className="text-xs text-zinc-500 mt-1 max-w-2xl leading-relaxed">
            Pipeline manajemen aplikasi pembiayaan kendaraan mitra lembaga leasing (BCA Finance, Mandiri Tunas Finance, Adira) dari pengajuan, PO, hingga kliring pencairan dana ke PT AutoMobil.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Button
            onClick={() => setIsCreateFinancingOpen(true)}
            className="rounded-lg h-9 px-3.5 text-xs font-semibold gap-1.5 bg-zinc-900 text-white hover:bg-zinc-800 shadow-xs"
          >
            <Plus className="h-4 w-4" />
            <span>Ajukan Leasing</span>
          </Button>
        </div>
      </div>

      {/* 2. KPI Telemetry Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
        <Card className="rounded-[14px] bg-white border border-zinc-200/80 shadow-xs">
          <CardContent className="p-4">
            <div className="flex items-center justify-between text-zinc-500">
              <span className="text-[11px] font-medium uppercase tracking-wider">Total Aplikasi</span>
              <Building2 className="h-4 w-4 text-zinc-400" />
            </div>
            <div className="text-2xl font-heading font-bold font-mono tracking-tight text-zinc-900 mt-2 select-text">
              {stats.total} Berkas
            </div>
            <p className="text-[11px] text-zinc-500 mt-0.5">Pengajuan kredit aktif</p>
          </CardContent>
        </Card>

        <Card className="rounded-[14px] bg-white border border-zinc-200/80 shadow-xs">
          <CardContent className="p-4">
            <div className="flex items-center justify-between text-zinc-500">
              <span className="text-[11px] font-medium uppercase tracking-wider">Tahap Analisis & Survei</span>
              <Clock className="h-4 w-4 text-amber-600" />
            </div>
            <div className="text-2xl font-heading font-bold font-mono tracking-tight text-amber-700 mt-2 select-text">
              {stats.inProgress}
            </div>
            <p className="text-[11px] text-zinc-500 mt-0.5">Sedang disurvei lapangan</p>
          </CardContent>
        </Card>

        <Card className="rounded-[14px] bg-white border border-zinc-200/80 shadow-xs">
          <CardContent className="p-4">
            <div className="flex items-center justify-between text-zinc-500">
              <span className="text-[11px] font-medium uppercase tracking-wider">Disetujui (PO Terbit)</span>
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            </div>
            <div className="text-2xl font-heading font-bold font-mono tracking-tight text-emerald-700 mt-2 select-text">
              {stats.approved}
            </div>
            <p className="text-[11px] text-zinc-500 mt-0.5">PO Leasing terkonfirmasi</p>
          </CardContent>
        </Card>

        <Card className="rounded-[14px] bg-white border border-zinc-200/80 shadow-xs">
          <CardContent className="p-4">
            <div className="flex items-center justify-between text-zinc-500">
              <span className="text-[11px] font-medium uppercase tracking-wider">Dana Pokok Cair</span>
              <DollarSign className="h-4 w-4 text-emerald-600" />
            </div>
            <div className="text-2xl font-heading font-bold font-mono tracking-tight text-emerald-700 mt-2 select-text">
              {stats.disbursed}
            </div>
            <p className="text-[11px] text-zinc-500 mt-0.5">Kliring ke rekening dealer</p>
          </CardContent>
        </Card>
      </div>

      {/* 3. Search & Filter Bar */}
      <Card className="rounded-[14px] bg-white border border-zinc-200/80 shadow-xs">
        <CardContent className="p-3">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-zinc-400" />
              <Input
                type="text"
                placeholder="Cari lembaga leasing, nomor SPK, nama pelanggan, catatan PO..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 h-9 text-xs rounded-lg border-zinc-200/80 bg-white"
              />
            </div>

            <div className="w-full sm:w-64">
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-full h-9 rounded-lg text-xs border-zinc-200/80 bg-white">
                  <div className="flex items-center gap-2 truncate">
                    <Filter className="h-3.5 w-3.5 text-zinc-500 shrink-0" />
                    <SelectValue placeholder="Pilih Status Leasing" />
                  </div>
                </SelectTrigger>
                <SelectContent className="rounded-lg">
                  <SelectItem value="ALL" className="text-xs">Semua Status</SelectItem>
                  <SelectItem value="SUBMITTED" className="text-xs">Diajukan (Submitted)</SelectItem>
                  <SelectItem value="SURVEY_IN_PROGRESS" className="text-xs">Survei Lapangan (Survey)</SelectItem>
                  <SelectItem value="APPROVED" className="text-xs">Disetujui / PO (Approved)</SelectItem>
                  <SelectItem value="DISBURSED" className="text-xs">Dana Cair (Disbursed)</SelectItem>
                  <SelectItem value="REJECTED" className="text-xs">Ditolak (Rejected)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 4. Financing Data Table */}
      <Card className="rounded-[14px] bg-white border border-zinc-200/80 shadow-xs overflow-hidden">
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader className="bg-zinc-50/75">
                <TableRow className="border-b border-zinc-200">
                  <TableHead className="text-zinc-600 font-medium text-xs">No. SPK</TableHead>
                  <TableHead className="text-zinc-600 font-medium text-xs">Pelanggan & Unit Kendaraan</TableHead>
                  <TableHead className="text-zinc-600 font-medium text-xs">Mitra Leasing</TableHead>
                  <TableHead className="text-zinc-600 font-medium text-xs">Pokok Dibiayai</TableHead>
                  <TableHead className="text-zinc-600 font-medium text-xs">Tenor</TableHead>
                  <TableHead className="text-zinc-600 font-medium text-xs">Cicilan / Bulan</TableHead>
                  <TableHead className="text-zinc-600 font-medium text-xs">Status</TableHead>
                  <TableHead className="text-zinc-600 font-medium text-xs">Catatan / No. PO</TableHead>
                  <TableHead className="text-zinc-600 font-medium text-xs text-right">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isFinancingLoading ? (
                  <TableRow>
                    <TableCell colSpan={9} className="p-8 text-center text-zinc-500 text-xs font-mono">
                      Memuat data aplikasi kredit leasing...
                    </TableCell>
                  </TableRow>
                ) : filteredApps.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={9} className="p-8 text-center text-zinc-500 text-xs">
                      Tidak ditemukan aplikasi pembiayaan yang sesuai kriteria.
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredApps.map((f: any) => {
                    const so = f.salesOrder;
                    return (
                      <TableRow key={f.id} className="hover:bg-zinc-50/50 transition-colors border-b border-zinc-100">
                        <TableCell className="font-mono font-bold text-zinc-900 text-xs select-text">
                          {so?.orderNumber || `#SO-${f.salesOrderId}`}
                        </TableCell>
                        <TableCell className="text-xs">
                          <span className="font-semibold block text-zinc-900 select-text">
                            {so?.customer?.fullName || '-'}
                          </span>
                          <span className="text-[11px] text-zinc-500 block">
                            {so?.vehicle?.variant?.model?.name} {so?.vehicle?.variant?.name}
                          </span>
                        </TableCell>
                        <TableCell className="text-xs font-semibold text-zinc-900">
                          {f.leasingProviderName}
                        </TableCell>
                        <TableCell className="text-xs font-mono font-bold text-zinc-900 select-text">
                          {formatRupiah(f.financedAmount)}
                        </TableCell>
                        <TableCell className="text-xs font-mono text-zinc-600 select-text">
                          {f.tenorMonths} Bulan
                        </TableCell>
                        <TableCell className="text-xs font-mono font-bold text-emerald-700 select-text">
                          {formatRupiah(f.estimatedMonthlyCost)}
                        </TableCell>
                        <TableCell className="text-xs">
                          {getStatusBadge(f.status)}
                        </TableCell>
                        <TableCell className="text-xs text-zinc-500 max-w-xs truncate select-text">
                          {f.approvalNotes || '-'}
                        </TableCell>
                        <TableCell className="text-xs text-right">
                          {isFinanceOrAdmin ? (
                            <div className="flex justify-end">
                              <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    className="h-8 w-8 p-0 rounded-lg hover:bg-zinc-100 text-zinc-600"
                                  >
                                    <span className="sr-only">Buka menu aksi leasing</span>
                                    <MoreHorizontal className="h-4 w-4" />
                                  </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end" className="w-48 rounded-[10px] p-1 shadow-md border-zinc-200/80 bg-white">
                                  <DropdownMenuItem
                                    onClick={() => setSelectedUpdateFinancing(f)}
                                    className="cursor-pointer text-xs rounded-md py-1.5"
                                  >
                                    <ArrowRightCircle className="w-3.5 h-3.5 mr-2 text-primary" />
                                    Perbarui Status Leasing
                                  </DropdownMenuItem>
                                </DropdownMenuContent>
                              </DropdownMenu>
                            </div>
                          ) : (
                            <span className="text-zinc-400 text-xs">-</span>
                          )}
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

      {/* Modal Dialogs */}
      <CreateFinancingModal
        isOpen={isCreateFinancingOpen}
        onClose={() => setIsCreateFinancingOpen(false)}
      />

      {selectedUpdateFinancing && (
        <UpdateFinancingStatusModal
          isOpen={!!selectedUpdateFinancing}
          onClose={() => setSelectedUpdateFinancing(null)}
          application={selectedUpdateFinancing}
        />
      )}
    </div>
  );
};

export default FinancingPage;
