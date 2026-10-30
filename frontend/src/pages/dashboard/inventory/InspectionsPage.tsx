import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { procurementApi } from '../../../services/api';
import { VehicleProcurementItem } from '../../../types/vehicle';
import { useAuth } from '../../../context/AuthContext';
import { InspectionModal } from './InspectionModal';
import { Input } from '../../../components/ui/input';
import { Button } from '../../../components/ui/button';
import { Badge } from '../../../components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../../components/ui/select';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '../../../components/ui/table';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '../../../components/ui/dropdown-menu';
import {
  Wrench,
  Search,
  CheckCircle2,
  Clock,
  AlertTriangle,
  ClipboardCheck,
  Truck,
  MoreHorizontal,
} from 'lucide-react';

export const InspectionsPage: React.FC = () => {
  const { role } = useAuth();

  const [search, setSearch] = useState('');
  const [gradeFilter, setGradeFilter] = useState('ALL');
  const [selectedItem, setSelectedItem] = useState<VehicleProcurementItem | null>(null);
  const [inspectionModalOpen, setInspectionModalOpen] = useState(false);

  // Fetch Procurements
  const { data: procurementsData, isLoading } = useQuery({
    queryKey: ['inspections-list', search, gradeFilter],
    queryFn: () => procurementApi.getProcurements({ limit: 100 }),
  });

  const allItems: VehicleProcurementItem[] = procurementsData?.data || [];

  // Filter items for inspection view
  const items = allItems.filter((item) => {
    const s = search.toLowerCase();
    const matchSearch =
      !search ||
      item.ticketNumber.toLowerCase().includes(s) ||
      item.vin.toLowerCase().includes(s) ||
      item.brandName.toLowerCase().includes(s) ||
      item.modelName.toLowerCase().includes(s);

    const matchGrade =
      gradeFilter === 'ALL' ||
      (gradeFilter === 'PENDING' && !item.latestInspectionGrade) ||
      item.latestInspectionGrade === gradeFilter;

    return matchSearch && matchGrade;
  });

  // Telemetry Counts
  const pendingCount = allItems.filter((i) => !i.latestInspectionGrade && i.stage !== 'REJECTED').length;
  const gradeACount = allItems.filter((i) => i.latestInspectionGrade === 'GRADE_A').length;
  const gradeBCount = allItems.filter((i) => i.latestInspectionGrade === 'GRADE_B').length;
  const repairNeededCount = allItems.filter((i) => i.latestInspectionGrade === 'GRADE_C' || i.latestInspectionGrade === 'GRADE_D').length;

  const handleOpenInspection = (item: VehicleProcurementItem) => {
    setSelectedItem(item);
    setInspectionModalOpen(true);
  };

  const getGradeBadge = (grade?: string | null) => {
    switch (grade) {
      case 'GRADE_A':
        return <Badge className="bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30 text-[10px] font-mono">GRADE A (Sempurna)</Badge>;
      case 'GRADE_B':
        return <Badge className="bg-blue-500/15 text-blue-600 dark:text-blue-400 border-blue-500/30 text-[10px] font-mono">GRADE B (Minor Baret)</Badge>;
      case 'GRADE_C':
        return <Badge className="bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30 text-[10px] font-mono">GRADE C (Perlu Rekondisi)</Badge>;
      case 'GRADE_D':
        return <Badge className="bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/30 text-[10px] font-mono">GRADE D (Mayor/Ditolak)</Badge>;
      default:
        return <Badge variant="outline" className="text-[10px] text-amber-600 font-mono">MENUNGGU CEK FISIK</Badge>;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-foreground flex items-center gap-2">
            <Wrench className="h-6 w-6 text-primary" />
            <span>Inspeksi Fisik Lapangan (150-Titik Checklist)</span>
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Ruang kerja orang lapangan: verifikasi ketokan nomor rangka/mesin, uji ketebalan cat bodi, kebersihan kolong bebas banjir, dan penetapan Grade unit.
          </p>
        </div>
      </div>

      {/* 4 Focused KPI Metric Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
        <div className="p-4 rounded-[16px] bg-card border border-border/70 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Menunggu Uji Fisik</span>
            <div className="h-8 w-8 rounded-[8px] bg-amber-500/10 text-amber-600 flex items-center justify-center">
              <Clock className="h-4 w-4" />
            </div>
          </div>
          <div className="text-2xl font-black font-mono text-foreground mt-2">{pendingCount}</div>
          <span className="text-[11px] text-amber-600 font-medium">Antrean di yard / bay inspeksi</span>
        </div>

        <div className="p-4 rounded-[16px] bg-card border border-border/70 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Grade A (Prima)</span>
            <div className="h-8 w-8 rounded-[8px] bg-emerald-500/10 text-emerald-600 flex items-center justify-center">
              <CheckCircle2 className="h-4 w-4" />
            </div>
          </div>
          <div className="text-2xl font-black font-mono text-foreground mt-2">{gradeACount}</div>
          <span className="text-[11px] text-emerald-600 font-medium">Siap tayang tanpa poles</span>
        </div>

        <div className="p-4 rounded-[16px] bg-card border border-border/70 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Grade B (Normal Wear)</span>
            <div className="h-8 w-8 rounded-[8px] bg-blue-500/10 text-blue-600 flex items-center justify-center">
              <ClipboardCheck className="h-4 w-4" />
            </div>
          </div>
          <div className="text-2xl font-black font-mono text-foreground mt-2">{gradeBCount}</div>
          <span className="text-[11px] text-muted-foreground">Baret halus pemakaian wajar</span>
        </div>

        <div className="p-4 rounded-[16px] bg-card border border-border/70 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Perlu Rekondisi</span>
            <div className="h-8 w-8 rounded-[8px] bg-rose-500/10 text-rose-600 flex items-center justify-center">
              <AlertTriangle className="h-4 w-4" />
            </div>
          </div>
          <div className="text-2xl font-black font-mono text-foreground mt-2">{repairNeededCount}</div>
          <span className="text-[11px] text-rose-600 font-medium">Grade C / D perlu perbaikan</span>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-card p-3.5 rounded-[14px] border border-border/70">
        <div className="flex flex-wrap items-center gap-2 flex-1">
          <div className="relative min-w-[200px] max-w-xs flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
            <Input
              placeholder="Cari nomor tiket, VIN, atau merk..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 h-9 text-xs rounded-[8px] bg-background border-border/70"
            />
          </div>

          <Select value={gradeFilter} onValueChange={setGradeFilter}>
            <SelectTrigger className="w-[180px] h-9 text-xs rounded-[8px] bg-background border-border/70">
              <SelectValue placeholder="Predikat Grade" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Semua Predikat</SelectItem>
              <SelectItem value="PENDING">Menunggu Cek Fisik</SelectItem>
              <SelectItem value="GRADE_A">Grade A (Sempurna)</SelectItem>
              <SelectItem value="GRADE_B">Grade B (Standar)</SelectItem>
              <SelectItem value="GRADE_C">Grade C (Perlu Poles)</SelectItem>
              <SelectItem value="GRADE_D">Grade D (Cacat Berat)</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Inspections Table */}
      <div className="bg-card rounded-[16px] border border-border/70 overflow-hidden shadow-xs">
        <Table>
          <TableHeader className="bg-muted/40">
            <TableRow>
              <TableHead className="w-14 text-xs font-semibold text-center">ID</TableHead>
              <TableHead className="min-w-[190px] text-xs font-semibold">Tiket & Mobil</TableHead>
              <TableHead className="min-w-[170px] text-xs font-semibold">Identitas VIN & Rangka</TableHead>
              <TableHead className="min-w-[140px] text-xs font-semibold whitespace-nowrap">Kedatangan Towing</TableHead>
              <TableHead className="min-w-[130px] text-xs font-semibold whitespace-nowrap">Odometer Aktual</TableHead>
              <TableHead className="min-w-[160px] text-xs font-semibold">Predikat Kelayakan Fisik</TableHead>
              <TableHead className="w-12 text-xs font-semibold text-center">Aksi</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-10 text-xs text-muted-foreground">
                  Memuat data antrean inspeksi fisik...
                </TableCell>
              </TableRow>
            ) : items.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-12 text-xs text-muted-foreground">
                  Tidak ada unit yang memerlukan uji fisik dengan filter ini.
                </TableCell>
              </TableRow>
            ) : (
              items.map((item) => (
                <TableRow key={item.id} className="hover:bg-muted/30">
                  <TableCell className="text-center font-mono text-xs font-bold text-muted-foreground">
                    #{item.id}
                  </TableCell>
                  <TableCell>
                    <div className="font-mono text-xs font-bold text-foreground">
                      {item.ticketNumber}
                    </div>
                    <div className="text-xs font-semibold text-foreground/90 mt-0.5">
                      {item.brandName} {item.modelName}
                    </div>
                    <div className="text-[11px] text-muted-foreground">
                      {item.variantName} • {item.color}
                    </div>
                  </TableCell>

                  <TableCell>
                    <div className="font-mono text-xs text-foreground">
                      VIN: {item.vin}
                    </div>
                    <div className="font-mono text-[11px] text-muted-foreground mt-0.5">
                      Mesin: {item.engineNumber}
                    </div>
                    {item.plateNumber && (
                      <Badge variant="outline" className="mt-1 text-[10px] font-mono rounded-[4px]">
                        {item.plateNumber}
                      </Badge>
                    )}
                  </TableCell>

                  <TableCell className="whitespace-nowrap">
                    <div className="text-xs font-medium text-foreground flex items-center gap-1.5">
                      <Truck className="h-3.5 w-3.5 text-muted-foreground" />
                      <span>{item.actualArrivalDate ? 'Sudah di Bay' : 'Estimasi Masuk'}</span>
                    </div>
                    <div className="text-[11px] text-muted-foreground mt-0.5 font-mono">
                      {item.scheduledArrivalDate ? new Date(item.scheduledArrivalDate).toLocaleDateString('id-ID') : '-'}
                    </div>
                  </TableCell>

                  <TableCell className="whitespace-nowrap">
                    <div className="font-mono text-xs font-semibold text-foreground">
                      {item.actualOdometer != null ? `${Number(item.actualOdometer).toLocaleString('id-ID')} KM` : `${Number(item.expectedOdometer || 0).toLocaleString('id-ID')} KM (Est)`}
                    </div>
                  </TableCell>

                  <TableCell>
                    {getGradeBadge(item.latestInspectionGrade)}
                  </TableCell>

                  <TableCell className="text-center w-12">
                    {(role === 'WORKSHOP_STAFF' || role === 'INVENTORY_STAFF' || role === 'ADMIN') && (
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 rounded-[8px] hover:bg-muted"
                            title="Menu Aksi"
                          >
                            <MoreHorizontal className="h-4 w-4 text-muted-foreground" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-52 rounded-[12px]">
                          <DropdownMenuItem
                            onClick={() => handleOpenInspection(item)}
                            className="text-xs cursor-pointer gap-2 py-2"
                          >
                            <ClipboardCheck className="h-4 w-4 text-primary" />
                            <span>{item.latestInspectionGrade ? 'Ubah Cek Fisik' : 'Cek Fisik 150-Titik'}</span>
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    )}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* Inspection Modal Dialog */}
      <InspectionModal
        open={inspectionModalOpen}
        onOpenChange={setInspectionModalOpen}
        procurement={selectedItem}
      />
    </div>
  );
};
export default InspectionsPage;
