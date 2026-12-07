import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { mechanicApi } from '../../../services/api';
import { useToast } from '../../../context/ToastContext';
import { MechanicItem, MechanicStatus } from '../../../types/workshop';
import { Button } from '../../../components/ui/button';
import { Input } from '../../../components/ui/input';
import { Badge } from '../../../components/ui/badge';
import { Card } from '../../../components/ui/card';
import { Avatar, AvatarFallback } from '../../../components/ui/avatar';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../../components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../../components/ui/table';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '../../../components/ui/dropdown-menu';
import { MechanicFormDialog } from '../../../components/workshop/MechanicFormDialog';
import { MechanicEvaluationDialog } from '../../../components/workshop/MechanicEvaluationDialog';
import { Users, Plus, Search, Award, ShieldAlert, MoreHorizontal, CheckCircle2, SlidersHorizontal, UserX, Loader2 } from 'lucide-react';

const STATUS_META: Record<MechanicStatus, { label: string; dotClass: string; pillClass: string }> = {
  AVAILABLE: { label: 'Tersedia', dotClass: 'bg-emerald-500', pillClass: 'border-emerald-200 bg-emerald-50 text-emerald-700' },
  ON_DUTY: { label: 'Sedang Bertugas', dotClass: 'bg-blue-500', pillClass: 'border-blue-200 bg-blue-50 text-blue-700' },
  OFF: { label: 'Libur / Cuti', dotClass: 'bg-muted-foreground', pillClass: 'border-border bg-muted text-muted-foreground' },
  INACTIVE: { label: 'Nonaktif', dotClass: 'bg-destructive', pillClass: 'border-destructive/30 bg-destructive/10 text-destructive' },
};

const FILTER_OPTIONS = [
  { key: 'ALL', label: 'Semua' },
  { key: 'AVAILABLE', label: 'Tersedia' },
  { key: 'ON_DUTY', label: 'Sedang Bertugas' },
  { key: 'OFF', label: 'Libur / Cuti' },
  { key: 'INACTIVE', label: 'Nonaktif' },
];

export const MechanicsManagementPage: React.FC = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isEvalOpen, setIsEvalOpen] = useState(false);
  const [selectedMechanic, setSelectedMechanic] = useState<MechanicItem | null>(null);

  const { data: mechanicsRes, isLoading } = useQuery({
    queryKey: ['mechanics-list', search, statusFilter],
    queryFn: () =>
      mechanicApi.getMechanics({
        search: search || undefined,
        status: statusFilter === 'ALL' ? undefined : statusFilter,
      }),
    staleTime: 30_000,
    gcTime: 300_000,
  });

  const mechanicsList: MechanicItem[] = Array.isArray(mechanicsRes?.data) ? mechanicsRes.data : [];

  const quickStatusMutation = useMutation({
    mutationFn: ({ id, status }: { id: number; status: MechanicStatus }) =>
      mechanicApi.updateMechanic(id, { status }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['mechanics-list'] });
      queryClient.invalidateQueries({ queryKey: ['workshop-mechanics-list'] });
      toast.success('Status shift mekanik diperbarui.', 'Status Shift');
    },
    onError: (err: any) => toast.error(err.response?.data?.message || 'Gagal memperbarui status mekanik.', 'Gagal'),
  });

  const availableCount = mechanicsList.filter((m) => m.status === 'AVAILABLE').length;
  const onDutyCount = mechanicsList.filter((m) => m.status === 'ON_DUTY').length;
  const totalKpi = mechanicsList.reduce((acc, m) => acc + (m.kpi_points || 0), 0);

  return (
    <div className="space-y-5 font-sans">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">Master Data Mekanik</h1>
          <p className="text-xs text-muted-foreground mt-1">
            Pusat data profil teknisi, konfigurasi status shift kerja, dan riwayat poin KPI.
          </p>
        </div>

        <Button
          onClick={() => {
            setSelectedMechanic(null);
            setIsFormOpen(true);
          }}
          size="sm"
        >
          <Plus className="w-4 h-4 mr-1.5" strokeWidth={1.75} />
          Tambah Mekanik
        </Button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <Card className="bg-card shadow-xs p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Total Teknisi</span>
            <div className="h-8 w-8 rounded-lg bg-stone-100 text-stone-700 flex items-center justify-center">
              <Users className="h-4 w-4" strokeWidth={1.75} />
            </div>
          </div>
          <div className="text-2xl font-semibold tracking-tight mt-2 text-foreground font-mono tabular-nums">{mechanicsList.length}</div>
          <div className="text-xs text-muted-foreground tabular-nums mt-1">{availableCount} tersedia • {onDutyCount} bertugas</div>
        </Card>

        <Card className="bg-card shadow-xs p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Total SPK Diselesaikan</span>
            <div className="h-8 w-8 rounded-lg bg-emerald-500/10 text-emerald-600 flex items-center justify-center">
              <CheckCircle2 className="h-4 w-4" strokeWidth={1.75} />
            </div>
          </div>
          <div className="text-2xl font-semibold tracking-tight mt-2 text-foreground font-mono tabular-nums">
            {mechanicsList.reduce((acc, m) => acc + (m.completed_jobs_count || 0), 0)}
          </div>
          <div className="text-xs text-muted-foreground mt-1">Akumulasi seluruh teknisi aktif</div>
        </Card>

        <Card className="bg-card shadow-xs p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Akumulasi Poin KPI</span>
            <div className="h-8 w-8 rounded-lg bg-flush-orange-50 text-flush-orange-600 flex items-center justify-center">
              <Award className="h-4 w-4" strokeWidth={1.75} />
            </div>
          </div>
          <div className="text-2xl font-semibold tracking-tight mt-2 text-foreground font-mono tabular-nums">{totalKpi}</div>
          <div className="text-xs text-muted-foreground mt-1">+15 poin per SPK selesai</div>
        </Card>
      </div>

      <div className="rounded-xl bg-card border border-border p-4 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input placeholder="Cari nama, kode, atau spesialisasi..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
        </div>
        <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto">
          {FILTER_OPTIONS.map((opt) => (
            <Button key={opt.key} variant={statusFilter === opt.key ? 'secondary' : 'ghost'} size="sm" onClick={() => setStatusFilter(opt.key)} className="h-8 px-3 text-xs font-medium shrink-0">
              {opt.label}
            </Button>
          ))}
        </div>
      </div>

      <Card className="overflow-hidden shadow-xs">
        {isLoading ? (
          <div className="p-6 space-y-4">
            <div className="flex items-center justify-center gap-2 text-xs text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin text-flush-orange-600" strokeWidth={1.75} />
              <span>Memuat master data mekanik...</span>
            </div>
            <div className="space-y-2.5">
              <div className="h-10 w-full rounded-lg bg-stone-100 animate-pulse" />
              <div className="h-10 w-full rounded-lg bg-stone-100 animate-pulse" />
            </div>
          </div>
        ) : mechanicsList.length === 0 ? (
          <div className="py-12 flex flex-col items-center justify-center text-center px-4 space-y-3">
            <div className="mx-auto h-12 w-12 rounded-full bg-flush-orange-50 border border-flush-orange-200 flex items-center justify-center text-flush-orange-600">
              <Users className="w-5 h-5" strokeWidth={1.75} />
            </div>
            <div className="space-y-1">
              <div className="text-sm font-semibold text-foreground">Belum Ada Data Mekanik</div>
              <p className="text-xs text-muted-foreground max-w-sm mx-auto">Tambahkan teknisi mekanik atau ubah filter pencarian untuk melihat daftar teknisi.</p>
            </div>
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow className="h-12">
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
                  <TableRow key={mech.id} onClick={() => navigate(`/dashboard/workshop/mechanics/${mech.id}`)} className="h-12 cursor-pointer hover:bg-muted/40 transition-colors">
                    <TableCell><span className="font-mono font-semibold text-xs bg-muted rounded-md px-2 py-1 text-foreground">{mech.code}</span></TableCell>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <Avatar className="w-8 h-8">
                          <AvatarFallback className="bg-flush-orange-50 text-flush-orange-700 font-bold text-xs">{mech.name.substring(0, 2).toUpperCase()}</AvatarFallback>
                        </Avatar>
                        <div>
                          <div className="font-semibold text-xs text-foreground">{mech.name}</div>
                          <div className="text-xs text-muted-foreground font-mono tabular-nums">{mech.phone || 'Tanpa nomor HP'}</div>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell><span className="text-xs font-medium text-foreground">{mech.specialization}</span></TableCell>
                    <TableCell onClick={(e) => e.stopPropagation()}>
                      <Select value={mech.status} onValueChange={(val) => quickStatusMutation.mutate({ id: mech.id, status: val as MechanicStatus })} disabled={quickStatusMutation.isPending}>
                        <SelectTrigger className={`w-36 px-2.5 text-xs font-semibold rounded-lg ${statusMeta.pillClass}`}>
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
                    <TableCell className="text-center font-mono tabular-nums text-xs font-bold text-foreground">{mech.completed_jobs_count || 0}</TableCell>
                    <TableCell className="text-center">
                      <Badge variant="warning" className="font-mono tabular-nums font-bold">
                        <Award className="w-3 h-3 mr-1" strokeWidth={1.75} />{mech.kpi_points || 0}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right" onClick={(e) => e.stopPropagation()}>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" aria-label="Menu aksi">
                            <MoreHorizontal className="h-4 w-4" strokeWidth={1.75} />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => navigate(`/dashboard/workshop/mechanics/${mech.id}`)} className="flex items-center justify-between gap-4">
                            <span>Detail, KPI & Konfigurasi</span>
                            <SlidersHorizontal className="h-3.5 w-3.5 text-muted-foreground" strokeWidth={1.75} />
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => { setSelectedMechanic(mech); setIsEvalOpen(true); }} className="flex items-center justify-between gap-4 text-amber-700 focus:text-amber-700">
                            <span>Catat Evaluasi / Sanksi</span>
                            <ShieldAlert className="h-3.5 w-3.5 text-amber-600" strokeWidth={1.75} />
                          </DropdownMenuItem>
                          {mech.status !== 'INACTIVE' && (
                            <>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem onClick={() => quickStatusMutation.mutate({ id: mech.id, status: 'INACTIVE' })} className="flex items-center justify-between gap-4 text-destructive focus:text-destructive">
                                <span>Nonaktifkan Teknisi</span>
                                <UserX className="h-3.5 w-3.5" strokeWidth={1.75} />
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

      <MechanicFormDialog
        open={isFormOpen}
        onOpenChange={(v) => { setIsFormOpen(v); if (!v) setSelectedMechanic(null); }}
        mechanic={selectedMechanic}
        onOpenEvaluation={(mech) => { setSelectedMechanic(mech); setIsEvalOpen(true); }}
      />

      <MechanicEvaluationDialog
        open={isEvalOpen}
        onOpenChange={setIsEvalOpen}
        mechanic={selectedMechanic}
      />
    </div>
  );
};

export default MechanicsManagementPage;
