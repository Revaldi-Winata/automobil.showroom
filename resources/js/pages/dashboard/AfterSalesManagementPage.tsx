import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { afterSalesApi, CompleteHandoverPayload } from '../../services/api';
import { Button } from '../../components/ui/button';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '../../components/ui/tabs';
import { Badge } from '../../components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '../../components/ui/dialog';
import { Input } from '../../components/ui/input';
import { Textarea } from '../../components/ui/textarea';
import { Checkbox } from '../../components/ui/checkbox';
import {
  ShieldCheck,
  CheckCircle2,
  Clock,
  Calendar,
  Car,
  Bell,
  RefreshCw,
  Plus,
  Send,
  FileCheck,
  AlertCircle,
} from 'lucide-react';
import { useToast } from '../../context/ToastContext';

export const AfterSalesManagementPage: React.FC = () => {
  const { t } = useLanguage();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [searchParams, setSearchParams] = useSearchParams();
  const tabParam = searchParams.get('tab') as 'handovers' | 'warranties' | 'reminders' | null;
  const [activeTab, setActiveTab] = useState<'handovers' | 'warranties' | 'reminders'>(
    tabParam && ['handovers', 'warranties', 'reminders'].includes(tabParam) ? tabParam : 'handovers'
  );

  useEffect(() => {
    if (tabParam && ['handovers', 'warranties', 'reminders'].includes(tabParam)) {
      setActiveTab(tabParam);
    }
  }, [tabParam]);

  const handleTabChange = (val: string) => {
    setActiveTab(val as any);
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      next.set('tab', val);
      return next;
    });
  };
  const [handoverStatusFilter, setHandoverStatusFilter] = useState<string>('ALL');

  // Modal States
  const [selectedHandoverForChecklist, setSelectedHandoverForChecklist] = useState<any>(null);
  const [isScheduleModalOpen, setIsScheduleModalOpen] = useState(false);
  const [isReminderModalOpen, setIsReminderModalOpen] = useState(false);

  // Form State for Checklist 10-Titik
  const [checklist, setChecklist] = useState<Record<string, boolean>>({
    cleanliness: false,
    toolKit: false,
    registrationDoc: false,
    duplicateKeys: false,
    manualBook: false,
    firstAidKit: false,
    fuelQuarter: false,
    featureDemo: false,
    physicalInspection: false,
    signCustomer: false,
  });
  const [handoverNotes, setHandoverNotes] = useState('');
  const [customerSignature, setCustomerSignature] = useState('SIGNED_DIGITALLY_ON_DELIVERY');

  // Form State for Schedule Handover
  const [scheduleSalesOrderId, setScheduleSalesOrderId] = useState('');
  const [scheduleDate, setScheduleDate] = useState('');
  const [scheduleNotes, setScheduleNotes] = useState('');

  // Form State for Manual Reminder
  const [reminderCustomerId, setReminderCustomerId] = useState('');
  const [reminderDate, setReminderDate] = useState('');
  const [reminderMileage, setReminderMileage] = useState('10000');
  const [reminderNotes, setReminderNotes] = useState('');

  // Queries
  const { data: summaryData, refetch: refetchSummary } = useQuery({
    queryKey: ['after-sales-summary'],
    queryFn: () => afterSalesApi.getSummary(),
  });

  const { data: handoversData, isLoading: isHandoversLoading, refetch: refetchHandovers } = useQuery({
    queryKey: ['after-sales-handovers', handoverStatusFilter],
    queryFn: () =>
      afterSalesApi.getHandovers(
        handoverStatusFilter === 'ALL' ? undefined : { status: handoverStatusFilter },
      ),
  });

  const { data: warrantiesData, isLoading: isWarrantiesLoading, refetch: refetchWarranties } = useQuery({
    queryKey: ['after-sales-warranties'],
    queryFn: () => afterSalesApi.getWarranties(),
  });

  const { data: remindersData, isLoading: isRemindersLoading, refetch: refetchReminders } = useQuery({
    queryKey: ['after-sales-reminders'],
    queryFn: () => afterSalesApi.getReminders(),
  });

  // Mutations
  const completeMutation = useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: CompleteHandoverPayload }) =>
      afterSalesApi.completeHandover(id, payload),
    onSuccess: () => {
      toast.success(
        'Serah terima BASTK berhasil diselesaikan. Garansi resmi 3 tahun dan reminder servis telah diterbitkan secara otomatis!',
      );
      setSelectedHandoverForChecklist(null);
      queryClient.invalidateQueries({ queryKey: ['after-sales-summary'] });
      queryClient.invalidateQueries({ queryKey: ['after-sales-handovers'] });
      queryClient.invalidateQueries({ queryKey: ['after-sales-warranties'] });
      queryClient.invalidateQueries({ queryKey: ['after-sales-reminders'] });
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Gagal menyelesaikan serah terima kendaraan.');
    },
  });

  const scheduleMutation = useMutation({
    mutationFn: (payload: { salesOrderId: number; scheduledDate: string; notes?: string }) =>
      afterSalesApi.scheduleHandover(payload),
    onSuccess: () => {
      toast.success('Jadwal serah terima BASTK berhasil didaftarkan!');
      setIsScheduleModalOpen(false);
      setScheduleSalesOrderId('');
      setScheduleDate('');
      setScheduleNotes('');
      queryClient.invalidateQueries({ queryKey: ['after-sales-summary'] });
      queryClient.invalidateQueries({ queryKey: ['after-sales-handovers'] });
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Gagal menjadwalkan serah terima kendaraan.');
    },
  });

  const sendReminderMutation = useMutation({
    mutationFn: (id: number) => afterSalesApi.markReminderSent(id),
    onSuccess: () => {
      toast.success('Notifikasi pengingat servis berhasil dikirimkan ke pelanggan!');
      queryClient.invalidateQueries({ queryKey: ['after-sales-summary'] });
      queryClient.invalidateQueries({ queryKey: ['after-sales-reminders'] });
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Gagal menandai notifikasi servis.');
    },
  });

  const manualReminderMutation = useMutation({
    mutationFn: (payload: {
      customerId: number;
      reminderDate: string;
      serviceMileage: number;
      reminderNotes: string;
    }) => afterSalesApi.createReminder(payload),
    onSuccess: () => {
      toast.success('Pengingat servis berkala berhasil ditambahkan!');
      setIsReminderModalOpen(false);
      setReminderCustomerId('');
      setReminderDate('');
      setReminderMileage('10000');
      setReminderNotes('');
      queryClient.invalidateQueries({ queryKey: ['after-sales-summary'] });
      queryClient.invalidateQueries({ queryKey: ['after-sales-reminders'] });
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Gagal membuat pengingat servis.');
    },
  });

  const summary = summaryData || {
    totalCompleted: 0,
    totalScheduled: 0,
    activeWarranties: 0,
    pendingReminders: 0,
  };

  const handoversList = Array.isArray(handoversData) ? handoversData : [];
  const warrantiesList = Array.isArray(warrantiesData) ? warrantiesData : [];
  const remindersList = Array.isArray(remindersData) ? remindersData : [];

  const handleOpenChecklistModal = (handover: any) => {
    setSelectedHandoverForChecklist(handover);
    setChecklist({
      cleanliness: true,
      toolKit: true,
      registrationDoc: true,
      duplicateKeys: true,
      manualBook: true,
      firstAidKit: true,
      fuelQuarter: true,
      featureDemo: true,
      physicalInspection: true,
      signCustomer: true,
    });
    setHandoverNotes('');
    setCustomerSignature('SIGNED_DIGITALLY_ON_DELIVERY');
  };

  const handleToggleChecklist = (key: string) => {
    setChecklist((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleSaveChecklist = () => {
    if (!selectedHandoverForChecklist) return;

    // Pastikan seluruh 10 poin telah diperiksa
    const allChecked = Object.values(checklist).every((val) => val === true);
    if (!allChecked) {
      toast.error('Seluruh 10 titik inspeksi BASTK wajib dicentang untuk menyelesaikan serah terima!');
      return;
    }

    completeMutation.mutate({
      id: selectedHandoverForChecklist.id,
      payload: {
        checklist,
        customerSignUrl: customerSignature,
        notes: handoverNotes || undefined,
      },
    });
  };

  const handleScheduleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!scheduleSalesOrderId || !scheduleDate) {
      toast.error('Harap isi ID Sales Order dan tanggal serah terima.');
      return;
    }
    scheduleMutation.mutate({
      salesOrderId: parseInt(scheduleSalesOrderId, 10),
      scheduledDate: new Date(scheduleDate).toISOString(),
      notes: scheduleNotes || undefined,
    });
  };

  const handleManualReminderSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reminderCustomerId || !reminderDate || !reminderNotes) {
      toast.error('Harap lengkapi seluruh field pengingat servis.');
      return;
    }
    manualReminderMutation.mutate({
      customerId: parseInt(reminderCustomerId, 10),
      reminderDate: new Date(reminderDate).toISOString(),
      serviceMileage: parseInt(reminderMileage, 10) || 1000,
      reminderNotes,
    });
  };

  const allChecklistItemsChecked = Object.values(checklist).every((val) => val === true);

  return (
    <div className="space-y-8 animate-in fade-in-50 duration-300">
      {/* Header Cockpit */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-border/40 pb-6">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold tracking-tight text-foreground font-serif">
              {t('afterSales.title')}
            </h1>
            <Badge variant="outline" className="text-xs font-mono bg-zinc-900/40 border-zinc-700/60 text-zinc-300">
              MODUL-08 • SPRINT 6
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground mt-1">
            {t('afterSales.subtitle')}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              refetchSummary();
              refetchHandovers();
              refetchWarranties();
              refetchReminders();
            }}
            className="rounded-[14px] border-border/60 hover:bg-zinc-800/20"
          >
            <RefreshCw className="w-4 h-4 mr-2" />
            {t('common.refresh')}
          </Button>

          <Button
            onClick={() => setIsScheduleModalOpen(true)}
            size="sm"
            className="rounded-[14px] bg-[#18181B] dark:bg-[#FAFAFA] text-[#FAFAFA] dark:text-[#18181B] hover:opacity-90 transition-opacity"
          >
            <Plus className="w-4 h-4 mr-2" />
            {t('afterSales.scheduleNew')}
          </Button>
        </div>
      </div>

      {/* KPI Cards (4 Bento Metric Widgets) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="p-5 rounded-[24px] bg-card/60 backdrop-blur-sm border border-border/50 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider font-mono">
              {t('afterSales.completedCount')}
            </span>
            <div className="w-9 h-9 rounded-[14px] bg-emerald-500/10 text-emerald-400 flex items-center justify-center">
              <CheckCircle2 className="w-5 h-5" />
            </div>
          </div>
          <p className="text-2xl font-bold tracking-tight text-foreground mt-3 font-mono">
            {summary.totalCompleted}
          </p>
          <p className="text-xs text-muted-foreground mt-1">Unit resmi diserahterimakan</p>
        </div>

        <div className="p-5 rounded-[24px] bg-card/60 backdrop-blur-sm border border-border/50 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider font-mono">
              {t('afterSales.scheduledCount')}
            </span>
            <div className="w-9 h-9 rounded-[14px] bg-amber-500/10 text-amber-400 flex items-center justify-center">
              <Clock className="w-5 h-5" />
            </div>
          </div>
          <p className="text-2xl font-bold tracking-tight text-foreground mt-3 font-mono">
            {summary.totalScheduled}
          </p>
          <p className="text-xs text-muted-foreground mt-1">Menunggu jadwal inspeksi fisik</p>
        </div>

        <div className="p-5 rounded-[24px] bg-card/60 backdrop-blur-sm border border-border/50 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider font-mono">
              {t('afterSales.activeWarranties')}
            </span>
            <div className="w-9 h-9 rounded-[14px] bg-blue-500/10 text-blue-400 flex items-center justify-center">
              <ShieldCheck className="w-5 h-5" />
            </div>
          </div>
          <p className="text-2xl font-bold tracking-tight text-foreground mt-3 font-mono">
            {summary.activeWarranties}
          </p>
          <p className="text-xs text-muted-foreground mt-1">Garansi resmi 3 thn / 100k KM</p>
        </div>

        <div className="p-5 rounded-[24px] bg-card/60 backdrop-blur-sm border border-border/50 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider font-mono">
              {t('afterSales.pendingReminders')}
            </span>
            <div className="w-9 h-9 rounded-[14px] bg-purple-500/10 text-purple-400 flex items-center justify-center">
              <Bell className="w-5 h-5" />
            </div>
          </div>
          <p className="text-2xl font-bold tracking-tight text-foreground mt-3 font-mono">
            {summary.pendingReminders}
          </p>
          <p className="text-xs text-muted-foreground mt-1">Antrian jadwal servis berkala</p>
        </div>
      </div>

      {/* Main Tabs Navigation */}
      <Tabs value={activeTab} onValueChange={handleTabChange} className="space-y-6">
        <TabsList className="bg-muted/40 p-1 rounded-[16px] border border-border/40 inline-flex">
          <TabsTrigger value="handovers" className="rounded-[12px] px-4 py-2 font-medium text-xs">
            <Car className="w-4 h-4 mr-2" />
            {t('afterSales.handoversTab')} ({handoversList.length})
          </TabsTrigger>
          <TabsTrigger value="warranties" className="rounded-[12px] px-4 py-2 font-medium text-xs">
            <ShieldCheck className="w-4 h-4 mr-2" />
            {t('afterSales.warrantiesTab')} ({warrantiesList.length})
          </TabsTrigger>
          <TabsTrigger value="reminders" className="rounded-[12px] px-4 py-2 font-medium text-xs">
            <Calendar className="w-4 h-4 mr-2" />
            {t('afterSales.remindersTab')} ({remindersList.length})
          </TabsTrigger>
        </TabsList>

        {/* TAB 1: VEHICLE HANDOVERS (BASTK) */}
        <TabsContent value="handovers" className="space-y-4">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-4 rounded-[20px] bg-card/40 border border-border/40">
            <div className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground font-mono">Status:</span>
              <div className="flex items-center gap-1">
                {['ALL', 'SCHEDULED', 'COMPLETED', 'RESCHEDULED'].map((status) => (
                  <Button
                    key={status}
                    variant={handoverStatusFilter === status ? 'secondary' : 'ghost'}
                    size="sm"
                    onClick={() => setHandoverStatusFilter(status)}
                    className="h-8 rounded-[10px] text-xs font-mono"
                  >
                    {status}
                  </Button>
                ))}
              </div>
            </div>
          </div>

          <div className="rounded-[24px] border border-border/40 bg-card/60 backdrop-blur-sm overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-muted/20 border-b border-border/40 text-xs font-mono uppercase text-muted-foreground">
                  <tr>
                    <th className="py-3.5 px-4">Sales Order</th>
                    <th className="py-3.5 px-4">Pelanggan</th>
                    <th className="py-3.5 px-4">Unit Kendaraan & VIN</th>
                    <th className="py-3.5 px-4">Jadwal BASTK</th>
                    <th className="py-3.5 px-4">Tanggal Aktual</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/30">
                  {isHandoversLoading ? (
                    <tr>
                      <td colSpan={7} className="py-12 text-center text-muted-foreground text-xs font-mono">
                        Memuat data serah terima kendaraan...
                      </td>
                    </tr>
                  ) : handoversList.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-12 text-center text-muted-foreground text-xs font-mono">
                        Belum ada catatan serah terima kendaraan pada filter ini.
                      </td>
                    </tr>
                  ) : (
                    handoversList.map((item: any) => {
                      const isCompleted = item.status === 'COMPLETED';
                      return (
                        <tr key={item.id} className="hover:bg-muted/10 transition-colors">
                          <td className="py-3.5 px-4 font-mono font-medium text-foreground">
                            {item.salesOrder?.orderNumber || `#SO-${item.salesOrderId}`}
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="font-medium text-foreground">
                              {item.salesOrder?.customer?.fullName || '-'}
                            </div>
                            <div className="text-xs text-muted-foreground font-mono">
                              {item.salesOrder?.customer?.phone || ''}
                            </div>
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="font-medium text-foreground">
                              {item.vehicle?.variant?.model?.brand?.name} {item.vehicle?.variant?.model?.name}
                            </div>
                            <div className="text-xs text-muted-foreground font-mono">
                              VIN: {item.vehicle?.vin || '-'}
                            </div>
                          </td>
                          <td className="py-3.5 px-4 font-mono text-xs">
                            {new Date(item.scheduledDate).toLocaleDateString('id-ID', {
                              day: '2-digit',
                              month: 'short',
                              year: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </td>
                          <td className="py-3.5 px-4 font-mono text-xs text-muted-foreground">
                            {item.actualHandoverDate
                              ? new Date(item.actualHandoverDate).toLocaleDateString('id-ID', {
                                  day: '2-digit',
                                  month: 'short',
                                  year: 'numeric',
                                })
                              : '-'}
                          </td>
                          <td className="py-3.5 px-4">
                            <Badge
                              variant={isCompleted ? 'default' : 'outline'}
                              className={
                                isCompleted
                                  ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20 font-mono text-[11px]'
                                  : 'bg-amber-500/10 text-amber-400 border-amber-500/20 font-mono text-[11px]'
                              }
                            >
                              {item.status}
                            </Badge>
                          </td>
                          <td className="py-3.5 px-4 text-right">
                            {!isCompleted ? (
                              <Button
                                size="sm"
                                onClick={() => handleOpenChecklistModal(item)}
                                className="h-8 rounded-[10px] text-xs bg-emerald-600 hover:bg-emerald-700 text-white font-medium"
                              >
                                <FileCheck className="w-3.5 h-3.5 mr-1.5" />
                                BASTK Checklist
                              </Button>
                            ) : (
                              <Badge variant="outline" className="text-[11px] font-mono text-muted-foreground">
                                Selesai
                              </Badge>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </TabsContent>

        {/* TAB 2: WARRANTIES */}
        <TabsContent value="warranties" className="space-y-4">
          <div className="rounded-[24px] border border-border/40 bg-card/60 backdrop-blur-sm overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-muted/20 border-b border-border/40 text-xs font-mono uppercase text-muted-foreground">
                  <tr>
                    <th className="py-3.5 px-4">Kode Garansi</th>
                    <th className="py-3.5 px-4">Kendaraan</th>
                    <th className="py-3.5 px-4">VIN Number</th>
                    <th className="py-3.5 px-4">Periode Berlaku</th>
                    <th className="py-3.5 px-4">Batas Jarak Tempuh</th>
                    <th className="py-3.5 px-4">Status Garansi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/30">
                  {isWarrantiesLoading ? (
                    <tr>
                      <td colSpan={6} className="py-12 text-center text-muted-foreground text-xs font-mono">
                        Memuat data sertifikat garansi...
                      </td>
                    </tr>
                  ) : warrantiesList.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-12 text-center text-muted-foreground text-xs font-mono">
                        Belum ada sertifikat garansi aktif yang diterbitkan.
                      </td>
                    </tr>
                  ) : (
                    warrantiesList.map((item: any) => (
                      <tr key={item.id} className="hover:bg-muted/10 transition-colors">
                        <td className="py-3.5 px-4 font-mono font-medium text-foreground">
                          {item.warrantyCode}
                        </td>
                        <td className="py-3.5 px-4 font-medium text-foreground">
                          {item.vehicle?.variant?.model?.brand?.name} {item.vehicle?.variant?.model?.name}
                        </td>
                        <td className="py-3.5 px-4 font-mono text-xs text-muted-foreground">
                          {item.vehicle?.vin}
                        </td>
                        <td className="py-3.5 px-4 font-mono text-xs">
                          {new Date(item.startDate).toLocaleDateString('id-ID')} s.d.{' '}
                          {new Date(item.endDate).toLocaleDateString('id-ID')} ({item.durationMonths} Bulan)
                        </td>
                        <td className="py-3.5 px-4 font-mono text-xs">
                          {item.maxMileage.toLocaleString('id-ID')} KM
                        </td>
                        <td className="py-3.5 px-4">
                          <Badge
                            variant="outline"
                            className="bg-emerald-500/10 text-emerald-400 border-emerald-500/20 font-mono text-[11px]"
                          >
                            {item.status}
                          </Badge>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </TabsContent>

        {/* TAB 3: SERVICE REMINDERS */}
        <TabsContent value="reminders" className="space-y-4">
          <div className="flex items-center justify-between p-4 rounded-[20px] bg-card/40 border border-border/40">
            <p className="text-xs text-muted-foreground font-mono">
              Kalender otomatis pengingat servis pertama (1.000 KM) & servis berkala pelanggan
            </p>
            <Button
              size="sm"
              onClick={() => setIsReminderModalOpen(true)}
              className="rounded-[12px] bg-zinc-800 text-zinc-100 hover:bg-zinc-700 text-xs"
            >
              <Plus className="w-3.5 h-3.5 mr-1.5" />
              Tambah Reminder Manual
            </Button>
          </div>

          <div className="rounded-[24px] border border-border/40 bg-card/60 backdrop-blur-sm overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-muted/20 border-b border-border/40 text-xs font-mono uppercase text-muted-foreground">
                  <tr>
                    <th className="py-3.5 px-4">Pelanggan</th>
                    <th className="py-3.5 px-4">Kontak / Telepon</th>
                    <th className="py-3.5 px-4">Tanggal Pengingat</th>
                    <th className="py-3.5 px-4">Target Kilometer</th>
                    <th className="py-3.5 px-4">Catatan Servis</th>
                    <th className="py-3.5 px-4">Status Kirim</th>
                    <th className="py-3.5 px-4 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/30">
                  {isRemindersLoading ? (
                    <tr>
                      <td colSpan={7} className="py-12 text-center text-muted-foreground text-xs font-mono">
                        Memuat data pengingat servis...
                      </td>
                    </tr>
                  ) : remindersList.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-12 text-center text-muted-foreground text-xs font-mono">
                        Belum ada jadwal pengingat servis berkala.
                      </td>
                    </tr>
                  ) : (
                    remindersList.map((item: any) => (
                      <tr key={item.id} className="hover:bg-muted/10 transition-colors">
                        <td className="py-3.5 px-4 font-medium text-foreground">
                          {item.customer?.fullName || `Customer #${item.customerId}`}
                        </td>
                        <td className="py-3.5 px-4 font-mono text-xs text-muted-foreground">
                          {item.customer?.phone || '-'}
                        </td>
                        <td className="py-3.5 px-4 font-mono text-xs">
                          {new Date(item.reminderDate).toLocaleDateString('id-ID', {
                            day: '2-digit',
                            month: 'short',
                            year: 'numeric',
                          })}
                        </td>
                        <td className="py-3.5 px-4 font-mono text-xs font-medium text-foreground">
                          {item.serviceMileage?.toLocaleString('id-ID')} KM
                        </td>
                        <td className="py-3.5 px-4 text-xs text-muted-foreground max-w-xs truncate">
                          {item.reminderNotes}
                        </td>
                        <td className="py-3.5 px-4">
                          <Badge
                            variant={item.isSent ? 'default' : 'outline'}
                            className={
                              item.isSent
                                ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20 font-mono text-[11px]'
                                : 'bg-purple-500/10 text-purple-400 border-purple-500/20 font-mono text-[11px]'
                            }
                          >
                            {item.isSent ? 'Terkirim' : 'Menunggu Kirim'}
                          </Badge>
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          {!item.isSent && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => sendReminderMutation.mutate(item.id)}
                              disabled={sendReminderMutation.isPending}
                              className="h-8 rounded-[10px] text-xs font-mono border-purple-500/30 hover:bg-purple-500/10 text-purple-400"
                            >
                              <Send className="w-3.5 h-3.5 mr-1.5" />
                              Kirim WA
                            </Button>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </TabsContent>
      </Tabs>

      {/* DIALOG 1: DIGITAL CHECKLIST 10-TITIK INSPEKSI BASTK */}
      <Dialog
        open={!!selectedHandoverForChecklist}
        onOpenChange={(open) => !open && setSelectedHandoverForChecklist(null)}
      >
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto rounded-[28px] border-border/60 bg-card p-6">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold font-serif text-foreground flex items-center gap-2">
              <FileCheck className="w-5 h-5 text-emerald-400" />
              {t('afterSales.checklistModalTitle')}
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Verifikasi kelengkapan unit fisik, dokumen legalitas, dan edukasi konsumen sebelum penyerahan kunci resmi.
            </DialogDescription>
          </DialogHeader>

          {selectedHandoverForChecklist && (
            <div className="space-y-6 py-2">
              {/* Info Unit */}
              <div className="p-4 rounded-[18px] bg-muted/20 border border-border/40 grid grid-cols-2 gap-3 text-xs font-mono">
                <div>
                  <span className="text-muted-foreground">Customer:</span>
                  <p className="font-semibold text-foreground">
                    {selectedHandoverForChecklist.salesOrder?.customer?.fullName}
                  </p>
                </div>
                <div>
                  <span className="text-muted-foreground">Sales Order:</span>
                  <p className="font-semibold text-foreground">
                    {selectedHandoverForChecklist.salesOrder?.orderNumber}
                  </p>
                </div>
                <div>
                  <span className="text-muted-foreground">Kendaraan:</span>
                  <p className="font-semibold text-foreground">
                    {selectedHandoverForChecklist.vehicle?.variant?.model?.brand?.name}{' '}
                    {selectedHandoverForChecklist.vehicle?.variant?.model?.name}
                  </p>
                </div>
                <div>
                  <span className="text-muted-foreground">VIN:</span>
                  <p className="font-semibold text-foreground">
                    {selectedHandoverForChecklist.vehicle?.vin}
                  </p>
                </div>
              </div>

              {/* 10-Point Checklist Items */}
              <div className="space-y-3">
                <h4 className="text-xs font-mono font-bold uppercase tracking-wider text-muted-foreground">
                  Protokol 10 Titik Serah Terima:
                </h4>

                {[
                  { key: 'cleanliness', label: t('afterSales.cleanliness') },
                  { key: 'toolKit', label: t('afterSales.toolKit') },
                  { key: 'registrationDoc', label: t('afterSales.registrationDoc') },
                  { key: 'duplicateKeys', label: t('afterSales.duplicateKeys') },
                  { key: 'manualBook', label: t('afterSales.manualBook') },
                  { key: 'firstAidKit', label: t('afterSales.firstAidKit') },
                  { key: 'fuelQuarter', label: t('afterSales.fuelQuarter') },
                  { key: 'featureDemo', label: t('afterSales.featureDemo') },
                  { key: 'physicalInspection', label: t('afterSales.physicalInspection') },
                  { key: 'signCustomer', label: t('afterSales.signCustomer') },
                ].map(({ key, label }) => (
                  <label
                    key={key}
                    onClick={() => handleToggleChecklist(key)}
                    className="flex items-start gap-3 p-3 rounded-[14px] bg-card/60 border border-border/40 hover:bg-muted/10 cursor-pointer transition-colors"
                  >
                    <Checkbox
                      checked={checklist[key]}
                      onCheckedChange={() => handleToggleChecklist(key)}
                      className="mt-0.5 rounded-[6px]"
                    />
                    <span className="text-xs font-medium text-foreground leading-relaxed select-none">
                      {label}
                    </span>
                  </label>
                ))}
              </div>

              {/* Catatan Tambahan */}
              <div className="space-y-2">
                <label className="text-xs font-mono text-muted-foreground">
                  Catatan Tambahan Serah Terima:
                </label>
                <Textarea
                  value={handoverNotes}
                  onChange={(e) => setHandoverNotes(e.target.value)}
                  placeholder="Catatan kondisi unit, aksesoris terpasang, atau pesan khusus konsumen..."
                  className="rounded-[14px] text-xs"
                  rows={3}
                />
              </div>

              {!allChecklistItemsChecked && (
                <div className="p-3 rounded-[12px] bg-amber-500/10 border border-amber-500/20 flex items-center gap-2 text-xs text-amber-400">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>Harap centang seluruh 10 item checklist sebelum menyelesaikan BASTK.</span>
                </div>
              )}
            </div>
          )}

          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              variant="outline"
              onClick={() => setSelectedHandoverForChecklist(null)}
              className="rounded-[14px] text-xs"
            >
              Batal
            </Button>
            <Button
              onClick={handleSaveChecklist}
              disabled={!allChecklistItemsChecked || completeMutation.isPending}
              className="rounded-[14px] text-xs bg-emerald-600 hover:bg-emerald-700 text-white font-medium"
            >
              {completeMutation.isPending ? 'Memproses BASTK...' : t('afterSales.completeHandoverBtn')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* DIALOG 2: SCHEDULE NEW HANDOVER */}
      <Dialog open={isScheduleModalOpen} onOpenChange={setIsScheduleModalOpen}>
        <DialogContent className="max-w-md rounded-[28px] border-border/60 bg-card p-6">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold font-serif text-foreground">
              {t('afterSales.scheduleNew')}
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Masukkan ID Sales Order yang telah lunas untuk menjadwalkan BASTK serah terima fisik.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleScheduleSubmit} className="space-y-4 py-2">
            <div className="space-y-1.5">
              <label className="text-xs font-mono text-muted-foreground">ID Sales Order (Lunas):</label>
              <Input
                type="number"
                placeholder="Contoh: 1"
                value={scheduleSalesOrderId}
                onChange={(e) => setScheduleSalesOrderId(e.target.value)}
                required
                className="rounded-[12px] text-xs font-mono"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-mono text-muted-foreground">Rencana Tanggal & Jam BASTK:</label>
              <Input
                type="datetime-local"
                value={scheduleDate}
                onChange={(e) => setScheduleDate(e.target.value)}
                required
                className="rounded-[12px] text-xs font-mono"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-mono text-muted-foreground">Catatan Persiapan Serah Terima:</label>
              <Textarea
                placeholder="Persiapan plat nomor, poles akhir showroom, pemasangan kaca film..."
                value={scheduleNotes}
                onChange={(e) => setScheduleNotes(e.target.value)}
                className="rounded-[12px] text-xs"
                rows={3}
              />
            </div>

            <DialogFooter className="pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsScheduleModalOpen(false)}
                className="rounded-[14px] text-xs"
              >
                Batal
              </Button>
              <Button
                type="submit"
                disabled={scheduleMutation.isPending}
                className="rounded-[14px] text-xs bg-[#18181B] dark:bg-[#FAFAFA] text-[#FAFAFA] dark:text-[#18181B]"
              >
                {scheduleMutation.isPending ? 'Menyimpan...' : 'Daftarkan Jadwal BASTK'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* DIALOG 3: TAMBAH REMINDER MANUAL */}
      <Dialog open={isReminderModalOpen} onOpenChange={setIsReminderModalOpen}>
        <DialogContent className="max-w-md rounded-[28px] border-border/60 bg-card p-6">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold font-serif text-foreground">
              Tambah Pengingat Servis Manual
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Jadwalkan pemberitahuan servis berkala untuk pelanggan purna jual.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleManualReminderSubmit} className="space-y-4 py-2">
            <div className="space-y-1.5">
              <label className="text-xs font-mono text-muted-foreground">ID Customer:</label>
              <Input
                type="number"
                placeholder="Contoh: 1"
                value={reminderCustomerId}
                onChange={(e) => setReminderCustomerId(e.target.value)}
                required
                className="rounded-[12px] text-xs font-mono"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-mono text-muted-foreground">Tanggal Pengingat:</label>
              <Input
                type="date"
                value={reminderDate}
                onChange={(e) => setReminderDate(e.target.value)}
                required
                className="rounded-[12px] text-xs font-mono"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-mono text-muted-foreground">Target Kilometer Servis (KM):</label>
              <Input
                type="number"
                value={reminderMileage}
                onChange={(e) => setReminderMileage(e.target.value)}
                required
                className="rounded-[12px] text-xs font-mono"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-mono text-muted-foreground">Catatan / Pesan Pengingat:</label>
              <Textarea
                placeholder="Servis berkala 10.000 KM atau 6 bulan (ganti oli mesin, tune up, rotasi ban)..."
                value={reminderNotes}
                onChange={(e) => setReminderNotes(e.target.value)}
                required
                className="rounded-[12px] text-xs"
                rows={3}
              />
            </div>

            <DialogFooter className="pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsReminderModalOpen(false)}
                className="rounded-[14px] text-xs"
              >
                Batal
              </Button>
              <Button
                type="submit"
                disabled={manualReminderMutation.isPending}
                className="rounded-[14px] text-xs bg-[#18181B] dark:bg-[#FAFAFA] text-[#FAFAFA] dark:text-[#18181B]"
              >
                {manualReminderMutation.isPending ? 'Menyimpan...' : 'Jadwalkan Pengingat'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};
