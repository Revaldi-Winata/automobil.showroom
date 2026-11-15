import React, { useState, useEffect, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { afterSalesApi, CompleteHandoverPayload } from '../../services/api';
import { Card, CardContent } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '../../components/ui/tabs';
import { Badge } from '../../components/ui/badge';
import {
  Table,
  TableHeader,
  TableRow,
  TableHead,
  TableBody,
  TableCell,
} from '../../components/ui/table';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../components/ui/select';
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
  Plus,
  Send,
  FileCheck,
  AlertCircle,
  Search,
  Filter,
  FileText,
  Printer,
  X,
  Phone,
  User,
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

  const salesOrderIdParam = searchParams.get('salesOrderId');
  const actionParam = searchParams.get('action');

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

  const [searchQuery, setSearchQuery] = useState<string>('');
  const [handoverStatusFilter, setHandoverStatusFilter] = useState<string>('ALL');

  // Modal States
  const [selectedHandoverForChecklist, setSelectedHandoverForChecklist] = useState<any>(null);
  const [viewingHandoverDoc, setViewingHandoverDoc] = useState<any>(null);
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
  const [scheduleSalesOrderId, setScheduleSalesOrderId] = useState(salesOrderIdParam || '');
  const [scheduleDate, setScheduleDate] = useState('');
  const [scheduleNotes, setScheduleNotes] = useState('');

  // Auto-open schedule modal if navigated from OrdersPage with action=schedule
  useEffect(() => {
    if (actionParam === 'schedule') {
      if (salesOrderIdParam) {
        setScheduleSalesOrderId(salesOrderIdParam);
      }
      setIsScheduleModalOpen(true);
    }
  }, [actionParam, salesOrderIdParam]);

  // Form State for Manual Reminder
  const [reminderCustomerId, setReminderCustomerId] = useState('');
  const [reminderDate, setReminderDate] = useState('');
  const [reminderMileage, setReminderMileage] = useState('10000');
  const [reminderNotes, setReminderNotes] = useState('');

  // Queries
  const { data: summaryData } = useQuery({
    queryKey: ['after-sales-summary'],
    queryFn: () => afterSalesApi.getSummary(),
  });

  const { data: eligibleOrdersData } = useQuery({
    queryKey: ['after-sales-eligible-orders'],
    queryFn: () => afterSalesApi.getEligibleOrders(),
    enabled: isScheduleModalOpen,
  });
  const eligibleOrders: any[] = eligibleOrdersData?.data || [];

  const { data: handoversData, isLoading: isHandoversLoading } = useQuery({
    queryKey: ['after-sales-handovers', handoverStatusFilter],
    queryFn: () =>
      afterSalesApi.getHandovers(
        handoverStatusFilter === 'ALL' ? undefined : { status: handoverStatusFilter },
      ),
  });

  const { data: warrantiesData, isLoading: isWarrantiesLoading } = useQuery({
    queryKey: ['after-sales-warranties'],
    queryFn: () => afterSalesApi.getWarranties(),
  });

  const { data: remindersData, isLoading: isRemindersLoading } = useQuery({
    queryKey: ['after-sales-reminders'],
    queryFn: () => afterSalesApi.getReminders(),
  });

  // Selected Order for Handover preview
  const selectedEligibleOrder = useMemo(() => {
    if (!scheduleSalesOrderId) return null;
    return eligibleOrders.find((o) => String(o.id) === String(scheduleSalesOrderId)) || null;
  }, [eligibleOrders, scheduleSalesOrderId]);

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
      queryClient.invalidateQueries({ queryKey: ['after-sales-eligible-orders'] });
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
      queryClient.invalidateQueries({ queryKey: ['after-sales-eligible-orders'] });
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

  const handleSendWhatsAppReminder = (item: any) => {
    const phone = item.customer?.phone || '';
    let cleanPhone = phone.replace(/\D/g, '');
    if (cleanPhone.startsWith('0')) {
      cleanPhone = '62' + cleanPhone.slice(1);
    }
    const custName = item.customer?.fullName || 'Bapak/Ibu';
    const targetKm = item.serviceMileage ? `${item.serviceMileage.toLocaleString('id-ID')} KM` : 'berkala';
    const dateStr = new Date(item.reminderDate).toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
    const msg = `Halo ${custName}, ini pengingat servis dari AutoMobil Dealership untuk kendaraan Anda. Jadwal servis berkala ${targetKm} jatuh pada tanggal ${dateStr}. Catatan: "${item.reminderNotes}". Silakan konfirmasi jika ingin reservasi bengkel. Terima kasih!`;

    if (cleanPhone) {
      window.open(`https://wa.me/${cleanPhone}?text=${encodeURIComponent(msg)}`, '_blank');
    }
    sendReminderMutation.mutate(item.id);
  };

  const summary = (summaryData?.data || summaryData) || {
    totalCompleted: 0,
    totalScheduled: 0,
    activeWarranties: 0,
    pendingReminders: 0,
  };

  const handoversList = Array.isArray(handoversData?.data)
    ? handoversData.data
    : Array.isArray(handoversData)
    ? handoversData
    : [];
  const warrantiesList = Array.isArray(warrantiesData?.data)
    ? warrantiesData.data
    : Array.isArray(warrantiesData)
    ? warrantiesData
    : [];
  const remindersList = Array.isArray(remindersData?.data)
    ? remindersData.data
    : Array.isArray(remindersData)
    ? remindersData
    : [];

  // Filtered lists by searchQuery
  const filteredHandovers = useMemo(() => {
    return handoversList.filter((item: any) => {
      const q = searchQuery.toLowerCase().trim();
      if (!q) return true;
      const orderNo = (item.salesOrder?.orderNumber || '').toLowerCase();
      const custName = (item.salesOrder?.customer?.fullName || '').toLowerCase();
      const custPhone = item.salesOrder?.customer?.phone || '';
      const vin = (item.vehicle?.vin || '').toLowerCase();
      const model = (item.vehicle?.variant?.model?.name || '').toLowerCase();
      return orderNo.includes(q) || custName.includes(q) || custPhone.includes(q) || vin.includes(q) || model.includes(q);
    });
  }, [handoversList, searchQuery]);

  const filteredWarranties = useMemo(() => {
    return warrantiesList.filter((item: any) => {
      const q = searchQuery.toLowerCase().trim();
      if (!q) return true;
      const code = (item.warrantyCode || '').toLowerCase();
      const vin = (item.vehicle?.vin || '').toLowerCase();
      const model = (item.vehicle?.variant?.model?.name || '').toLowerCase();
      return code.includes(q) || vin.includes(q) || model.includes(q);
    });
  }, [warrantiesList, searchQuery]);

  const filteredReminders = useMemo(() => {
    return remindersList.filter((item: any) => {
      const q = searchQuery.toLowerCase().trim();
      if (!q) return true;
      const custName = (item.customer?.fullName || '').toLowerCase();
      const custPhone = item.customer?.phone || '';
      const notes = (item.reminderNotes || '').toLowerCase();
      return custName.includes(q) || custPhone.includes(q) || notes.includes(q);
    });
  }, [remindersList, searchQuery]);

  const handleOpenChecklistModal = (handover: any) => {
    setSelectedHandoverForChecklist(handover);
    setChecklist({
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
    setHandoverNotes('');
    setCustomerSignature('SIGNED_DIGITALLY_ON_DELIVERY');
  };

  const handleToggleChecklist = (key: string) => {
    setChecklist((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleSaveChecklist = () => {
    if (!selectedHandoverForChecklist) return;

    const allChecked = Object.keys(checklist).length >= 10 && Object.values(checklist).every(Boolean);
    if (!allChecked) {
      toast.error('Seluruh 10 titik inspeksi BASTK wajib diverifikasi dan dicentang sebelum serah terima unit!');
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
      toast.error('Harap pilih Surat Pesanan (SPK Lunas) dan tentukan tanggal serah terima.');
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

  const checkedCount = Object.values(checklist).filter(Boolean).length;
  const allChecklistItemsChecked = Object.keys(checklist).length >= 10 && checkedCount >= 10;

  return (
    <div className="space-y-5">
      {/* 1. Header & Quick Actions */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-foreground">
            Serah Terima & Garansi
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5 max-w-2xl leading-relaxed">
            {t('afterSales.subtitle', 'Pusat penerbitan BASTK, sertifikat garansi resmi, dan monitoring berkala servis dealer.')}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Button
            onClick={() => setIsScheduleModalOpen(true)}
            size="sm"
            className="rounded-lg text-xs font-semibold h-9 px-3.5 bg-primary hover:bg-primary/90 text-primary-foreground shadow-xs flex items-center gap-1.5"
          >
            <Plus className="h-4 w-4" />
            {t('afterSales.scheduleNew', 'Jadwalkan BASTK')}
          </Button>
        </div>
      </div>

      {/* 2. KPI Telemetry Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
        <Card className="rounded-[14px] bg-card border border-border/80 p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              Unit Resmi Diserahkan
            </span>
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-bold font-mono tracking-tight mt-2 text-foreground">
            {summary.totalCompleted ?? 0}
          </div>
        </Card>

        <Card className="rounded-[14px] bg-card border border-border/80 p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              Menunggu BASTK
            </span>
            <Clock className="h-4 w-4 text-amber-600" />
          </div>
          <div className="text-2xl font-bold font-mono tracking-tight mt-2 text-amber-600">
            {summary.totalScheduled ?? summary.scheduledHandovers ?? 0}
          </div>
        </Card>

        <Card className="rounded-[14px] bg-card border border-border/80 p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              Sertifikat Garansi Aktif
            </span>
            <ShieldCheck className="h-4 w-4 text-blue-600" />
          </div>
          <div className="text-2xl font-bold font-mono tracking-tight mt-2 text-blue-600">
            {summary.activeWarranties ?? 0}
          </div>
        </Card>

        <Card className="rounded-[14px] bg-card border border-border/80 p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              Antrean Pengingat Servis
            </span>
            <Bell className="h-4 w-4 text-purple-600" />
          </div>
          <div className="text-2xl font-bold font-mono tracking-tight mt-2 text-purple-600">
            {summary.pendingReminders ?? 0}
          </div>
        </Card>
      </div>

      {/* 3. Main Tabs Navigation */}
      <Tabs value={activeTab} onValueChange={handleTabChange} className="space-y-4">
        <div className="flex items-center justify-between">
          <TabsList className="h-9 rounded-[10px] bg-muted/60 p-1 border border-border/80">
            <TabsTrigger
              value="handovers"
              className="text-xs rounded-md h-7 px-3 font-semibold data-[state=active]:bg-white data-[state=active]:text-foreground data-[state=active]:shadow-xs"
            >
              <Car className="h-3.5 w-3.5 mr-1.5 text-primary" />
              {t('afterSales.handoversTab', 'Serah Terima (BASTK)')} ({handoversList.length})
            </TabsTrigger>
            <TabsTrigger
              value="warranties"
              className="text-xs rounded-md h-7 px-3 font-semibold data-[state=active]:bg-white data-[state=active]:text-foreground data-[state=active]:shadow-xs"
            >
              <ShieldCheck className="h-3.5 w-3.5 mr-1.5 text-blue-600" />
              {t('afterSales.warrantiesTab', 'Sertifikat Garansi')} ({warrantiesList.length})
            </TabsTrigger>
            <TabsTrigger
              value="reminders"
              className="text-xs rounded-md h-7 px-3 font-semibold data-[state=active]:bg-white data-[state=active]:text-foreground data-[state=active]:shadow-xs"
            >
              <Calendar className="h-3.5 w-3.5 mr-1.5 text-purple-600" />
              {t('afterSales.remindersTab', 'Pengingat Servis')} ({remindersList.length})
            </TabsTrigger>
          </TabsList>
        </div>

        {/* TAB 1: VEHICLE HANDOVERS (BASTK) */}
        <TabsContent value="handovers" className="space-y-4">
          <Card className="rounded-[14px] bg-card border border-border/80 shadow-xs">
            <CardContent className="p-4 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                {/* Search Box di KIRI */}
                <div className="relative w-full sm:w-80">
                  <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input
                    type="text"
                    placeholder="Cari no. SO, pelanggan, VIN, unit..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-9 h-9 text-xs rounded-lg"
                  />
                </div>

                {/* Filter Dropdown Status di KANAN */}
                <div className="w-full sm:w-auto">
                  <Select value={handoverStatusFilter} onValueChange={setHandoverStatusFilter}>
                    <SelectTrigger className="w-full sm:w-56 h-9 rounded-lg text-xs bg-muted/30">
                      <div className="flex items-center gap-2 truncate">
                        <Filter className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                        <SelectValue placeholder="Pilih Status BASTK" />
                      </div>
                    </SelectTrigger>
                    <SelectContent className="rounded-lg">
                      <SelectItem value="ALL">Semua Status BASTK</SelectItem>
                      <SelectItem value="SCHEDULED">Dijadwalkan (Scheduled)</SelectItem>
                      <SelectItem value="COMPLETED">Selesai (Completed)</SelectItem>
                      <SelectItem value="RESCHEDULED">Jadwal Ulang (Rescheduled)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Table Handovers */}
              <div className="rounded-[10px] border border-border/80 overflow-hidden">
                <Table>
                  <TableHeader className="bg-muted/40">
                    <TableRow>
                      <TableHead className="text-[11px] font-bold">Sales Order</TableHead>
                      <TableHead className="text-[11px] font-bold">Pelanggan</TableHead>
                      <TableHead className="text-[11px] font-bold">Unit Kendaraan & VIN</TableHead>
                      <TableHead className="text-[11px] font-bold">Jadwal BASTK</TableHead>
                      <TableHead className="text-[11px] font-bold">Tanggal Aktual</TableHead>
                      <TableHead className="text-[11px] font-bold">Status</TableHead>
                      <TableHead className="text-[11px] font-bold text-right">Aksi</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {isHandoversLoading ? (
                      <TableRow>
                        <TableCell colSpan={7} className="text-center py-12 text-xs font-mono">
                          Memuat data serah terima kendaraan...
                        </TableCell>
                      </TableRow>
                    ) : filteredHandovers.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={7} className="text-center py-12 text-xs text-muted-foreground">
                          Belum ada catatan serah terima kendaraan pada filter ini.
                        </TableCell>
                      </TableRow>
                    ) : (
                      filteredHandovers.map((item: any) => {
                        const isCompleted = item.status === 'COMPLETED';
                        return (
                          <TableRow key={item.id} className="hover:bg-muted/10 transition-colors">
                            <TableCell className="font-mono font-medium text-xs text-foreground select-text">
                              {item.salesOrder?.orderNumber || `#SO-${item.salesOrderId}`}
                            </TableCell>
                            <TableCell>
                              <div className="font-medium text-xs text-foreground">
                                {item.salesOrder?.customer?.fullName || '-'}
                              </div>
                              <div className="text-[11px] text-muted-foreground font-mono select-text">
                                {item.salesOrder?.customer?.phone || ''}
                              </div>
                            </TableCell>
                            <TableCell>
                              <div className="font-medium text-xs text-foreground">
                                {item.vehicle?.variant?.model?.brand?.name} {item.vehicle?.variant?.model?.name}
                              </div>
                              <div className="text-[11px] text-muted-foreground font-mono select-text">
                                VIN: {item.vehicle?.vin || '-'}
                              </div>
                            </TableCell>
                            <TableCell className="font-mono text-xs select-text">
                              {new Date(item.scheduledDate).toLocaleDateString('id-ID', {
                                day: '2-digit',
                                month: 'short',
                                year: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </TableCell>
                            <TableCell className="font-mono text-xs text-muted-foreground select-text">
                              {item.actualHandoverDate
                                ? new Date(item.actualHandoverDate).toLocaleDateString('id-ID', {
                                    day: '2-digit',
                                    month: 'short',
                                    year: 'numeric',
                                  })
                                : '-'}
                            </TableCell>
                            <TableCell>
                              <Badge
                                className={`text-[11px] font-sans rounded-md select-text px-2 py-0.5 font-medium ${
                                  isCompleted
                                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                    : 'bg-amber-50 text-amber-700 border-amber-200'
                                }`}
                              >
                                {isCompleted ? 'Selesai' : 'Dijadwalkan'}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-right">
                              <div className="flex items-center justify-end gap-1.5">
                                {!isCompleted ? (
                                  <Button
                                    size="sm"
                                    onClick={() => handleOpenChecklistModal(item)}
                                    className="h-8 rounded-lg text-xs bg-emerald-600 hover:bg-emerald-700 text-white font-medium"
                                  >
                                    <FileCheck className="w-3.5 h-3.5 mr-1.5" />
                                    BASTK Checklist
                                  </Button>
                                ) : (
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => setViewingHandoverDoc(item)}
                                    className="h-8 rounded-lg text-xs font-semibold text-zinc-800 border-border hover:bg-muted/50"
                                  >
                                    <FileText className="w-3.5 h-3.5 mr-1.5 text-primary" />
                                    Lihat BASTK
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
        </TabsContent>

        {/* TAB 2: WARRANTIES */}
        <TabsContent value="warranties" className="space-y-4">
          <Card className="rounded-[14px] bg-card border border-border/80 shadow-xs">
            <CardContent className="p-4 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                {/* Search Box di KIRI */}
                <div className="relative w-full sm:w-80">
                  <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input
                    type="text"
                    placeholder="Cari kode garansi, VIN, unit..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-9 h-9 text-xs rounded-lg"
                  />
                </div>
              </div>

              {/* Table Warranties */}
              <div className="rounded-[10px] border border-border/80 overflow-hidden">
                <Table>
                  <TableHeader className="bg-muted/40">
                    <TableRow>
                      <TableHead className="text-[11px] font-bold">Kode Garansi</TableHead>
                      <TableHead className="text-[11px] font-bold">Kendaraan</TableHead>
                      <TableHead className="text-[11px] font-bold">VIN Number</TableHead>
                      <TableHead className="text-[11px] font-bold">Periode Berlaku</TableHead>
                      <TableHead className="text-[11px] font-bold">Batas Jarak Tempuh</TableHead>
                      <TableHead className="text-[11px] font-bold">Status Garansi</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {isWarrantiesLoading ? (
                      <TableRow>
                        <TableCell colSpan={6} className="text-center py-12 text-xs font-mono">
                          Memuat data sertifikat garansi...
                        </TableCell>
                      </TableRow>
                    ) : filteredWarranties.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={6} className="text-center py-12 text-xs text-muted-foreground">
                          Belum ada sertifikat garansi aktif yang diterbitkan.
                        </TableCell>
                      </TableRow>
                    ) : (
                      filteredWarranties.map((item: any) => (
                        <TableRow key={item.id} className="hover:bg-muted/10 transition-colors">
                          <TableCell className="font-mono font-medium text-xs text-foreground select-text">
                            {item.warrantyCode}
                          </TableCell>
                          <TableCell className="font-medium text-xs text-foreground">
                            {item.vehicle?.variant?.model?.brand?.name} {item.vehicle?.variant?.model?.name}
                          </TableCell>
                          <TableCell className="font-mono text-xs text-muted-foreground select-text">
                            {item.vehicle?.vin}
                          </TableCell>
                          <TableCell className="font-mono text-xs select-text">
                            {new Date(item.startDate).toLocaleDateString('id-ID')} s.d.{' '}
                            {new Date(item.endDate).toLocaleDateString('id-ID')} ({item.durationMonths} Bulan)
                          </TableCell>
                          <TableCell className="font-mono text-xs select-text">
                            {item.maxMileage?.toLocaleString('id-ID')} KM
                          </TableCell>
                          <TableCell>
                            <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200 text-[11px] font-sans rounded-md select-text px-2 py-0.5 font-medium">
                              {item.status === 'ACTIVE' ? 'Aktif' : item.status}
                            </Badge>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB 3: SERVICE REMINDERS */}
        <TabsContent value="reminders" className="space-y-4">
          <Card className="rounded-[14px] bg-card border border-border/80 shadow-xs">
            <CardContent className="p-4 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                {/* Search Box di KIRI */}
                <div className="relative w-full sm:w-80">
                  <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input
                    type="text"
                    placeholder="Cari pelanggan, no HP, catatan..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-9 h-9 text-xs rounded-lg"
                  />
                </div>

                {/* Tombol Tambah Reminder di KANAN */}
                <div className="w-full sm:w-auto">
                  <Button
                    size="sm"
                    onClick={() => setIsReminderModalOpen(true)}
                    className="rounded-lg h-9 bg-zinc-900 text-zinc-100 hover:bg-zinc-800 text-xs font-semibold px-3"
                  >
                    <Plus className="w-3.5 h-3.5 mr-1.5" />
                    Tambah Reminder Manual
                  </Button>
                </div>
              </div>

              {/* Table Reminders */}
              <div className="rounded-[10px] border border-border/80 overflow-hidden">
                <Table>
                  <TableHeader className="bg-muted/40">
                    <TableRow>
                      <TableHead className="text-[11px] font-bold">Pelanggan</TableHead>
                      <TableHead className="text-[11px] font-bold">Kontak / Telepon</TableHead>
                      <TableHead className="text-[11px] font-bold">Tanggal Pengingat</TableHead>
                      <TableHead className="text-[11px] font-bold">Target Kilometer</TableHead>
                      <TableHead className="text-[11px] font-bold">Catatan Servis</TableHead>
                      <TableHead className="text-[11px] font-bold">Status Kirim</TableHead>
                      <TableHead className="text-[11px] font-bold text-right">Aksi</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {isRemindersLoading ? (
                      <TableRow>
                        <TableCell colSpan={7} className="text-center py-12 text-xs font-mono">
                          Memuat data pengingat servis...
                        </TableCell>
                      </TableRow>
                    ) : filteredReminders.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={7} className="text-center py-12 text-xs text-muted-foreground">
                          Belum ada jadwal pengingat servis berkala.
                        </TableCell>
                      </TableRow>
                    ) : (
                      filteredReminders.map((item: any) => (
                        <TableRow key={item.id} className="hover:bg-muted/10 transition-colors">
                          <TableCell className="font-medium text-xs text-foreground">
                            {item.customer?.fullName || `Customer #${item.customerId}`}
                          </TableCell>
                          <TableCell className="font-mono text-xs text-muted-foreground select-text">
                            {item.customer?.phone || '-'}
                          </TableCell>
                          <TableCell className="font-mono text-xs select-text">
                            {new Date(item.reminderDate).toLocaleDateString('id-ID', {
                              day: '2-digit',
                              month: 'short',
                              year: 'numeric',
                            })}
                          </TableCell>
                          <TableCell className="font-mono text-xs font-medium text-foreground select-text">
                            {item.serviceMileage?.toLocaleString('id-ID')} KM
                          </TableCell>
                          <TableCell className="text-xs text-muted-foreground max-w-xs truncate">
                            {item.reminderNotes}
                          </TableCell>
                          <TableCell>
                            <Badge
                              className={`text-[11px] font-sans rounded-md select-text px-2 py-0.5 font-medium ${
                                item.isSent
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                  : 'bg-purple-50 text-purple-700 border-purple-200'
                              }`}
                            >
                              {item.isSent ? 'Terkirim' : 'Menunggu Kirim'}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right">
                            {!item.isSent && (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleSendWhatsAppReminder(item)}
                                disabled={sendReminderMutation.isPending}
                                className="h-8 rounded-lg text-xs font-mono border-purple-200 hover:bg-purple-50 text-purple-700"
                              >
                                <Send className="w-3.5 h-3.5 mr-1.5" />
                                Kirim WA
                              </Button>
                            )}
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* DIALOG 1: DIGITAL CHECKLIST 10-TITIK INSPEKSI BASTK */}
      <Dialog
        open={!!selectedHandoverForChecklist}
        onOpenChange={(open) => !open && setSelectedHandoverForChecklist(null)}
      >
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto rounded-[14px] border border-border/80 bg-card p-5">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-foreground flex items-center gap-2">
              <FileCheck className="w-5 h-5 text-emerald-600" />
              {t('afterSales.checklistModalTitle', 'Inspeksi & Berita Acara Serah Terima Kendaraan (BASTK)')}
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Verifikasi kelengkapan unit fisik, dokumen legalitas, dan edukasi konsumen sebelum penyerahan kunci resmi.
            </DialogDescription>
          </DialogHeader>

          {selectedHandoverForChecklist && (
            <div className="space-y-5 py-2">
              {/* Info Unit */}
              <div className="p-3.5 rounded-[10px] bg-muted/40 border border-border/70 grid grid-cols-2 gap-3 text-xs">
                <div>
                  <span className="text-muted-foreground text-[11px]">Customer:</span>
                  <p className="font-semibold text-foreground">
                    {selectedHandoverForChecklist.salesOrder?.customer?.fullName}
                  </p>
                </div>
                <div>
                  <span className="text-muted-foreground text-[11px]">Sales Order:</span>
                  <p className="font-semibold text-foreground font-mono select-text">
                    {selectedHandoverForChecklist.salesOrder?.orderNumber}
                  </p>
                </div>
                <div>
                  <span className="text-muted-foreground text-[11px]">Kendaraan:</span>
                  <p className="font-semibold text-foreground">
                    {selectedHandoverForChecklist.vehicle?.variant?.model?.brand?.name}{' '}
                    {selectedHandoverForChecklist.vehicle?.variant?.model?.name}
                  </p>
                </div>
                <div>
                  <span className="text-muted-foreground text-[11px]">VIN:</span>
                  <p className="font-semibold text-foreground font-mono select-text">
                    {selectedHandoverForChecklist.vehicle?.vin}
                  </p>
                </div>
              </div>

              {/* 10-Point Checklist Items */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-mono font-bold uppercase tracking-wider text-muted-foreground">
                    Protokol 10 Titik Serah Terima:
                  </h4>
                  <Badge
                    variant="outline"
                    className={`text-[11px] font-mono px-2 py-0.5 rounded-md font-medium select-text ${
                      allChecklistItemsChecked
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : 'bg-amber-50 text-amber-700 border-amber-200'
                    }`}
                  >
                    {checkedCount} / 10 Terverifikasi
                  </Badge>
                </div>

                <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1">
                  {[
                    { key: 'cleanliness', label: t('afterSales.cleanliness', 'Kebersihan interior & poles eksterior unit kendaraan sempurna') },
                    { key: 'toolKit', label: t('afterSales.toolKit', 'Perlengkapan darurat (Tool kit, dongkrak, segitiga pengaman) lengkap') },
                    { key: 'registrationDoc', label: t('afterSales.registrationDoc', 'Dokumen legalitas fisik (Faktur asli, STNK / Surat Jalan) terverifikasi') },
                    { key: 'duplicateKeys', label: t('afterSales.duplicateKeys', 'Kunci kontak cadangan (2 unit remote/smart key) diserahkan lengkap') },
                    { key: 'manualBook', label: t('afterSales.manualBook', 'Buku manual kepemilikan dan buku riwayat servis resmi dealer') },
                    { key: 'firstAidKit', label: t('afterSales.firstAidKit', 'Kotak P3K standar keselamatan kendaraan bermotor') },
                    { key: 'fuelQuarter', label: t('afterSales.fuelQuarter', 'Bahan bakar unit minimal terisi 1/4 tangki sebelum serah terima') },
                    { key: 'featureDemo', label: t('afterSales.featureDemo', 'Edukasi dan demonstrasi seluruh fitur kemudi & infotainment kepada pemilik') },
                    { key: 'physicalInspection', label: t('afterSales.physicalInspection', 'Pemeriksaan fisik bersama bodi bebas baret & interior bebas cacat') },
                    { key: 'signCustomer', label: t('afterSales.signCustomer', 'Verifikasi identitas dan tanda tangan penerimaan unit oleh pemilik') },
                  ].map(({ key, label }) => {
                    const isChecked = !!checklist[key];
                    return (
                      <div
                        key={key}
                        onClick={() => handleToggleChecklist(key)}
                        className={`flex items-start gap-3 p-3 rounded-lg border transition-colors cursor-pointer select-none ${
                          isChecked
                            ? 'bg-emerald-50/70 border-emerald-300'
                            : 'bg-card border-border/70 hover:bg-muted/40'
                        }`}
                      >
                        <Checkbox
                          checked={isChecked}
                          onCheckedChange={() => handleToggleChecklist(key)}
                          onClick={(e) => e.stopPropagation()}
                          className="mt-0.5 rounded"
                        />
                        <span
                          className={`text-xs font-medium leading-relaxed flex-1 ${
                            isChecked ? 'text-emerald-950 font-semibold' : 'text-foreground'
                          }`}
                        >
                          {label}
                        </span>
                        {isChecked && (
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Catatan Tambahan */}
              <div className="space-y-1.5">
                <label className="text-xs font-mono text-muted-foreground">
                  Catatan Tambahan Serah Terima:
                </label>
                <Textarea
                  value={handoverNotes}
                  onChange={(e) => setHandoverNotes(e.target.value)}
                  placeholder="Catatan kondisi unit, aksesoris terpasang, atau pesan khusus konsumen..."
                  className="rounded-lg text-xs"
                  rows={3}
                />
              </div>

              {!allChecklistItemsChecked && (
                <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 flex items-center gap-2 text-xs text-amber-700">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>
                    Tombol BASTK terkunci. Centang seluruh 10 item protokol pemeriksaan fisik di atas untuk menyelesaikan penyerahan.
                  </span>
                </div>
              )}
            </div>
          )}

          <DialogFooter className="gap-2 sm:gap-0 pt-2 border-t border-border/50">
            <Button
              variant="outline"
              onClick={() => setSelectedHandoverForChecklist(null)}
              className="rounded-lg text-xs h-9"
            >
              Batal
            </Button>
            <Button
              onClick={handleSaveChecklist}
              disabled={!allChecklistItemsChecked || completeMutation.isPending}
              className={`rounded-lg text-xs font-semibold h-9 transition-all ${
                allChecklistItemsChecked
                  ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs'
                  : 'bg-zinc-200 text-zinc-400 cursor-not-allowed'
              }`}
            >
              {completeMutation.isPending ? 'Memproses BASTK...' : t('afterSales.completeHandoverBtn', 'Terbitkan BASTK & Sertifikat Garansi')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* DIALOG 2: SCHEDULE NEW HANDOVER (WITH PAID SPK DROPDOWN) */}
      <Dialog open={isScheduleModalOpen} onOpenChange={setIsScheduleModalOpen}>
        <DialogContent className="max-w-lg rounded-[14px] border border-border/80 bg-card p-5">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-foreground">
              {t('afterSales.scheduleNew', 'Jadwalkan BASTK')}
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Pilih Surat Pesanan (SPK) berstatus Lunas (PAID) untuk mendaftarkan jadwal serah terima fisik unit kendaraan.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleScheduleSubmit} className="space-y-4 py-2">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-foreground">
                Surat Pesanan Kendaraan (SPK Lunas):
              </label>
              {eligibleOrders.length === 0 && !scheduleSalesOrderId ? (
                <div className="p-3 rounded-lg bg-amber-50 text-amber-800 border border-amber-200 text-xs">
                  Tidak ada berkas SPK yang berstatus Lunas (PAID) yang belum dijadwalkan BASTK.
                </div>
              ) : (
                <Select
                  value={scheduleSalesOrderId}
                  onValueChange={(val) => setScheduleSalesOrderId(val)}
                >
                  <SelectTrigger className="w-full h-9 rounded-lg text-xs bg-background border-border/80">
                    <SelectValue placeholder="-- Pilih SPK Siap Serah Terima --" />
                  </SelectTrigger>
                  <SelectContent className="rounded-lg">
                    {eligibleOrders.map((ord: any) => (
                      <SelectItem key={ord.id} value={String(ord.id)} className="text-xs">
                        {ord.orderNumber} • {ord.customer?.fullName} • {ord.vehicle?.variant?.model?.name} ({ord.vehicle?.plateNumber || ord.vehicle?.vin})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </div>

            {/* Selected Order Summary Card */}
            {selectedEligibleOrder && (
              <div className="p-3.5 rounded-[10px] bg-muted/40 border border-border/70 space-y-2 text-xs">
                <div className="flex items-center justify-between border-b border-border/40 pb-2">
                  <span className="font-semibold text-foreground font-mono select-text">{selectedEligibleOrder.orderNumber}</span>
                  <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200 text-[10px] rounded-md font-medium select-text">
                    LUNAS (PAID)
                  </Badge>
                </div>
                <div className="grid grid-cols-2 gap-2 text-[11px]">
                  <div>
                    <span className="text-muted-foreground">Pelanggan:</span>
                    <p className="font-medium text-foreground">{selectedEligibleOrder.customer?.fullName}</p>
                    <p className="text-muted-foreground font-mono select-text">{selectedEligibleOrder.customer?.phone}</p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Unit:</span>
                    <p className="font-medium text-foreground">
                      {selectedEligibleOrder.vehicle?.variant?.model?.brand?.name} {selectedEligibleOrder.vehicle?.variant?.model?.name}
                    </p>
                    <p className="text-muted-foreground font-mono select-text">VIN: {selectedEligibleOrder.vehicle?.vin}</p>
                  </div>
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              <label className="text-xs font-mono text-muted-foreground">Rencana Tanggal & Jam BASTK:</label>
              <Input
                type="datetime-local"
                value={scheduleDate}
                onChange={(e) => setScheduleDate(e.target.value)}
                required
                className="rounded-lg text-xs font-mono h-9"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-mono text-muted-foreground">Catatan Persiapan Serah Terima:</label>
              <Textarea
                placeholder="Persiapan plat nomor, poles akhir showroom, pemasangan aksesoris kaca film..."
                value={scheduleNotes}
                onChange={(e) => setScheduleNotes(e.target.value)}
                className="rounded-lg text-xs"
                rows={3}
              />
            </div>

            <DialogFooter className="pt-2 border-t border-border/50">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsScheduleModalOpen(false)}
                className="rounded-lg text-xs h-9"
              >
                Batal
              </Button>
              <Button
                type="submit"
                disabled={scheduleMutation.isPending || (!scheduleSalesOrderId && eligibleOrders.length === 0)}
                className="rounded-lg text-xs h-9 bg-primary hover:bg-primary/90 text-primary-foreground font-semibold"
              >
                {scheduleMutation.isPending ? 'Menyimpan...' : 'Daftarkan Jadwal BASTK'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* DIALOG 3: TAMBAH REMINDER MANUAL */}
      <Dialog open={isReminderModalOpen} onOpenChange={setIsReminderModalOpen}>
        <DialogContent className="max-w-md rounded-[14px] border border-border/80 bg-card p-5">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-foreground">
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
                className="rounded-lg text-xs font-mono h-9"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-mono text-muted-foreground">Tanggal Pengingat:</label>
              <Input
                type="date"
                value={reminderDate}
                onChange={(e) => setReminderDate(e.target.value)}
                required
                className="rounded-lg text-xs font-mono h-9"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-mono text-muted-foreground">Target Kilometer Servis (KM):</label>
              <Input
                type="number"
                value={reminderMileage}
                onChange={(e) => setReminderMileage(e.target.value)}
                required
                className="rounded-lg text-xs font-mono h-9"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-mono text-muted-foreground">Catatan / Pesan Pengingat:</label>
              <Textarea
                placeholder="Servis berkala 10.000 KM atau 6 bulan (ganti oli mesin, tune up, rotasi ban)..."
                value={reminderNotes}
                onChange={(e) => setReminderNotes(e.target.value)}
                required
                className="rounded-lg text-xs"
                rows={3}
              />
            </div>

            <DialogFooter className="pt-2 border-t border-border/50">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsReminderModalOpen(false)}
                className="rounded-lg text-xs h-9"
              >
                Batal
              </Button>
              <Button
                type="submit"
                disabled={manualReminderMutation.isPending}
                className="rounded-lg text-xs h-9 bg-primary hover:bg-primary/90 text-primary-foreground font-semibold"
              >
                {manualReminderMutation.isPending ? 'Menyimpan...' : 'Jadwalkan Pengingat'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* DIALOG 4: LIHAT DOKUMEN RESMI BASTK (COMPLETED HANDOVER DETAIL) */}
      <Dialog
        open={!!viewingHandoverDoc}
        onOpenChange={(open) => !open && setViewingHandoverDoc(null)}
      >
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto rounded-[14px] border border-border/80 bg-card p-5">
          <DialogHeader className="border-b border-border/50 pb-3">
            <div className="flex items-center justify-between">
              <div>
                <DialogTitle className="text-lg font-bold text-foreground flex items-center gap-2">
                  <FileText className="w-5 h-5 text-primary" />
                  Berita Acara Serah Terima Kendaraan (BASTK)
                </DialogTitle>
                <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                  Dokumen legal penyerahan fisik unit dari Dealer Resmi kepada Pemilik Sah.
                </DialogDescription>
              </div>
              <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200 text-xs rounded-md font-medium select-text">
                RESMI TERVERIFIKASI
              </Badge>
            </div>
          </DialogHeader>

          {viewingHandoverDoc && (
            <div className="space-y-4 py-3 text-xs">
              {/* Header Info */}
              <div className="grid grid-cols-2 gap-4 p-3.5 rounded-[10px] bg-muted/40 border border-border/70">
                <div>
                  <span className="text-muted-foreground text-[11px]">Nomor Surat Pesanan (SPK):</span>
                  <p className="font-mono font-bold text-foreground text-sm select-text">
                    {viewingHandoverDoc.salesOrder?.orderNumber || `#SO-${viewingHandoverDoc.salesOrderId}`}
                  </p>
                </div>
                <div>
                  <span className="text-muted-foreground text-[11px]">Tanggal Serah Terima Fisik:</span>
                  <p className="font-mono font-bold text-foreground text-sm select-text">
                    {viewingHandoverDoc.actualHandoverDate
                      ? new Date(viewingHandoverDoc.actualHandoverDate).toLocaleDateString('id-ID', {
                          day: 'numeric',
                          month: 'long',
                          year: 'numeric',
                        })
                      : new Date(viewingHandoverDoc.scheduledDate).toLocaleDateString('id-ID', {
                          day: 'numeric',
                          month: 'long',
                          year: 'numeric',
                        })}
                  </p>
                </div>
              </div>

              {/* Data Konsumen & Kendaraan */}
              <div className="grid grid-cols-2 gap-4">
                <div className="p-3.5 rounded-[10px] border border-border/70 bg-card space-y-1">
                  <span className="font-bold text-[11px] uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                    <User className="w-3.5 h-3.5" /> Data Penerima Unit
                  </span>
                  <p className="font-semibold text-foreground text-sm">
                    {viewingHandoverDoc.salesOrder?.customer?.fullName || '-'}
                  </p>
                  <p className="text-muted-foreground font-mono select-text">
                    Telp: {viewingHandoverDoc.salesOrder?.customer?.phone || '-'}
                  </p>
                  <p className="text-muted-foreground">
                    Alamat: {viewingHandoverDoc.salesOrder?.customer?.address || 'Showroom AutoMobil'}
                  </p>
                </div>

                <div className="p-3.5 rounded-[10px] border border-border/70 bg-card space-y-1">
                  <span className="font-bold text-[11px] uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                    <Car className="w-3.5 h-3.5" /> Spesifikasi Unit
                  </span>
                  <p className="font-semibold text-foreground text-sm">
                    {viewingHandoverDoc.vehicle?.variant?.model?.brand?.name}{' '}
                    {viewingHandoverDoc.vehicle?.variant?.model?.name}
                  </p>
                  <p className="text-muted-foreground font-mono select-text">
                    VIN: {viewingHandoverDoc.vehicle?.vin || '-'}
                  </p>
                  <p className="text-muted-foreground font-mono select-text">
                    Warna: {viewingHandoverDoc.vehicle?.color || '-'}
                  </p>
                </div>
              </div>

              {/* Status 10 Titik Inspeksi */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-xs text-foreground uppercase tracking-wider font-mono">
                    Verifikasi Protokol 10 Titik Fisik:
                  </span>
                  <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200 font-mono text-[10px] rounded-md font-medium select-text">
                    10 / 10 Titik Lulus Inspeksi
                  </Badge>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  {[
                    'Kebersihan Interior & Eksterior (Poles)',
                    'Tool Kit & Dongkrak Darurat Lengkap',
                    'Faktur, STNK / Surat Jalan Sementara',
                    'Kunci Cadangan Asli (2 Set)',
                    'Buku Manual & Buku Servis Resmi',
                    'Kotak P3K & Segitiga Pengaman',
                    'Bahan Bakar Minimal Seperempat Tangki',
                    'Demonstrasi Fitur & Edukasi Konsumen',
                    'Inspeksi Fisik Bodi & Cat Bebas Baret',
                    'Tanda Tangan Tanda Terima Konsumen',
                  ].map((label, idx) => (
                    <div
                      key={idx}
                      className="flex items-center gap-2 p-2 rounded-lg bg-emerald-50/60 border border-emerald-200 text-[11px]"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      <span className="font-medium text-emerald-950">{label}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Catatan & Tanda Tangan */}
              <div className="p-3.5 rounded-[10px] bg-muted/30 border border-border/60 space-y-1">
                <span className="text-[11px] text-muted-foreground font-mono">Catatan Khusus BASTK:</span>
                <p className="text-xs text-foreground italic">
                  {viewingHandoverDoc.notes || 'Seluruh kelengkapan unit telah diperiksa bersama dalam kondisi prima dan sempurna.'}
                </p>
                <div className="pt-2 flex items-center justify-between text-[11px] text-muted-foreground font-mono border-t border-border/40 mt-2">
                  <span>Status Verifikasi: Digital Signed on Delivery</span>
                  <span>Garansi Resmi: Aktif (3 Tahun / 100.000 KM)</span>
                </div>
              </div>
            </div>
          )}

          <DialogFooter className="gap-2 sm:gap-0 border-t border-border/50 pt-3">
            <Button
              variant="outline"
              onClick={() => setViewingHandoverDoc(null)}
              className="rounded-lg text-xs h-9"
            >
              Tutup
            </Button>
            <Button
              onClick={() => window.print()}
              className="rounded-lg text-xs h-9 bg-zinc-900 text-zinc-100 hover:bg-zinc-800 flex items-center gap-1.5 font-semibold"
            >
              <Printer className="w-3.5 h-3.5" />
              Cetak Dokumen BASTK
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};
