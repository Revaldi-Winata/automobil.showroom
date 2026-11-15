import React, { useState, useEffect, useMemo } from 'react';
import { format } from 'date-fns';
import { useParams, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { mechanicApi } from '../../../services/api';
import { useToast } from '../../../context/ToastContext';
import {
  MechanicItem,
  MechanicStatus,
  MechanicEvaluationItem,
  WorkOrderItem,
} from '../../../types/workshop';
import { Button } from '../../../components/ui/button';
import { Input } from '../../../components/ui/input';
import { Badge } from '../../../components/ui/badge';
import { DatePicker } from '../../../components/ui/date-picker';
import { Card, CardContent, CardHeader, CardTitle } from '../../../components/ui/card';
import { Label } from '../../../components/ui/label';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '../../../components/ui/tabs';
import { Textarea } from '../../../components/ui/textarea';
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
  ArrowLeft,
  Award,
  CheckCircle2,
  ClipboardCheck,
  ShieldAlert,
  AlertTriangle,
  Save,
  Wrench,
} from 'lucide-react';

const SPECIALIZATIONS = [
  'Servis Berkala & Tune Up',
  'Master Engine & Transmisi',
  'Sistem Rem & Kaki-kaki',
  'Kelistrikan & AC Mobil',
  'Diagnosa Scanner OBD-II',
];

export const MechanicDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const mechanicId = Number(id);
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: mechRes, isLoading } = useQuery({
    queryKey: ['mechanic-detail', mechanicId],
    queryFn: () => mechanicApi.getMechanicById(mechanicId),
    enabled: !isNaN(mechanicId),
  });

  const mechanic: (MechanicItem & {
    work_orders?: WorkOrderItem[];
    assigned_work_orders?: WorkOrderItem[];
    evaluations?: MechanicEvaluationItem[];
  }) | undefined = mechRes?.data;

  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [phone, setPhone] = useState('');
  const [specialization, setSpecialization] = useState(SPECIALIZATIONS[0]);
  const [status, setStatus] = useState<MechanicStatus>('AVAILABLE');
  const [notes, setNotes] = useState('');

  // Evaluation Modal
  const [isEvalOpen, setIsEvalOpen] = useState(false);
  const [evalType, setEvalType] = useState<
    'KPI_JOB_COMPLETION' | 'COMMENDATION' | 'DISCIPLINARY_INFRACTION' | 'CHEATING_FRAUD'
  >('DISCIPLINARY_INFRACTION');
  const [evalPointsDelta, setEvalPointsDelta] = useState<number>(-15);
  const [evalTitle, setEvalTitle] = useState('');
  const [evalDescription, setEvalDescription] = useState('');
  const [evalIncidentDate, setEvalIncidentDate] = useState(
    new Date().toISOString().split('T')[0]
  );

  useEffect(() => {
    if (mechanic) {
      setName(mechanic.name || '');
      setCode(mechanic.code || '');
      setPhone(mechanic.phone || '');
      setSpecialization(mechanic.specialization || SPECIALIZATIONS[0]);
      setStatus(mechanic.status || 'AVAILABLE');
      setNotes(mechanic.notes || '');
    }
  }, [mechanic]);

  const combinedWorkOrders = useMemo(() => {
    if (!mechanic) return [];
    const map = new Map<number, WorkOrderItem>();
    (mechanic.work_orders || []).forEach((w) => map.set(w.id, w));
    (mechanic.assigned_work_orders || []).forEach((w) => map.set(w.id, w));
    return Array.from(map.values()).sort((a, b) => b.id - a.id);
  }, [mechanic]);

  const activeJobsCount = useMemo(
    () =>
      combinedWorkOrders.filter(
        (w) => !['COMPLETED', 'CLOSED', 'CANCELLED'].includes(w.status)
      ).length,
    [combinedWorkOrders]
  );

  const evaluations: MechanicEvaluationItem[] = useMemo(
    () => (Array.isArray(mechanic?.evaluations) ? mechanic!.evaluations! : []),
    [mechanic]
  );

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: ['mechanic-detail', mechanicId] });
    queryClient.invalidateQueries({ queryKey: ['mechanics-list'] });
    queryClient.invalidateQueries({ queryKey: ['workshop-mechanics-list'] });
  };

  const updateMutation = useMutation({
    mutationFn: (payload: any) => mechanicApi.updateMechanic(mechanicId, payload),
    onSuccess: () => {
      invalidateAll();
      toast.success('Profil dan konfigurasi shift mekanik diperbarui.', 'Tersimpan');
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Gagal memperbarui data mekanik.', 'Gagal');
    },
  });

  const addEvalMutation = useMutation({
    mutationFn: (payload: any) => mechanicApi.addEvaluation(mechanicId, payload),
    onSuccess: () => {
      invalidateAll();
      setIsEvalOpen(false);
      setEvalTitle('');
      setEvalDescription('');
      toast.success('Evaluasi & poin KPI berhasil dicatat.', 'Evaluasi Tersimpan');
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Gagal mencatat evaluasi.', 'Gagal');
    },
  });

  const handleSaveConfig = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error('Nama mekanik wajib diisi.', 'Form Belum Lengkap');
      return;
    }
    updateMutation.mutate({
      name: name.trim(),
      code: code.trim() || undefined,
      phone: phone.trim() || undefined,
      specialization,
      status,
      notes: notes.trim() || undefined,
    });
  };

  const handleEvalSubmit = () => {
    if (!evalTitle.trim()) {
      toast.error('Judul evaluasi atau insiden wajib diisi.', 'Form Belum Lengkap');
      return;
    }
    addEvalMutation.mutate({
      type: evalType,
      pointsDelta: Number(evalPointsDelta),
      title: evalTitle.trim(),
      description: evalDescription.trim() || '-',
      incidentDate: evalIncidentDate,
    });
  };

  const formatRupiah = (val: number | string) =>
    new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0,
    }).format(Number(val) || 0);

  if (isLoading) {
    return (
      <div className="py-20 text-center text-xs text-muted-foreground font-sans">
        Memuat detail & KPI mekanik...
      </div>
    );
  }

  if (!mechanic) {
    return (
      <div className="py-20 text-center space-y-3 font-sans">
        <div className="text-sm font-semibold text-foreground">Data Mekanik Tidak Ditemukan</div>
        <Button asChild variant="outline" size="sm" className="text-xs">
          <Link to="/dashboard/workshop/mechanics">Kembali ke Master Data Mekanik</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="workshop-modular-ui space-y-5 font-sans max-w-6xl mx-auto">
      {/* Breadcrumb Back Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-border/70 pb-3">
        <div className="flex items-center gap-2">
          <Button asChild variant="ghost" size="sm" className="h-8 text-xs text-muted-foreground hover:text-foreground">
            <Link to="/dashboard/workshop/mechanics">
              <ArrowLeft className="w-4 h-4 mr-1.5" />
              Master Data Mekanik
            </Link>
          </Button>
          <span className="text-muted-foreground/50">/</span>
          <span className="text-xs font-semibold text-foreground">{mechanic.name}</span>
        </div>

        <Button
          size="sm"
          variant="outline"
          onClick={() => setIsEvalOpen(true)}
          className="h-8 text-xs border-amber-300 text-amber-800 hover:bg-amber-50 self-start sm:self-auto"
        >
          <ShieldAlert className="w-3.5 h-3.5 mr-1.5" />
          Catat Evaluasi / Sanksi KPI
        </Button>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <Card className="rounded-[14px] border-border/80 shadow-xs">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="ws-caption font-medium text-muted-foreground">Skor Poin KPI</span>
              <Award className="h-4 w-4 text-amber-500" />
            </div>
            <div className="ws-metric font-bold font-mono text-foreground mt-1.5">
              {mechanic.kpi_points || 0} Poin
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-[14px] border-border/80 shadow-xs">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="ws-caption font-medium text-muted-foreground">Total SPK Selesai</span>
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            </div>
            <div className="ws-metric font-bold font-mono text-foreground mt-1.5">
              {mechanic.completed_jobs_count || 0} Unit
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-[14px] border-border/80 shadow-xs">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="ws-caption font-medium text-muted-foreground">SPK Aktif Saat Ini</span>
              <Wrench className="h-4 w-4 text-blue-600" />
            </div>
            <div className="ws-metric font-bold font-mono text-foreground mt-1.5">
              {activeJobsCount} SPK
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: Profile & Shift Configuration */}
        <Card className="lg:col-span-5 rounded-[14px] border-border/80 shadow-xs">
          <CardHeader className="p-4 pb-2 border-b border-border/60">
            <CardTitle className="text-sm font-bold">Profil & Konfigurasi Shift</CardTitle>
          </CardHeader>
          <CardContent className="p-4">
            <form onSubmit={handleSaveConfig} className="space-y-3 text-xs">
              <div>
                <Label className="text-xs font-semibold block mb-1">Nama Lengkap *</Label>
                <Input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="h-8 text-xs rounded-[8px]"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <Label className="text-xs font-semibold block mb-1">Kode Teknisi</Label>
                  <Input
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    className="h-8 text-xs font-mono rounded-[8px]"
                  />
                </div>
                <div>
                  <Label className="text-xs font-semibold block mb-1">No. HP / WhatsApp</Label>
                  <Input
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="h-8 text-xs font-mono rounded-[8px]"
                  />
                </div>
              </div>

              <div>
                <Label className="text-xs font-semibold block mb-1">Spesialisasi</Label>
                <Select value={specialization} onValueChange={setSpecialization}>
                  <SelectTrigger className="h-8 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {SPECIALIZATIONS.map((s) => (
                      <SelectItem key={s} value={s}>
                        {s}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label className="text-xs font-semibold block mb-1">Status Shift Kerja</Label>
                <Select value={status} onValueChange={(v) => setStatus(v as MechanicStatus)}>
                  <SelectTrigger className="h-8 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="AVAILABLE">Tersedia</SelectItem>
                    <SelectItem value="ON_DUTY">Sedang Bertugas</SelectItem>
                    <SelectItem value="OFF">Libur / Cuti</SelectItem>
                    <SelectItem value="INACTIVE">Nonaktif</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label className="text-xs font-semibold block mb-1">Catatan Sertifikasi / Keterangan</Label>
                <Input
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="h-8 text-xs rounded-[8px]"
                />
              </div>

              <Button
                type="submit"
                size="sm"
                disabled={updateMutation.isPending}
                className="w-full h-9 text-xs font-semibold rounded-[8px] mt-2"
              >
                <Save className="w-3.5 h-3.5 mr-1.5" />
                {updateMutation.isPending ? 'Menyimpan...' : 'Simpan Konfigurasi'}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Right: KPI Evaluations & Work Order History */}
        <Card className="lg:col-span-7 rounded-[14px] border-border/80 shadow-xs overflow-hidden">
          <Tabs defaultValue="KPI" className="w-full">
            <div className="p-3 border-b border-border/60 bg-muted/20">
              <TabsList className="grid grid-cols-2 h-8 bg-muted/60 rounded-[8px] p-0.5">
                <TabsTrigger value="KPI" className="text-xs rounded-[6px]">
                  Riwayat KPI & Evaluasi ({evaluations.length})
                </TabsTrigger>
                <TabsTrigger value="SPK" className="text-xs rounded-[6px]">
                  Riwayat SPK Servis ({combinedWorkOrders.length})
                </TabsTrigger>
              </TabsList>
            </div>

            <TabsContent value="KPI" className="p-4 m-0">
              {evaluations.length === 0 ? (
                <div className="py-10 text-center text-xs text-muted-foreground italic">
                  Belum ada riwayat poin KPI atau evaluasi untuk teknisi ini.
                </div>
              ) : (
                <div className="space-y-2.5 max-h-[420px] overflow-y-auto pr-1">
                  {evaluations.map((item) => (
                    <div
                      key={item.id}
                      className="p-3 rounded-[10px] border border-border/80 bg-muted/10 space-y-1 text-xs"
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
                        <Badge
                          variant="outline"
                          className={`font-mono text-[11px] ${
                            item.points_delta >= 0
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : 'bg-rose-50 text-rose-700 border-rose-200'
                          }`}
                        >
                          {item.points_delta >= 0 ? `+${item.points_delta}` : item.points_delta} Poin
                        </Badge>
                      </div>
                      {item.description && (
                        <p className="text-muted-foreground text-xs">{item.description}</p>
                      )}
                      <div className="flex items-center justify-between text-[10px] text-muted-foreground pt-1 border-t border-border/50">
                        <span>{item.incident_date}</span>
                        <span>{item.type}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </TabsContent>

            <TabsContent value="SPK" className="p-0 m-0">
              {combinedWorkOrders.length === 0 ? (
                <div className="py-12 text-center text-xs text-muted-foreground space-y-1">
                  <ClipboardCheck className="w-8 h-8 text-muted-foreground/40 mx-auto" />
                  <div>Belum ada SPK yang ditugaskan kepada teknisi ini.</div>
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>No. SPK</TableHead>
                      <TableHead>Kendaraan & Pelanggan</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Total</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {combinedWorkOrders.map((wo) => (
                      <TableRow key={wo.id}>
                        <TableCell className="font-mono font-semibold text-xs">
                          <Link
                            to={`/dashboard/workshop/orders/${wo.id}/process`}
                            className="text-primary hover:underline"
                          >
                            {wo.order_number}
                          </Link>
                        </TableCell>
                        <TableCell>
                          <div className="font-semibold text-xs text-foreground">
                            {wo.display_vehicle_name || wo.external_vehicle_name} ({wo.display_license_plate || wo.external_license_plate})
                          </div>
                          <div className="text-[11px] text-muted-foreground">
                            {wo.customer?.fullName || wo.customer?.full_name || wo.customer_name || 'Pelanggan Umum'}
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className="text-[10px]">
                            {wo.status}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right font-mono font-bold text-xs">
                          {formatRupiah(wo.total_cost || 0)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </TabsContent>
          </Tabs>
        </Card>
      </div>

      {/* Modal Tambah Evaluasi / Sanksi */}
      <Dialog open={isEvalOpen} onOpenChange={setIsEvalOpen}>
        <DialogContent className="max-w-md rounded-[14px] p-5 font-sans">
          <DialogHeader className="pb-2 border-b border-border/70 text-left">
            <DialogTitle className="text-base font-bold flex items-center gap-2 text-amber-700">
              <ShieldAlert className="w-4 h-4" />
              Catat Evaluasi / Sanksi KPI
            </DialogTitle>
            <DialogDescription className="text-xs">
              {mechanic.name} ({mechanic.code}) • KPI saat ini: {mechanic.kpi_points || 0} Poin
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
                <SelectTrigger className="h-8 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="DISCIPLINARY_INFRACTION">Pelanggaran Disiplin (-15 Poin)</SelectItem>
                  <SelectItem value="CHEATING_FRAUD">Kecurangan Kerja (-50 Poin)</SelectItem>
                  <SelectItem value="COMMENDATION">Apresiasi / Bonus Kinerja (+20 Poin)</SelectItem>
                  <SelectItem value="KPI_JOB_COMPLETION">Reward Penyelesaian (+15 Poin)</SelectItem>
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
                  className="h-8 text-xs font-mono rounded-[8px]"
                />
              </div>
              <div>
                <Label className="text-xs font-semibold block mb-1">Tanggal</Label>
                <DatePicker
                  value={evalIncidentDate}
                  onChange={(date) => setEvalIncidentDate(format(date, 'yyyy-MM-dd'))}
                  className="h-8 text-xs rounded-[8px]"
                />
              </div>
            </div>

            <div>
              <Label className="text-xs font-semibold block mb-1">Judul Catatan *</Label>
              <Input
                value={evalTitle}
                onChange={(e) => setEvalTitle(e.target.value)}
                placeholder="cth: Terlambat masuk shift / baut roda belum kencang"
                className="h-8 text-xs rounded-[8px]"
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
            <Button type="button" variant="outline" size="sm" onClick={() => setIsEvalOpen(false)}>
              Batal
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={handleEvalSubmit}
              disabled={addEvalMutation.isPending}
              className="bg-amber-600 hover:bg-amber-700 text-white font-semibold"
            >
              {addEvalMutation.isPending ? 'Menyimpan...' : 'Simpan Evaluasi'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default MechanicDetailPage;
