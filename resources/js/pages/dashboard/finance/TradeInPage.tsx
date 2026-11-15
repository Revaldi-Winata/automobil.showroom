import React, { useState, useMemo } from 'react';
import { useAuth } from '../../../context/AuthContext';
import { useQuery } from '@tanstack/react-query';
import { tradeInApi } from '../../../services/api';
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
  DropdownMenuSeparator,
} from '../../../components/ui/dropdown-menu';
import {
  CheckCircle2,
  Clock,
  Search,
  Plus,
  Filter,
  Car,
  XCircle,
  Eye,
  ClipboardCheck,
  ExternalLink,
  MoreHorizontal,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { CreateTradeInModal } from '../../../components/finance/CreateTradeInModal';
import { ApproveTradeInModal } from '../../../components/finance/ApproveTradeInModal';
import { ViewTradeInDetailModal } from '../../../components/finance/ViewTradeInDetailModal';

export const TradeInPage: React.FC = () => {
  const { user } = useAuth();

  const [searchQuery, setSearchQuery] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');

  // Modal State
  const [isCreateTradeInOpen, setIsCreateTradeInOpen] = useState(false);
  const [selectedInspectTradeIn, setSelectedInspectTradeIn] = useState<any>(null);
  const [selectedApproveTradeIn, setSelectedApproveTradeIn] = useState<any>(null);
  const [selectedViewTradeIn, setSelectedViewTradeIn] = useState<any>(null);

  // Queries
  const {
    data: tradeInData,
    isLoading: isTradeInLoading,
  } = useQuery({
    queryKey: ['trade-in-list', statusFilter],
    queryFn: () =>
      tradeInApi.getAppraisals({
        status: statusFilter === 'ALL' ? undefined : statusFilter,
        limit: 100,
      }),
  });

  const rawTradeIns = useMemo(() => {
    if (Array.isArray(tradeInData?.data)) {
      return tradeInData.data;
    }
    return tradeInData?.data?.items || [];
  }, [tradeInData]);

  const filteredTradeIns = useMemo(() => {
    return rawTradeIns.filter((tr: any) => {
      const matchStatus = statusFilter === 'ALL' || tr.status === statusFilter;
      const q = searchQuery.toLowerCase().trim();
      const matchSearch =
        !q ||
        tr.vehicleBrand?.toLowerCase().includes(q) ||
        tr.vehicle_brand?.toLowerCase().includes(q) ||
        tr.vehicleModel?.toLowerCase().includes(q) ||
        tr.vehicle_model?.toLowerCase().includes(q) ||
        tr.licensePlate?.toLowerCase().includes(q) ||
        tr.license_plate?.toLowerCase().includes(q) ||
        tr.salesOrder?.orderNumber?.toLowerCase().includes(q) ||
        tr.salesOrder?.customer?.fullName?.toLowerCase().includes(q);
      return matchStatus && matchSearch;
    });
  }, [rawTradeIns, statusFilter, searchQuery]);

  const stats = useMemo(() => {
    const total = rawTradeIns.length;
    const pendingInspection = rawTradeIns.filter((tr: any) => tr.status === 'PENDING_INSPECTION').length;
    const pendingApproval = rawTradeIns.filter((tr: any) => tr.status === 'APPRAISED').length;
    const accepted = rawTradeIns.filter((tr: any) => tr.status === 'ACCEPTED').length;
    const rejected = rawTradeIns.filter((tr: any) => tr.status === 'REJECTED' || tr.status === 'CANCELLED').length;
    return { total, pendingInspection, pendingApproval, accepted, rejected };
  }, [rawTradeIns]);

  const isInspectorOrManager =
    user?.role === 'ADMIN' ||
    user?.role === 'MANAGEMENT' ||
    user?.role === 'INVENTORY_STAFF' ||
    user?.role === 'SALES';

  const isManagerOrAdmin =
    user?.role === 'ADMIN' ||
    user?.role === 'MANAGEMENT';

  const formatRupiah = (val?: number | string | null) =>
    `Rp ${(Number(val) || 0).toLocaleString('id-ID')}`;

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'ACCEPTED':
        return (
          <Badge variant="outline" className="bg-emerald-50 text-emerald-700 border-emerald-200 text-xs font-medium select-text">
            ACCEPTED
          </Badge>
        );
      case 'APPRAISED':
        return (
          <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200 text-xs font-medium select-text">
            APPRAISED
          </Badge>
        );
      case 'PENDING_INSPECTION':
        return (
          <Badge variant="outline" className="bg-amber-50 text-amber-700 border-amber-200 text-xs font-medium select-text">
            INSPEKSI
          </Badge>
        );
      case 'REJECTED':
      case 'CANCELLED':
        return (
          <Badge variant="outline" className="bg-rose-50 text-rose-700 border-rose-200 text-xs font-medium select-text">
            {status}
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
      {/* 1. Header & Quick Actions */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl md:text-2xl font-heading font-bold tracking-tight text-zinc-900">
            Tukar Tambah (Trade-In)
          </h1>
          <p className="text-xs text-zinc-500 mt-1 max-w-2xl leading-relaxed">
            Meja kerja inspeksi & valuasi nilai mobil lama (Trade-in Appraisal) konsumen sebagai pengurang tagihan uang muka SPK dealer PT AutoMobil.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Button
            onClick={() => {
              setSelectedInspectTradeIn(null);
              setIsCreateTradeInOpen(true);
            }}
            className="rounded-lg h-9 px-3.5 text-xs font-semibold gap-1.5 bg-zinc-900 text-white hover:bg-zinc-800 shadow-xs"
          >
            <Plus className="h-4 w-4" />
            <span>Input Appraisal Baru</span>
          </Button>
        </div>
      </div>

      {/* 2. KPI Telemetry Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3.5">
        <Card className="rounded-[14px] bg-white border border-zinc-200/80 shadow-xs">
          <CardContent className="p-4">
            <div className="flex items-center justify-between text-zinc-500">
              <span className="text-[11px] font-medium uppercase tracking-wider">Total Taksiran</span>
              <Car className="h-4 w-4 text-zinc-400" />
            </div>
            <div className="text-2xl font-heading font-bold font-mono tracking-tight text-zinc-900 mt-2 select-text">
              {stats.total} Unit
            </div>
            <p className="text-[11px] text-zinc-500 mt-0.5">Seluruh berkas masuk</p>
          </CardContent>
        </Card>

        <Card className="rounded-[14px] bg-white border border-zinc-200/80 shadow-xs">
          <CardContent className="p-4">
            <div className="flex items-center justify-between text-zinc-500">
              <span className="text-[11px] font-medium uppercase tracking-wider">Cek Lapangan</span>
              <Clock className="h-4 w-4 text-blue-600" />
            </div>
            <div className="text-2xl font-heading font-bold font-mono tracking-tight text-blue-700 mt-2 select-text">
              {stats.pendingInspection}
            </div>
            <p className="text-[11px] text-zinc-500 mt-0.5">Menunggu jadwal cek</p>
          </CardContent>
        </Card>

        <Card className="rounded-[14px] bg-white border border-zinc-200/80 shadow-xs">
          <CardContent className="p-4">
            <div className="flex items-center justify-between text-zinc-500">
              <span className="text-[11px] font-medium uppercase tracking-wider">Persetujuan Manajer</span>
              <Clock className="h-4 w-4 text-amber-600" />
            </div>
            <div className="text-2xl font-heading font-bold font-mono tracking-tight text-amber-700 mt-2 select-text">
              {stats.pendingApproval}
            </div>
            <p className="text-[11px] text-zinc-500 mt-0.5">Nilai taksiran diajukan</p>
          </CardContent>
        </Card>

        <Card className="rounded-[14px] bg-white border border-zinc-200/80 shadow-xs">
          <CardContent className="p-4">
            <div className="flex items-center justify-between text-zinc-500">
              <span className="text-[11px] font-medium uppercase tracking-wider">Disetujui Masuk</span>
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            </div>
            <div className="text-2xl font-heading font-bold font-mono tracking-tight text-emerald-700 mt-2 select-text">
              {stats.accepted}
            </div>
            <p className="text-[11px] text-zinc-500 mt-0.5">Deal & jadi stok unit</p>
          </CardContent>
        </Card>

        <Card className="rounded-[14px] bg-white border border-zinc-200/80 shadow-xs col-span-2 md:col-span-1">
          <CardContent className="p-4">
            <div className="flex items-center justify-between text-zinc-500">
              <span className="text-[11px] font-medium uppercase tracking-wider">Ditolak / Batal</span>
              <XCircle className="h-4 w-4 text-zinc-400" />
            </div>
            <div className="text-2xl font-heading font-bold font-mono tracking-tight text-zinc-600 mt-2 select-text">
              {stats.rejected}
            </div>
            <p className="text-[11px] text-zinc-500 mt-0.5">Tidak tercapai kesepakatan</p>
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
                placeholder="Cari brand, model mobil lama, plat nomor, nomor SPK, nama pelanggan..."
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
                    <SelectValue placeholder="Pilih Status Trade-In" />
                  </div>
                </SelectTrigger>
                <SelectContent className="rounded-lg">
                  <SelectItem value="ALL" className="text-xs">Semua Status</SelectItem>
                  <SelectItem value="PENDING_INSPECTION" className="text-xs">Menunggu Inspeksi (Pending)</SelectItem>
                  <SelectItem value="APPRAISED" className="text-xs">Sudah Ditaksir (Appraised)</SelectItem>
                  <SelectItem value="ACCEPTED" className="text-xs">Disetujui Deal (Accepted)</SelectItem>
                  <SelectItem value="REJECTED" className="text-xs">Ditolak Konsumen (Rejected)</SelectItem>
                  <SelectItem value="CANCELLED" className="text-xs">Dibatalkan (Cancelled)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 4. Trade-In Data Table */}
      <Card className="rounded-[14px] bg-white border border-zinc-200/80 shadow-xs overflow-hidden">
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader className="bg-zinc-50/75">
                <TableRow className="border-b border-zinc-200">
                  <TableHead className="text-zinc-600 font-medium text-xs">No. SPK</TableHead>
                  <TableHead className="text-zinc-600 font-medium text-xs">Pelanggan</TableHead>
                  <TableHead className="text-zinc-600 font-medium text-xs">Unit Mobil Lama</TableHead>
                  <TableHead className="text-zinc-600 font-medium text-xs">Tahun & Odometer</TableHead>
                  <TableHead className="text-zinc-600 font-medium text-xs">No. Polisi</TableHead>
                  <TableHead className="text-zinc-600 font-medium text-xs">Nilai Taksiran</TableHead>
                  <TableHead className="text-zinc-600 font-medium text-xs">Status</TableHead>
                  <TableHead className="text-zinc-600 font-medium text-xs">Tiket Modul 01</TableHead>
                  <TableHead className="text-zinc-600 font-medium text-xs text-right">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isTradeInLoading ? (
                  <TableRow>
                    <TableCell colSpan={9} className="p-8 text-center text-zinc-500 text-xs font-mono">
                      Memuat data taksiran tukar tambah...
                    </TableCell>
                  </TableRow>
                ) : filteredTradeIns.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={9} className="p-8 text-center text-zinc-500 text-xs">
                      Tidak ditemukan data taksiran tukar tambah yang sesuai kriteria.
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredTradeIns.map((tr: any) => {
                    const so = tr.salesOrder;
                    const inbound = tr.inboundProcurement;
                    return (
                      <TableRow key={tr.id} className="hover:bg-zinc-50/50 transition-colors border-b border-zinc-100">
                        <TableCell className="font-mono font-bold text-zinc-900 text-xs select-text">
                          {so?.orderNumber || '-'}
                        </TableCell>
                        <TableCell className="text-xs font-semibold text-zinc-900 select-text">
                          {so?.customer?.fullName || '-'}
                        </TableCell>
                        <TableCell className="text-xs">
                          <span className="font-semibold text-zinc-900 block select-text">
                            {tr.vehicleBrand || tr.vehicle_brand} {tr.vehicleModel || tr.vehicle_model}
                          </span>
                          <span className="text-[11px] text-zinc-500 block">
                            Kondisi: {tr.overallCondition || tr.overall_condition || '-'}
                          </span>
                        </TableCell>
                        <TableCell className="text-xs font-mono text-zinc-600 select-text">
                          {tr.manufactureYear || tr.manufacture_year} &bull;{' '}
                          {Number(tr.odometerReading || tr.odometer_reading).toLocaleString('id-ID')} KM
                        </TableCell>
                        <TableCell className="text-xs font-mono font-bold text-zinc-900 select-text">
                          {tr.licensePlate || tr.license_plate}
                        </TableCell>
                        <TableCell className="text-xs font-mono font-bold text-emerald-700 select-text">
                          {formatRupiah(tr.appraisedValue || tr.appraised_value)}
                        </TableCell>
                        <TableCell className="text-xs">
                          {getStatusBadge(tr.status)}
                        </TableCell>
                        <TableCell className="text-xs">
                          {inbound ? (
                            <Link
                              to="/dashboard/inventory/procurement"
                              className="inline-flex items-center gap-1 font-mono text-[11px] text-blue-700 font-semibold hover:underline select-text"
                            >
                              <span>{inbound.ticket_number}</span>
                              <ExternalLink className="h-3 w-3" />
                            </Link>
                          ) : (
                            <span className="text-zinc-400 text-xs">-</span>
                          )}
                        </TableCell>
                        <TableCell className="text-xs text-right">
                          <div className="flex justify-end">
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="h-8 w-8 p-0 rounded-lg hover:bg-zinc-100 text-zinc-600"
                                >
                                  <span className="sr-only">Buka menu aksi appraisal</span>
                                  <MoreHorizontal className="h-4 w-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end" className="w-56 rounded-[10px] p-1 shadow-md border-zinc-200/80 bg-white">
                                <DropdownMenuItem
                                  onClick={() => setSelectedViewTradeIn(tr)}
                                  className="cursor-pointer text-xs rounded-md py-1.5"
                                >
                                  <Eye className="w-3.5 h-3.5 mr-2 text-zinc-600" />
                                  Lihat Detail Appraisal
                                </DropdownMenuItem>

                                {tr.status === 'PENDING_INSPECTION' && isInspectorOrManager && (
                                  <>
                                    <DropdownMenuSeparator className="my-1 border-zinc-100" />
                                    <DropdownMenuItem
                                      onClick={() => {
                                        setSelectedInspectTradeIn(tr);
                                        setIsCreateTradeInOpen(true);
                                      }}
                                      className="cursor-pointer text-xs rounded-md py-1.5 text-blue-700 font-medium"
                                    >
                                      <ClipboardCheck className="w-3.5 h-3.5 mr-2 text-blue-600" />
                                      Isi Hasil Cek Lapangan
                                    </DropdownMenuItem>
                                  </>
                                )}

                                {tr.status === 'APPRAISED' && isManagerOrAdmin && (
                                  <>
                                    <DropdownMenuSeparator className="my-1 border-zinc-100" />
                                    <DropdownMenuItem
                                      onClick={() => setSelectedApproveTradeIn(tr)}
                                      className="cursor-pointer text-xs rounded-md py-1.5 text-emerald-700 font-medium"
                                    >
                                      <CheckCircle2 className="w-3.5 h-3.5 mr-2 text-emerald-600" />
                                      Persetujuan Nilai Taksiran
                                    </DropdownMenuItem>
                                  </>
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
          </div>
        </CardContent>
      </Card>

      {/* Modal Dialogs */}
      <CreateTradeInModal
        isOpen={isCreateTradeInOpen}
        onClose={() => {
          setIsCreateTradeInOpen(false);
          setSelectedInspectTradeIn(null);
        }}
        initialTradeIn={selectedInspectTradeIn}
      />

      {selectedApproveTradeIn && (
        <ApproveTradeInModal
          isOpen={!!selectedApproveTradeIn}
          onClose={() => setSelectedApproveTradeIn(null)}
          tradeIn={selectedApproveTradeIn}
        />
      )}

      {selectedViewTradeIn && (
        <ViewTradeInDetailModal
          isOpen={!!selectedViewTradeIn}
          onClose={() => setSelectedViewTradeIn(null)}
          tradeIn={selectedViewTradeIn}
        />
      )}
    </div>
  );
};

export default TradeInPage;
