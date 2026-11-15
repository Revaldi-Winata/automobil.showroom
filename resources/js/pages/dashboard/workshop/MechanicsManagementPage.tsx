import React, { useState } from 'react';
import { format } from 'date-fns';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { mechanicApi } from '../../../services/api';
import { useToast } from '../../../context/ToastContext';
import {
  MechanicItem,
  CreateMechanicPayload,
  MechanicStatus,
  MechanicEvaluationItem,
} from '../../../types/workshop';
import { Button } from '../../../components/ui/button';
import { Input } from '../../../components/ui/input';
import { Badge } from '../../../components/ui/badge';
import { DatePicker } from '../../../components/ui/date-picker';
import { Card } from '../../../components/ui/card';
import { Label } from '../../../components/ui/label';
import { Avatar, AvatarFallback } from '../../../components/ui/avatar';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '../../../components/ui/tabs';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../../components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../../../components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '../../../components/ui/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '../../../components/ui/dropdown-menu';
import { Textarea } from '../../../components/ui/textarea';
import {
  Users,
  Plus,
  Search,
  Edit2,
  Award,
  ShieldAlert,
  History,
  MoreHorizontal,
  CheckCircle2,
  AlertTriangle,
  SlidersHorizontal,
  UserX,
} from 'lucide-react';

const SPECIALIZATIONS = [
  'Servis Berkala & Tune Up',
  'Master Engine & Transmisi',
  'Sistem Rem & Kaki-kaki',
  'Kelistrikan & AC Mobil',
  'Diagnosa Scanner OBD-II',
];

const STATUS_META: Record<
  MechanicStatus,
  { label: string; dotClass: string; pillClass: string }
> = {
  AVAILABLE: {
    label: 'Tersedia',
    dotClass: 'bg-emerald-500',
    pillClass: 'border-emerald-200 bg-emerald-50 text-emerald-700',
  },
  ON_DUTY: {
    label: 'Sedang Bertugas',
    dotClass: 'bg-blue-500',
    pillClass: 'border-blue-200 bg-blue-50 text-blue-700',
  },
  OFF: {
    label: 'Libur / Cuti',
    dotClass: 'bg-neutral-400',
    pillClass: 'border-neutral-200 bg-neutral-100 text-neutral-700',
  },
  INACTIVE: {
    label: 'Nonaktif',
    dotClass: 'bg-rose-500',
    pillClass: 'border-rose-200 bg-rose-50 text-rose-700',
  },
};

export const MechanicsManagementPage: React.FC = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');

  // Dialog states
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [detailTab, setDetailTab] = useState<'CONFIG' | 'KPI_HISTORY'>('CONFIG');
  const [isEvalModalOpen, setIsEvalModalOpen] = useState(false);

  const [selectedMechanic, setSelectedMechanic] = useState<MechanicItem | null>(null);

  // Master Data form states (Create & Detail/Config)
  const [formData, setFormData] = useState<CreateMechanicPayload>({
    name: '',
    code: '',
    phone: '',
    specialization: SPECIALIZATIONS[0],
    status: 'AVAILABLE',
    notes: '',
  });

  // Evaluation form state
  const [evalType, setEvalType] = useState<
    'KPI_JOB_COMPLETION' | 'COMMENDATION' | 'DISCIPLINARY_INFRACTION' | 'CHEATING_FRAUD'
  >('DISCIPLINARY_INFRACTION');
  const [evalPointsDelta, setEvalPointsDelta] = useState<number>(-15);
  const [evalTitle, setEvalTitle] = useState('');
  const [evalDescription, setEvalDescription] = useState('');
  const [evalIncidentDate, setEvalIncidentDate] = useState(
    new Date().toISOString().split('T')[0]
  );

  const { data: mechanicsRes, isLoading } = useQuery({
    queryKey: ['mechanics-list', search, statusFilter],
    queryFn: () =>
      mechanicApi.getMechanics({
        search: search || undefined,
        status: statusFilter === 'ALL' ? undefined : statusFilter,
      }),
  });

  const { data: evaluationsRes, isLoading: isEvalLoading } = useQuery({
    queryKey: ['mechanic-evaluations', selectedMechanic?.id],
    queryFn: () => mechanicApi.getEvaluations(selectedMechanic!.id),
    enabled: !!selectedMechanic && isDetailOpen && detailTab === 'KPI_HISTORY',
  });

  const mechanicsList: MechanicItem[] = Array.isArray(mechanicsRes?.data) ? mechanicsRes.data : [];
  const evaluationsList: MechanicEvaluationItem[] = Array.isArray(evaluationsRes?.data)
    ? evaluationsRes.data
    : [];

  const invalidateMechanics = () => {
    queryClient.invalidateQueries({ queryKey: ['mechanics-list'] });
    queryClient.invalidateQueries({ queryKey: ['workshop-mechanics-list'] });
    queryClient.invalidateQueries({ queryKey: ['mechanics-select-list'] });
    queryClient.invalidateQueries({ queryKey: ['mechanic-evaluations'] });
  };

  const createMutation = useMutation({
    mutationFn: (payload: CreateMechanicPayload) => mechanicApi.createMechanic(payload),
    onSuccess: () => {
      invalidateMechanics();
      setIsCreateOpen(false);
      resetForm();
      toast.success('Teknisi mekanik baru berhasil ditambahkan.', 'Data Tersimpan');
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Gagal menambah teknisi mekanik.', 'Gagal');
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: any }) =>
      mechanicApi.updateMechanic(id, payload),
    onSuccess: () => {
      invalidateMechanics();
      setIsDetailOpen(false);
      setSelectedMechanic(null);
      toast.success('Profil & konfigurasi mekanik berhasil diperbarui.', 'Konfigurasi Disimpan');
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Gagal memperbarui data mekanik.', 'Gagal');
    },
  });

  const quickStatusMutation = useMutation({
    mutationFn: ({ id, status }: { id: number; status: MechanicStatus }) =>
      mechanicApi.updateMechanic(id, { status }),
    onSuccess: () => {
      invalidateMechanics();
      toast.success('Status shift mekanik diperbarui.', 'Status Shift');
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Gagal memperbarui status mekanik.', 'Gagal');
    },
  });

  const addEvaluationMutation = useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: any }) =>
      mechanicApi.addEvaluation(id, payload),
    onSuccess: () => {
      invalidateMechanics();
      setIsEvalModalOpen(false);
      resetEvalForm();
      toast.success('Evaluasi & penyesuaian poin KPI tersimpan.', 'Evaluasi Tersimpan');
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Gagal menyimpan evaluasi.', 'Gagal');
    },
  });

  const resetForm = () => {
    setFormData({
      name: '',
      code: '',
      phone: '',
      specialization: SPECIALIZATIONS[0],
      status: 'AVAILABLE',
      notes: '',
    });
  };

  const resetEvalForm = () => {
    setEvalType('DISCIPLINARY_INFRACTION');
    setEvalPointsDelta(-15);
    setEvalTitle('');
    setEvalDescription('');
    setEvalIncidentDate(new Date().toISOString().split('T')[0]);
  };

  const openMechanicDetail = (mech: MechanicItem, tab: 'CONFIG' | 'KPI_HISTORY' = 'CONFIG') => {
    setSelectedMechanic(mech);
    setFormData({
      name: mech.name,
      code: mech.code,
      phone: mech.phone || '',
      specialization: mech.specialization,
      status: mech.status,
      notes: mech.notes || '',
    });
    setDetailTab(tab);
    setIsDetailOpen(true);
  };

  const openEvaluationModal = (mech: MechanicItem) => {
    setSelectedMechanic(mech);
    resetEvalForm();
    setIsEvalModalOpen(true);
  };

  const handleEvalSubmit = () => {
    if (!selectedMechanic || !evalTitle.trim()) {
      toast.error('Mohon isi judul evaluasi atau catatan.', 'Form Belum Lengkap');
      return;
    }

    addEvaluationMutation.mutate({
      id: selectedMechanic.id,
      payload: {
        type: evalType,
        pointsDelta: Number(evalPointsDelta),
        title: evalTitle,
        description: evalDescription || '-',
        incidentDate: evalIncidentDate,
      },
    });
  };

  const filterOptions = [
    { key: 'ALL', label: 'Semua' },
    { key: 'AVAILABLE', label: 'Tersedia' },
    { key: 'ON_DUTY', label: 'Sedang Bertugas' },
    { key: 'OFF', label: 'Libur / Cuti' },
    { key: 'INACTIVE', label: 'Nonaktif' },
  ];

  const availableCount = mechanicsList.filter((m) => m.status === 'AVAILABLE').length;
  const onDutyCount = mechanicsList.filter((m) => m.status === 'ON_DUTY').length;
  const totalKpi = mechanicsList.reduce((acc, m) => acc + (m.kpi_points || 0), 0);

  return (
    <div className="workshop-modular-ui space-y-5 font-sans">
      {/* Header Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <h1 className="ws-title font-bold tracking-tight text-foreground">
            Master Data Mekanik
          </h1>
          <p className="ws-subtitle text-muted-foreground mt-0.5">
            Pusat data profil teknisi, konfigurasi status shift kerja, dan riwayat poin KPI.
          </p>
        </div>

        <Button
          onClick={() => {
            resetForm();
            setIsCreateOpen(true);
          }}
          size="sm"
          className="rounded-[10px] text-xs font-semibold h-9 bg-primary hover:bg-primary/90 text-primary-foreground shadow-xs"
        >
          <Plus className="w-4 h-4 mr-1.5" />
          Tambah Mekanik
        </Button>
      </div>

      {/* Ringkasan Singkat */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <Card className="rounded-[14px] bg-card border-border/80 p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Total Teknisi</span>
            <Users className="h-4 w-4 text-muted-foreground" />
          </div>
          <div className="ws-metric font-bold tracking-tight mt-1.5 text-foreground font-mono">
            {mechanicsList.length}
          </div>
          <div className="ws-caption text-muted-foreground mt-1">
            {availableCount} tersedia • {onDutyCount} bertugas
          </div>
        </Card>

        <Card className="rounded-[14px] bg-card border-border/80 p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="ws-caption font-medium text-muted-foreground">Total SPK Diselesaikan</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          </div>
          <div className="ws-metric font-bold tracking-tight mt-1.5 text-foreground font-mono">
            {mechanicsList.reduce((acc, m) => acc + (m.completed_jobs_count || 0), 0)}
          </div>
          <div className="ws-caption text-muted-foreground mt-1">
            Akumulasi seluruh teknisi aktif
          </div>
        </Card>

        <Card className="rounded-[14px] bg-card border-border/80 p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="ws-caption font-medium text-muted-foreground">Akumulasi Poin KPI</span>
            <Award className="h-4 w-4 text-amber-500" />
          </div>
          <div className="ws-metric font-bold tracking-tight mt-1.5 text-foreground font-mono">
            {totalKpi}
          </div>
          <div className="ws-caption text-muted-foreground mt-1">
            +15 poin per SPK selesai
          </div>
        </Card>
      </div>

      {/* Filter & Search Bar */}
      <div className="rounded-[14px] bg-card border border-border/80 p-3 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Cari nama, kode, atau spesialisasi..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 h-9 rounded-[8px] text-xs"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto">
          {filterOptions.map((opt) => (
            <Button
              key={opt.key}
              variant={statusFilter === opt.key ? 'secondary' : 'ghost'}
              size="sm"
              onClick={() => setStatusFilter(opt.key)}
              className="h-8 px-3 rounded-[8px] text-xs font-medium shrink-0"
            >
              {opt.label}
            </Button>
          ))}
        </div>
      </div>

      {/* Master Data Table */}
      <Card className="border-border/80 rounded-[14px] overflow-hidden shadow-xs">
        {isLoading ? (
          <div className="py-14 text-center text-xs text-muted-foreground">
            Memuat master data mekanik...
          </div>
        ) : mechanicsList.length === 0 ? (
          <div className="p-12 text-center space-y-2">
            <Users className="w-10 h-10 text-muted-foreground/40 mx-auto" />
            <div className="text-sm font-semibold text-foreground">Belum Ada Data Mekanik</div>
            <p className="text-xs text-muted-foreground max-w-sm mx-auto">
              Tambahkan teknisi mekanik atau ubah filter pencarian untuk melihat daftar teknisi.
            </p>
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-28">Kode</TableHead>
                <TableHead>Nama Teknisi & Kontak</TableHead>
                <TableHead>Spesialisasi</TableHead>
                <TableHead className="w-48">Konfigurasi Shift</TableHead>
                <TableHead className="w-28 text-center">SPK Selesai</TableHead>
                <TableHead className="w-28 text-center">Poin KPI</TableHead>
                <TableHead className="text-right w-16">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {mechanicsList.map((mech) => {
                const statusMeta = STATUS_META[mech.status] || STATUS_META.AVAILABLE;
                return (
                  <TableRow
                    key={mech.id}
                    onClick={() => navigate(`/dashboard/workshop/mechanics/${mech.id}`)}
                    className="cursor-pointer hover:bg-muted/40 transition-colors"
                  >
                    <TableCell>
                      <span className="font-mono font-semibold text-xs bg-muted px-2 py-1 rounded-[6px] text-foreground">
                        {mech.code}
                      </span>
                    </TableCell>

                    <TableCell>
                      <div className="flex items-center gap-3">
                        <Avatar className="w-8 h-8 rounded-[8px]">
                          <AvatarFallback className="bg-primary/10 text-primary font-bold text-xs">
                            {mech.name.substring(0, 2).toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <div className="font-semibold text-xs text-foreground">{mech.name}</div>
                          <div className="text-[11px] text-muted-foreground font-mono">
                            {mech.phone || 'Tanpa nomor HP'}
                          </div>
                        </div>
                      </div>
                    </TableCell>

                    <TableCell>
                      <span className="text-xs font-medium text-foreground">
                        {mech.specialization}
                      </span>
                    </TableCell>

                    <TableCell onClick={(e) => e.stopPropagation()}>
                      <Select
                        value={mech.status}
                        onValueChange={(val) =>
                          quickStatusMutation.mutate({
                            id: mech.id,
                            status: val as MechanicStatus,
                          })
                        }
                        disabled={quickStatusMutation.isPending}
                      >
                        <SelectTrigger className={`h-7 w-36 px-2 text-[11px] font-semibold rounded-md ${statusMeta.pillClass}`}>
                          <div className="flex items-center gap-1.5">
                            <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${statusMeta.dotClass}`} />
                            <SelectValue />
                          </div>
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="AVAILABLE">Tersedia</SelectItem>
                          <SelectItem value="ON_DUTY">Sedang Bertugas</SelectItem>
                          <SelectItem value="OFF">Libur / Cuti</SelectItem>
                          <SelectItem value="INACTIVE">Nonaktif</SelectItem>
                        </SelectContent>
                      </Select>
                    </TableCell>

                    <TableCell className="text-center font-mono text-xs font-bold text-foreground">
                      {mech.completed_jobs_count || 0}
                    </TableCell>

                    <TableCell className="text-center">
                      <Badge
                        variant="outline"
                        className="bg-amber-50 text-amber-800 border-amber-200 font-mono font-bold text-[11px] px-2 py-0.5"
                      >
                        <Award className="w-3 h-3 mr-1 text-amber-500" />
                        {mech.kpi_points || 0}
                      </Badge>
                    </TableCell>

                    <TableCell className="text-right" onClick={(e) => e.stopPropagation()}>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-7 w-7 p-0 rounded-md text-muted-foreground hover:text-foreground"
                          >
                            <MoreHorizontal className="w-4 h-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem
                            onClick={() => navigate(`/dashboard/workshop/mechanics/${mech.id}`)}
                          >
                            <SlidersHorizontal className="w-3.5 h-3.5 mr-2 text-primary" />
                            Detail, KPI & Konfigurasi
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() => openEvaluationModal(mech)}
                            className="text-amber-700 focus:text-amber-700"
                          >
                            <ShieldAlert className="w-3.5 h-3.5 mr-2 text-amber-600" />
                            Catat Evaluasi / Sanksi
                          </DropdownMenuItem>
                          {mech.status !== 'INACTIVE' && (
                            <>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem
                                onClick={() =>
                                  quickStatusMutation.mutate({ id: mech.id, status: 'INACTIVE' })
                                }
                                className="text-rose-600 focus:text-rose-600"
                              >
                                <UserX className="w-3.5 h-3.5 mr-2" />
                                Nonaktifkan Teknisi
                              </DropdownMenuItem>
                            </>
                          )}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </Card>

      {/* MODAL 1: Tambah Mekanik Baru */}
      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent className="max-w-md rounded-[14px] p-5 font-sans">
          <DialogHeader className="pb-2 border-b border-border/70 text-left">
            <DialogTitle className="text-base font-bold">Tambah Teknisi Mekanik</DialogTitle>
            <DialogDescription className="text-xs">
              Daftarkan teknisi baru ke master data bengkel AutoMobil.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 py-1 text-xs">
            <div>
              <Label className="text-xs font-semibold block mb-1">Nama Lengkap *</Label>
              <Input
                placeholder="cth: Bambang Sudrajat"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="h-9 text-xs rounded-[8px]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs font-semibold block mb-1">Kode (Opsional)</Label>
                <Input
                  placeholder="MCH-005"
                  value={formData.code}
                  onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                  className="h-9 text-xs rounded-[8px] font-mono"
                />
              </div>
              <div>
                <Label className="text-xs font-semibold block mb-1">No. HP / WhatsApp</Label>
                <Input
                  placeholder="081234567890"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  className="h-9 text-xs rounded-[8px] font-mono"
                />
              </div>
            </div>

            <div>
              <Label className="text-xs font-semibold block mb-1">Spesialisasi *</Label>
              <Select
                value={formData.specialization}
                onValueChange={(val) => setFormData({ ...formData, specialization: val })}
              >
                <SelectTrigger className="h-9 text-xs rounded-[8px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {SPECIALIZATIONS.map((spec) => (
                    <SelectItem key={spec} value={spec} className="text-xs">
                      {spec}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label className="text-xs font-semibold block mb-1">Catatan Sertifikasi</Label>
              <Input
                placeholder="cth: Teknisi Senior Level 3"
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                className="h-9 text-xs rounded-[8px]"
              />
            </div>
          </div>

          <DialogFooter className="pt-2 border-t border-border/70 gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => setIsCreateOpen(false)}>
              Batal
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={!formData.name || createMutation.isPending}
              onClick={() => createMutation.mutate(formData)}
              className="font-semibold"
            >
              {createMutation.isPending ? 'Menyimpan...' : 'Simpan Teknisi'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* MODAL 2: Detail, Konfigurasi & Riwayat KPI Mekanik */}
      <Dialog open={isDetailOpen} onOpenChange={setIsDetailOpen}>
        <DialogContent className="max-w-xl max-h-[85vh] overflow-y-auto rounded-[14px] p-5 font-sans">
          <DialogHeader className="pb-3 border-b border-border/70 text-left">
            <div className="flex items-center justify-between gap-2">
              <div>
                <DialogTitle className="text-base font-bold flex items-center gap-2">
                  <Edit2 className="w-4 h-4 text-primary" />
                  {selectedMechanic?.name}
                </DialogTitle>
                <DialogDescription className="text-xs font-mono mt-0.5">
                  {selectedMechanic?.code} • {selectedMechanic?.completed_jobs_count || 0} SPK Selesai • {selectedMechanic?.kpi_points || 0} Poin KPI
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          <Tabs value={detailTab} onValueChange={(v) => setDetailTab(v as 'CONFIG' | 'KPI_HISTORY')} className="pt-1">
            <TabsList className="grid grid-cols-2 h-9 bg-muted/60 rounded-[8px] p-1">
              <TabsTrigger value="CONFIG" className="text-xs rounded-[6px]">
                Profil & Konfigurasi Shift
              </TabsTrigger>
              <TabsTrigger value="KPI_HISTORY" className="text-xs rounded-[6px]">
                Riwayat KPI & Evaluasi
              </TabsTrigger>
            </TabsList>

            <TabsContent value="CONFIG" className="space-y-3 pt-3 text-xs">
              <div>
                <Label className="text-xs font-semibold block mb-1">Nama Lengkap *</Label>
                <Input
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="h-9 text-xs rounded-[8px]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label className="text-xs font-semibold block mb-1">Kode Teknisi</Label>
                  <Input
                    value={formData.code}
                    onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                    className="h-9 text-xs rounded-[8px] font-mono"
                  />
                </div>
                <div>
                  <Label className="text-xs font-semibold block mb-1">No. HP / WhatsApp</Label>
                  <Input
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className="h-9 text-xs rounded-[8px] font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label className="text-xs font-semibold block mb-1">Spesialisasi *</Label>
                  <Select
                    value={formData.specialization}
                    onValueChange={(val) => setFormData({ ...formData, specialization: val })}
                  >
                    <SelectTrigger className="h-9 text-xs rounded-[8px]">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {SPECIALIZATIONS.map((spec) => (
                        <SelectItem key={spec} value={spec} className="text-xs">
                          {spec}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label className="text-xs font-semibold block mb-1">Status Shift Kerja</Label>
                  <Select
                    value={formData.status}
                    onValueChange={(val) =>
                      setFormData({ ...formData, status: val as MechanicStatus })
                    }
                  >
                    <SelectTrigger className="h-9 text-xs rounded-[8px]">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="AVAILABLE" className="text-xs">Tersedia</SelectItem>
                      <SelectItem value="ON_DUTY" className="text-xs">Sedang Bertugas</SelectItem>
                      <SelectItem value="OFF" className="text-xs">Libur / Cuti</SelectItem>
                      <SelectItem value="INACTIVE" className="text-xs">Nonaktif</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div>
                <Label className="text-xs font-semibold block mb-1">Catatan Sertifikasi / Keterangan</Label>
                <Input
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  className="h-9 text-xs rounded-[8px]"
                />
              </div>

              <DialogFooter className="pt-3 border-t border-border/70 gap-2">
                <Button type="button" variant="outline" size="sm" onClick={() => setIsDetailOpen(false)}>
                  Tutup
                </Button>
                <Button
                  type="button"
                  size="sm"
                  disabled={!formData.name || updateMutation.isPending}
                  onClick={() => {
                    if (!selectedMechanic) return;
                    updateMutation.mutate({ id: selectedMechanic.id, payload: formData });
                  }}
                  className="font-semibold"
                >
                  {updateMutation.isPending ? 'Menyimpan...' : 'Simpan Konfigurasi'}
                </Button>
              </DialogFooter>
            </TabsContent>

            <TabsContent value="KPI_HISTORY" className="space-y-3 pt-3">
              <div className="flex justify-end">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => selectedMechanic && openEvaluationModal(selectedMechanic)}
                  className="h-8 text-xs border-amber-300 text-amber-800 hover:bg-amber-50"
                >
                  <ShieldAlert className="w-3.5 h-3.5 mr-1.5" />
                  Tambah Evaluasi / Sanksi
                </Button>
              </div>

              {isEvalLoading ? (
                <div className="py-8 text-center text-xs text-muted-foreground">
                  Memuat riwayat KPI...
                </div>
              ) : evaluationsList.length === 0 ? (
                <div className="py-8 text-center text-xs text-muted-foreground italic border border-dashed rounded-[10px]">
                  Belum ada catatan evaluasi atau riwayat KPI untuk teknisi ini.
                </div>
              ) : (
                <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                  {evaluationsList.map((item) => (
                    <div
                      key={item.id}
                      className="p-3 rounded-[10px] border border-border/80 bg-muted/15 space-y-1 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-foreground flex items-center gap-1.5">
                          {item.points_delta >= 0 ? (
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                          ) : (
                            <AlertTriangle className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                          )}
                          {item.title}
                        </span>
                        <span
                          className={`font-mono font-bold text-xs px-2 py-0.5 rounded shrink-0 ${
                            item.points_delta >= 0
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-rose-100 text-rose-800'
                          }`}
                        >
                          {item.points_delta >= 0 ? `+${item.points_delta}` : item.points_delta} Poin
                        </span>
                      </div>
                      {item.description && (
                        <p className="text-muted-foreground text-xs">{item.description}</p>
                      )}
                      <div className="flex items-center justify-between text-[11px] text-muted-foreground pt-1 border-t border-border/50">
                        <span>{item.incident_date}</span>
                        <span>{item.type}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </TabsContent>
          </Tabs>
        </DialogContent>
      </Dialog>

      {/* MODAL 3: Catat Evaluasi / Sanksi */}
      <Dialog open={isEvalModalOpen} onOpenChange={setIsEvalModalOpen}>
        <DialogContent className="max-w-md rounded-[14px] p-5 font-sans">
          <DialogHeader className="pb-2 border-b border-border/70 text-left">
            <DialogTitle className="text-base font-bold flex items-center gap-2 text-amber-700">
              <ShieldAlert className="w-4 h-4" />
              Catat Evaluasi / Sanksi KPI
            </DialogTitle>
            <DialogDescription className="text-xs">
              {selectedMechanic?.name} ({selectedMechanic?.code}) • KPI saat ini: {selectedMechanic?.kpi_points || 0} Poin
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 py-1 text-xs">
            <div>
              <Label className="text-xs font-semibold block mb-1">Kategori *</Label>
              <Select
                value={evalType}
                onValueChange={(t: any) => {
                  setEvalType(t);
                  if (t === 'DISCIPLINARY_INFRACTION') setEvalPointsDelta(-15);
                  else if (t === 'CHEATING_FRAUD') setEvalPointsDelta(-50);
                  else if (t === 'COMMENDATION') setEvalPointsDelta(20);
                  else setEvalPointsDelta(15);
                }}
              >
                <SelectTrigger className="h-9 text-xs rounded-[8px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="DISCIPLINARY_INFRACTION" className="text-xs">
                    Pelanggaran Disiplin (-15 Poin)
                  </SelectItem>
                  <SelectItem value="CHEATING_FRAUD" className="text-xs">
                    Kecurangan Kerja (-50 Poin)
                  </SelectItem>
                  <SelectItem value="COMMENDATION" className="text-xs">
                    Apresiasi / Bonus Kinerja (+20 Poin)
                  </SelectItem>
                  <SelectItem value="KPI_JOB_COMPLETION" className="text-xs">
                    Reward Penyelesaian (+15 Poin)
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs font-semibold block mb-1">Poin KPI (+/-)</Label>
                <Input
                  type="number"
                  value={evalPointsDelta}
                  onChange={(e) => setEvalPointsDelta(Number(e.target.value))}
                  className="h-9 text-xs font-mono rounded-[8px]"
                />
              </div>
              <div>
                <Label className="text-xs font-semibold block mb-1">Tanggal</Label>
                <DatePicker
                  value={evalIncidentDate}
                  onChange={(date) => setEvalIncidentDate(format(date, 'yyyy-MM-dd'))}
                  className="h-9 text-xs rounded-[8px]"
                />
              </div>
            </div>

            <div>
              <Label className="text-xs font-semibold block mb-1">Judul Catatan *</Label>
              <Input
                value={evalTitle}
                onChange={(e) => setEvalTitle(e.target.value)}
                placeholder="cth: Terlambat masuk shift / baut roda belum kencang"
                className="h-9 text-xs rounded-[8px]"
              />
            </div>

            <div>
              <Label className="text-xs font-semibold block mb-1">Keterangan</Label>
              <Textarea
                rows={2}
                value={evalDescription}
                onChange={(e) => setEvalDescription(e.target.value)}
                placeholder="Detail kejadian..."
                className="text-xs rounded-[8px] resize-none"
              />
            </div>
          </div>

          <DialogFooter className="pt-2 border-t border-border/70 gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => setIsEvalModalOpen(false)}>
              Batal
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={handleEvalSubmit}
              disabled={addEvaluationMutation.isPending}
              className="bg-amber-600 hover:bg-amber-700 text-white font-semibold"
            >
              {addEvaluationMutation.isPending ? 'Menyimpan...' : 'Simpan Evaluasi'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default MechanicsManagementPage;
