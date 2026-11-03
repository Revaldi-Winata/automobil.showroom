import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  workshopApi,
  sparePartsApi,
  CreateWorkOrderPayload,
  AddWorkOrderPartPayload,
  CompleteWorkOrderPayload,
  CreateSparePartPayload,
  AdjustStockPayload,
} from '../../services/api';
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
import {
  Wrench,
  Package,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Play,
  XCircle,
  Plus,
  RefreshCw,
  Search,
  History,
  Boxes,
  Users,
} from 'lucide-react';
import { useToast } from '../../context/ToastContext';

export const WorkshopManagementPage: React.FC = () => {
  const { t } = useLanguage();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [searchParams, setSearchParams] = useSearchParams();
  const tabParam = searchParams.get('tab') as 'workOrders' | 'spareParts' | null;
  const [activeTab, setActiveTab] = useState<'workOrders' | 'spareParts'>(
    tabParam && ['workOrders', 'spareParts'].includes(tabParam) ? tabParam : 'workOrders'
  );

  useEffect(() => {
    if (tabParam && ['workOrders', 'spareParts'].includes(tabParam)) {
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
  const [woStatusFilter, setWoStatusFilter] = useState<string>('ALL');
  const [partSearch, setPartSearch] = useState<string>('');

  // Modals state
  const [isCreateWOOpen, setIsCreateWOOpen] = useState(false);
  const [isAddPartOpen, setIsAddPartOpen] = useState(false);
  const [isCompleteWOOpen, setIsCompleteWOOpen] = useState(false);
  const [isCreatePartOpen, setIsCreatePartOpen] = useState(false);
  const [isAdjustStockOpen, setIsAdjustStockOpen] = useState(false);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);

  const [selectedWO, setSelectedWO] = useState<any>(null);
  const [selectedPart, setSelectedPart] = useState<any>(null);

  // Form State: Create Work Order
  const [woCustomerId, setWoCustomerId] = useState('');
  const [woVehicleId, setWoVehicleId] = useState('');
  const [woMechanicId, setWoMechanicId] = useState('');
  const [woMileage, setWoMileage] = useState('');
  const [woComplaint, setWoComplaint] = useState('');
  const [woDate, setWoDate] = useState('');

  // Form State: Add Part to WO
  const [selectedPartId, setSelectedPartId] = useState('');
  const [partQuantity, setPartQuantity] = useState('1');

  // Form State: Complete WO
  const [completeLaborCost, setCompleteLaborCost] = useState('250000');
  const [completeDiagnostic, setCompleteDiagnostic] = useState('');
  const [completeActions, setCompleteActions] = useState('');
  const [completeMileage, setCompleteMileage] = useState('');

  // Form State: Create Spare Part
  const [newPartNumber, setNewPartNumber] = useState('');
  const [newPartName, setNewPartName] = useState('');
  const [newPartCategoryId, setNewPartCategoryId] = useState('');
  const [newPartInitialStock, setNewPartInitialStock] = useState('10');
  const [newPartMinThreshold, setNewPartMinThreshold] = useState('5');
  const [newPartUnitPrice, setNewPartUnitPrice] = useState('150000');
  const [newPartUnitOfMeasure, setNewPartUnitOfMeasure] = useState('PCS');

  // Form State: Adjust Stock
  const [adjustType, setAdjustType] = useState<'RESTOCK' | 'CORRECTION_MANUAL'>('RESTOCK');
  const [adjustDelta, setAdjustDelta] = useState('10');
  const [adjustNote, setAdjustNote] = useState('');

  // Queries
  const { data: summaryData, refetch: refetchSummary } = useQuery({
    queryKey: ['workshop-summary'],
    queryFn: () => workshopApi.getSummary(),
  });

  const { data: mechanicsData } = useQuery({
    queryKey: ['workshop-mechanics'],
    queryFn: () => workshopApi.getMechanics(),
  });

  const { data: workOrdersData, isLoading: isWOLoading, refetch: refetchWOs } = useQuery({
    queryKey: ['workshop-work-orders', woStatusFilter],
    queryFn: () =>
      workshopApi.getWorkOrders(
        woStatusFilter === 'ALL' ? undefined : { status: woStatusFilter },
      ),
  });

  const { data: sparePartsData, isLoading: isPartsLoading, refetch: refetchParts } = useQuery({
    queryKey: ['spare-parts-list', partSearch],
    queryFn: () => sparePartsApi.getSpareParts({ search: partSearch || undefined }),
  });

  const { data: categoriesData } = useQuery({
    queryKey: ['spare-parts-categories'],
    queryFn: () => sparePartsApi.getCategories(),
  });

  const { data: historiesData } = useQuery({
    queryKey: ['spare-parts-histories', selectedPart?.id],
    queryFn: () => sparePartsApi.getHistories(selectedPart?.id),
    enabled: isHistoryOpen,
  });

  // Mutations
  const createWOMutation = useMutation({
    mutationFn: (payload: CreateWorkOrderPayload) => workshopApi.createWorkOrder(payload),
    onSuccess: () => {
      toast.success('Work Order (SPK Servis) berhasil diterbitkan!');
      setIsCreateWOOpen(false);
      resetWOForm();
      queryClient.invalidateQueries({ queryKey: ['workshop-summary'] });
      queryClient.invalidateQueries({ queryKey: ['workshop-work-orders'] });
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Gagal menerbitkan Work Order.');
    },
  });

  const addPartMutation = useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: AddWorkOrderPartPayload }) =>
      workshopApi.addPartToWorkOrder(id, payload),
    onSuccess: () => {
      toast.success('Suku cadang berhasil dialokasikan ke dalam Work Order!');
      setIsAddPartOpen(false);
      setSelectedWO(null);
      setSelectedPartId('');
      setPartQuantity('1');
      queryClient.invalidateQueries({ queryKey: ['workshop-work-orders'] });
      queryClient.invalidateQueries({ queryKey: ['spare-parts-list'] });
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Gagal mengalokasikan suku cadang.');
    },
  });

  const startWOMutation = useMutation({
    mutationFn: (id: number) => workshopApi.startWorkOrder(id),
    onSuccess: () => {
      toast.success('Pengerjaan servis dimulai! Stok suku cadang berhasil dipotong secara atomik.');
      queryClient.invalidateQueries({ queryKey: ['workshop-summary'] });
      queryClient.invalidateQueries({ queryKey: ['workshop-work-orders'] });
      queryClient.invalidateQueries({ queryKey: ['spare-parts-list'] });
      queryClient.invalidateQueries({ queryKey: ['spare-parts-low-stock'] });
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Gagal memulai pengerjaan Work Order.');
    },
  });

  const completeWOMutation = useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: CompleteWorkOrderPayload }) =>
      workshopApi.completeWorkOrder(id, payload),
    onSuccess: () => {
      toast.success('Work Order berhasil diselesaikan! Biaya servis telah terakumulasi.');
      setIsCompleteWOOpen(false);
      setSelectedWO(null);
      queryClient.invalidateQueries({ queryKey: ['workshop-summary'] });
      queryClient.invalidateQueries({ queryKey: ['workshop-work-orders'] });
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Gagal menyelesaikan Work Order.');
    },
  });

  const cancelWOMutation = useMutation({
    mutationFn: (id: number) => workshopApi.cancelWorkOrder(id),
    onSuccess: () => {
      toast.success('Work Order dibatalkan. Stok suku cadang dipulihkan secara otomatis (Reversal).');
      queryClient.invalidateQueries({ queryKey: ['workshop-summary'] });
      queryClient.invalidateQueries({ queryKey: ['workshop-work-orders'] });
      queryClient.invalidateQueries({ queryKey: ['spare-parts-list'] });
      queryClient.invalidateQueries({ queryKey: ['spare-parts-low-stock'] });
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Gagal membatalkan Work Order.');
    },
  });

  const createPartMutation = useMutation({
    mutationFn: (payload: CreateSparePartPayload) => sparePartsApi.createSparePart(payload),
    onSuccess: () => {
      toast.success('Suku cadang baru berhasil didaftarkan!');
      setIsCreatePartOpen(false);
      resetPartForm();
      queryClient.invalidateQueries({ queryKey: ['workshop-summary'] });
      queryClient.invalidateQueries({ queryKey: ['spare-parts-list'] });
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Gagal mendaftarkan suku cadang.');
    },
  });

  const adjustStockMutation = useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: AdjustStockPayload }) =>
      sparePartsApi.adjustStock(id, payload),
    onSuccess: () => {
      toast.success('Penyesuaian kuantitas stok suku cadang berhasil dicatat!');
      setIsAdjustStockOpen(false);
      setSelectedPart(null);
      setAdjustDelta('10');
      setAdjustNote('');
      queryClient.invalidateQueries({ queryKey: ['workshop-summary'] });
      queryClient.invalidateQueries({ queryKey: ['spare-parts-list'] });
      queryClient.invalidateQueries({ queryKey: ['spare-parts-low-stock'] });
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Gagal menyesuaikan stok suku cadang.');
    },
  });

  const resetWOForm = () => {
    setWoCustomerId('');
    setWoVehicleId('');
    setWoMechanicId('');
    setWoMileage('');
    setWoComplaint('');
    setWoDate('');
  };

  const resetPartForm = () => {
    setNewPartNumber('');
    setNewPartName('');
    setNewPartCategoryId('');
    setNewPartInitialStock('10');
    setNewPartMinThreshold('5');
    setNewPartUnitPrice('150000');
    setNewPartUnitOfMeasure('PCS');
  };

  const handleCreateWOSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!woCustomerId || !woVehicleId || !woMileage || !woComplaint) {
      toast.error('Harap lengkapi field wajib SPK Servis.');
      return;
    }
    createWOMutation.mutate({
      customerId: parseInt(woCustomerId, 10),
      vehicleId: parseInt(woVehicleId, 10),
      assignedMechanicId: woMechanicId ? parseInt(woMechanicId, 10) : undefined,
      currentMileage: parseInt(woMileage, 10),
      customerComplaint: woComplaint,
      scheduledDate: woDate ? new Date(woDate).toISOString() : undefined,
    });
  };

  const handleAddPartSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedWO || !selectedPartId || !partQuantity) {
      toast.error('Harap pilih suku cadang dan kuantitas alokasi.');
      return;
    }
    addPartMutation.mutate({
      id: selectedWO.id,
      payload: {
        sparePartId: parseInt(selectedPartId, 10),
        quantity: parseInt(partQuantity, 10) || 1,
      },
    });
  };

  const handleCompleteWOSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedWO || !completeDiagnostic || !completeActions) {
      toast.error('Harap isi hasil diagnosa dan tindakan perbaikan mekanik.');
      return;
    }
    completeWOMutation.mutate({
      id: selectedWO.id,
      payload: {
        laborCost: parseFloat(completeLaborCost) || 0,
        diagnosticResult: completeDiagnostic,
        actionsTaken: completeActions,
        finalMileage: completeMileage ? parseInt(completeMileage, 10) : undefined,
      },
    });
  };

  const handleCreatePartSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPartNumber || !newPartName || !newPartCategoryId || !newPartUnitPrice) {
      toast.error('Harap lengkapi data spesifikasi suku cadang.');
      return;
    }
    createPartMutation.mutate({
      partNumber: newPartNumber,
      name: newPartName,
      categoryId: parseInt(newPartCategoryId, 10),
      initialStock: parseInt(newPartInitialStock, 10) || 0,
      minStockThreshold: parseInt(newPartMinThreshold, 10) || 5,
      unitPrice: parseFloat(newPartUnitPrice),
      unitOfMeasure: newPartUnitOfMeasure || 'PCS',
    });
  };

  const handleAdjustStockSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPart || !adjustDelta) {
      toast.error('Harap tentukan kuantitas perubahan stok.');
      return;
    }
    const delta = parseInt(adjustDelta, 10);
    adjustStockMutation.mutate({
      id: selectedPart.id,
      payload: {
        type: adjustType,
        quantityDelta: delta,
        referenceNote: adjustNote || undefined,
      },
    });
  };

  const summary = summaryData || {
    activeWorkOrders: 0,
    completedWorkOrders: 0,
    totalPartsCount: 0,
    lowStockCount: 0,
  };

  const workOrdersList = Array.isArray(workOrdersData) ? workOrdersData : [];
  const sparePartsList = Array.isArray(sparePartsData) ? sparePartsData : [];
  const categoriesList = Array.isArray(categoriesData) ? categoriesData : [];
  const mechanicsList = Array.isArray(mechanicsData) ? mechanicsData : [];
  const historiesList = Array.isArray(historiesData) ? historiesData : [];

  return (
    <div className="space-y-8 animate-in fade-in-50 duration-300">
      {/* Header Cockpit */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-border/40 pb-6">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold tracking-tight text-foreground font-serif">
              {t('workshop.title')}
            </h1>
            <Badge variant="outline" className="text-xs font-mono bg-zinc-900/40 border-zinc-700/60 text-zinc-300">
              MODUL-09 & 10 • SPRINT 6
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground mt-1">
            {t('workshop.subtitle')}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              refetchSummary();
              refetchWOs();
              refetchParts();
            }}
            className="rounded-[14px] border-border/60 hover:bg-zinc-800/20"
          >
            <RefreshCw className="w-4 h-4 mr-2" />
            {t('common.refresh')}
          </Button>

          {activeTab === 'workOrders' ? (
            <Button
              onClick={() => setIsCreateWOOpen(true)}
              size="sm"
              className="rounded-[14px] bg-[#18181B] dark:bg-[#FAFAFA] text-[#FAFAFA] dark:text-[#18181B] hover:opacity-90"
            >
              <Plus className="w-4 h-4 mr-2" />
              {t('workshop.createWorkOrder')}
            </Button>
          ) : (
            <Button
              onClick={() => setIsCreatePartOpen(true)}
              size="sm"
              className="rounded-[14px] bg-[#18181B] dark:bg-[#FAFAFA] text-[#FAFAFA] dark:text-[#18181B] hover:opacity-90"
            >
              <Plus className="w-4 h-4 mr-2" />
              {t('workshop.addSparePart')}
            </Button>
          )}
        </div>
      </div>

      {/* Low Stock Critical Alert Banner */}
      {summary.lowStockCount > 0 && (
        <div className="p-4 rounded-[20px] bg-amber-500/10 border border-amber-500/30 flex items-start sm:items-center justify-between gap-3 text-amber-400">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-[10px] bg-amber-500/20 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-4 h-4 text-amber-400" />
            </div>
            <div>
              <p className="text-xs font-bold font-mono uppercase tracking-wide">
                {t('workshop.lowStockAlert')} ({summary.lowStockCount} Komponen Kritis)
              </p>
              <p className="text-xs text-amber-400/90 mt-0.5">
                {t('workshop.lowStockWarning')}
              </p>
            </div>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setActiveTab('spareParts');
            }}
            className="rounded-[10px] text-xs border-amber-500/30 hover:bg-amber-500/20 text-amber-400 shrink-0 font-mono"
          >
            Lihat Suku Cadang
          </Button>
        </div>
      )}

      {/* KPI Cards (4 Bento Metric Widgets) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="p-5 rounded-[24px] bg-card/60 backdrop-blur-sm border border-border/50 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider font-mono">
              {t('workshop.activeWO')}
            </span>
            <div className="w-9 h-9 rounded-[14px] bg-amber-500/10 text-amber-400 flex items-center justify-center">
              <Clock className="w-5 h-5" />
            </div>
          </div>
          <p className="text-2xl font-bold tracking-tight text-foreground mt-3 font-mono">
            {summary.activeWorkOrders}
          </p>
          <p className="text-xs text-muted-foreground mt-1">Dalam antrian & pengerjaan</p>
        </div>

        <div className="p-5 rounded-[24px] bg-card/60 backdrop-blur-sm border border-border/50 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider font-mono">
              {t('workshop.completedWO')}
            </span>
            <div className="w-9 h-9 rounded-[14px] bg-emerald-500/10 text-emerald-400 flex items-center justify-center">
              <CheckCircle2 className="w-5 h-5" />
            </div>
          </div>
          <p className="text-2xl font-bold tracking-tight text-foreground mt-3 font-mono">
            {summary.completedWorkOrders}
          </p>
          <p className="text-xs text-muted-foreground mt-1">Servis tuntas diselesaikan</p>
        </div>

        <div className="p-5 rounded-[24px] bg-card/60 backdrop-blur-sm border border-border/50 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider font-mono">
              {t('workshop.totalParts')}
            </span>
            <div className="w-9 h-9 rounded-[14px] bg-blue-500/10 text-blue-400 flex items-center justify-center">
              <Package className="w-5 h-5" />
            </div>
          </div>
          <p className="text-2xl font-bold tracking-tight text-foreground mt-3 font-mono">
            {summary.totalPartsCount}
          </p>
          <p className="text-xs text-muted-foreground mt-1">Item katalog terdaftar</p>
        </div>

        <div className="p-5 rounded-[24px] bg-card/60 backdrop-blur-sm border border-border/50 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider font-mono">
              {t('workshop.lowStockAlert')}
            </span>
            <div className="w-9 h-9 rounded-[14px] bg-rose-500/10 text-rose-400 flex items-center justify-center">
              <AlertTriangle className="w-5 h-5" />
            </div>
          </div>
          <p className="text-2xl font-bold tracking-tight text-foreground mt-3 font-mono">
            {summary.lowStockCount}
          </p>
          <p className="text-xs text-muted-foreground mt-1">Stok &le; batas aman minimum</p>
        </div>
      </div>

      {/* Main Tabs Navigation */}
      <Tabs value={activeTab} onValueChange={handleTabChange} className="space-y-6">
        <TabsList className="bg-muted/40 p-1 rounded-[16px] border border-border/40 inline-flex">
          <TabsTrigger value="workOrders" className="rounded-[12px] px-4 py-2 font-medium text-xs">
            <Wrench className="w-4 h-4 mr-2" />
            {t('workshop.workOrdersTab')} ({workOrdersList.length})
          </TabsTrigger>
          <TabsTrigger value="spareParts" className="rounded-[12px] px-4 py-2 font-medium text-xs">
            <Boxes className="w-4 h-4 mr-2" />
            {t('workshop.sparePartsTab')} ({sparePartsList.length})
          </TabsTrigger>
        </TabsList>

        {/* TAB 1: WORK ORDERS (SPK) */}
        <TabsContent value="workOrders" className="space-y-4">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-4 rounded-[20px] bg-card/40 border border-border/40">
            <div className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground font-mono">Status:</span>
              <div className="flex items-center gap-1 flex-wrap">
                {['ALL', 'REQUESTED', 'IN_PROGRESS', 'WAITING_PARTS', 'COMPLETED', 'CANCELLED'].map(
                  (status) => (
                    <Button
                      key={status}
                      variant={woStatusFilter === status ? 'secondary' : 'ghost'}
                      size="sm"
                      onClick={() => setWoStatusFilter(status)}
                      className="h-8 rounded-[10px] text-xs font-mono"
                    >
                      {status}
                    </Button>
                  ),
                )}
              </div>
            </div>
          </div>

          <div className="rounded-[24px] border border-border/40 bg-card/60 backdrop-blur-sm overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-muted/20 border-b border-border/40 text-xs font-mono uppercase text-muted-foreground">
                  <tr>
                    <th className="py-3.5 px-4">{t('workshop.orderNumber')}</th>
                    <th className="py-3.5 px-4">{t('workshop.customerVehicle')}</th>
                    <th className="py-3.5 px-4">{t('workshop.mechanic')}</th>
                    <th className="py-3.5 px-4">{t('workshop.complaint')}</th>
                    <th className="py-3.5 px-4 font-mono">Status</th>
                    <th className="py-3.5 px-4 font-mono">{t('workshop.totalCost')}</th>
                    <th className="py-3.5 px-4 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/30">
                  {isWOLoading ? (
                    <tr>
                      <td colSpan={7} className="py-12 text-center text-muted-foreground text-xs font-mono">
                        Memuat data Work Order bengkel...
                      </td>
                    </tr>
                  ) : workOrdersList.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-12 text-center text-muted-foreground text-xs font-mono">
                        Belum ada Work Order pada status ini.
                      </td>
                    </tr>
                  ) : (
                    workOrdersList.map((wo: any) => {
                      const isRequested = wo.status === 'REQUESTED';
                      const isInProgress = wo.status === 'IN_PROGRESS';
                      const isCompleted = wo.status === 'COMPLETED';
                      const isCancelled = wo.status === 'CANCELLED';

                      return (
                        <tr key={wo.id} className="hover:bg-muted/10 transition-colors">
                          <td className="py-3.5 px-4 font-mono font-medium text-foreground">
                            {wo.orderNumber}
                            <div className="text-[11px] text-muted-foreground">
                              {wo.currentMileage?.toLocaleString('id-ID')} KM
                            </div>
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="font-medium text-foreground">
                              {wo.customer?.fullName}
                            </div>
                            <div className="text-xs text-muted-foreground font-mono">
                              {wo.vehicle?.variant?.model?.brand?.name} {wo.vehicle?.variant?.model?.name} ({wo.vehicle?.vin?.slice(-6)})
                            </div>
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="text-xs text-foreground font-medium flex items-center gap-1.5">
                              <Users className="w-3.5 h-3.5 text-muted-foreground" />
                              {wo.assignedMechanic?.fullName || 'Belum ditugaskan'}
                            </div>
                          </td>
                          <td className="py-3.5 px-4 text-xs text-muted-foreground max-w-xs truncate">
                            {wo.customerComplaint}
                          </td>
                          <td className="py-3.5 px-4">
                            <Badge
                              variant="outline"
                              className={
                                isCompleted
                                  ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20 font-mono text-[11px]'
                                  : isInProgress
                                  ? 'bg-blue-500/10 text-blue-400 border-blue-500/20 font-mono text-[11px]'
                                  : isCancelled
                                  ? 'bg-zinc-500/10 text-zinc-400 border-zinc-500/20 font-mono text-[11px]'
                                  : 'bg-amber-500/10 text-amber-400 border-amber-500/20 font-mono text-[11px]'
                              }
                            >
                              {wo.status}
                            </Badge>
                          </td>
                          <td className="py-3.5 px-4 font-mono text-xs font-semibold text-foreground">
                            Rp {Number(wo.totalCost || 0).toLocaleString('id-ID')}
                          </td>
                          <td className="py-3.5 px-4 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              {/* Action: Add Part */}
                              {(isRequested || isInProgress) && (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => {
                                    setSelectedWO(wo);
                                    setIsAddPartOpen(true);
                                  }}
                                  className="h-8 rounded-[10px] text-xs font-mono border-border/60 hover:bg-zinc-800/20"
                                >
                                  + Part ({wo.partsUsed?.length || 0})
                                </Button>
                              )}

                              {/* Action: Start Work Order (TC-WKS-01) */}
                              {isRequested && (
                                <Button
                                  size="sm"
                                  onClick={() => startWOMutation.mutate(wo.id)}
                                  disabled={startWOMutation.isPending}
                                  className="h-8 rounded-[10px] text-xs font-mono bg-blue-600 hover:bg-blue-700 text-white"
                                >
                                  <Play className="w-3.5 h-3.5 mr-1" />
                                  Mulai
                                </Button>
                              )}

                              {/* Action: Complete Work Order */}
                              {isInProgress && (
                                <Button
                                  size="sm"
                                  onClick={() => {
                                    setSelectedWO(wo);
                                    setCompleteLaborCost('250000');
                                    setCompleteDiagnostic('');
                                    setCompleteActions('');
                                    setCompleteMileage(String(wo.currentMileage || ''));
                                    setIsCompleteWOOpen(true);
                                  }}
                                  className="h-8 rounded-[10px] text-xs font-mono bg-emerald-600 hover:bg-emerald-700 text-white"
                                >
                                  <CheckCircle2 className="w-3.5 h-3.5 mr-1" />
                                  Selesai
                                </Button>
                              )}

                              {/* Action: Cancel Work Order (TC-WKS-02 Reversal) */}
                              {(isRequested || isInProgress) && (
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => cancelWOMutation.mutate(wo.id)}
                                  disabled={cancelWOMutation.isPending}
                                  className="h-8 rounded-[10px] text-xs font-mono text-rose-400 hover:bg-rose-500/10"
                                >
                                  <XCircle className="w-3.5 h-3.5" />
                                </Button>
                              )}
                            </div>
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

        {/* TAB 2: SPARE PARTS INVENTORY */}
        <TabsContent value="spareParts" className="space-y-4">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-4 rounded-[20px] bg-card/40 border border-border/40">
            <div className="relative w-full sm:w-80">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Cari nama part atau nomor part OEM..."
                value={partSearch}
                onChange={(e) => setPartSearch(e.target.value)}
                className="pl-10 rounded-[12px] text-xs"
              />
            </div>
          </div>

          <div className="rounded-[24px] border border-border/40 bg-card/60 backdrop-blur-sm overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-muted/20 border-b border-border/40 text-xs font-mono uppercase text-muted-foreground">
                  <tr>
                    <th className="py-3.5 px-4">Part Number</th>
                    <th className="py-3.5 px-4">Nama Suku Cadang</th>
                    <th className="py-3.5 px-4">Kategori</th>
                    <th className="py-3.5 px-4 font-mono">{t('workshop.stockAvailable')}</th>
                    <th className="py-3.5 px-4 font-mono">{t('workshop.minThreshold')}</th>
                    <th className="py-3.5 px-4 font-mono">Harga Satuan</th>
                    <th className="py-3.5 px-4 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/30">
                  {isPartsLoading ? (
                    <tr>
                      <td colSpan={7} className="py-12 text-center text-muted-foreground text-xs font-mono">
                        Memuat katalog inventaris suku cadang...
                      </td>
                    </tr>
                  ) : sparePartsList.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-12 text-center text-muted-foreground text-xs font-mono">
                        Tidak ada suku cadang yang sesuai pencarian.
                      </td>
                    </tr>
                  ) : (
                    sparePartsList.map((part: any) => {
                      const isLowStock = part.stockQuantity <= part.minStockThreshold;
                      return (
                        <tr key={part.id} className="hover:bg-muted/10 transition-colors">
                          <td className="py-3.5 px-4 font-mono font-medium text-foreground">
                            {part.partNumber}
                          </td>
                          <td className="py-3.5 px-4 font-medium text-foreground">
                            {part.name}
                          </td>
                          <td className="py-3.5 px-4 text-xs text-muted-foreground">
                            {part.category?.name || '-'}
                          </td>
                          <td className="py-3.5 px-4 font-mono text-xs font-bold">
                            <span className={isLowStock ? 'text-rose-400 flex items-center gap-1.5' : 'text-foreground'}>
                              {isLowStock && <AlertTriangle className="w-3.5 h-3.5 text-rose-400" />}
                              {part.stockQuantity} {part.unitOfMeasure}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 font-mono text-xs text-muted-foreground">
                            {part.minStockThreshold} {part.unitOfMeasure}
                          </td>
                          <td className="py-3.5 px-4 font-mono text-xs text-foreground">
                            Rp {Number(part.unitPrice).toLocaleString('id-ID')}
                          </td>
                          <td className="py-3.5 px-4 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => {
                                  setSelectedPart(part);
                                  setIsAdjustStockOpen(true);
                                }}
                                className="h-8 rounded-[10px] text-xs font-mono border-border/60 hover:bg-zinc-800/20"
                              >
                                Restock / Edit
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => {
                                  setSelectedPart(part);
                                  setIsHistoryOpen(true);
                                }}
                                className="h-8 rounded-[10px] text-xs font-mono"
                              >
                                <History className="w-3.5 h-3.5" />
                              </Button>
                            </div>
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
      </Tabs>

      {/* DIALOG: BUAT WORK ORDER BARU */}
      <Dialog open={isCreateWOOpen} onOpenChange={setIsCreateWOOpen}>
        <DialogContent className="max-w-lg rounded-[28px] border-border/60 bg-card p-6">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold font-serif text-foreground">
              {t('workshop.createWorkOrder')}
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Penerbitan Surat Perintah Kerja (SPK) servis unit bengkel showroom.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreateWOSubmit} className="space-y-4 py-2">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-xs font-mono text-muted-foreground">ID Customer:</label>
                <Input
                  type="number"
                  placeholder="Contoh: 1"
                  value={woCustomerId}
                  onChange={(e) => setWoCustomerId(e.target.value)}
                  required
                  className="rounded-[12px] text-xs font-mono"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-mono text-muted-foreground">ID Kendaraan:</label>
                <Input
                  type="number"
                  placeholder="Contoh: 1"
                  value={woVehicleId}
                  onChange={(e) => setWoVehicleId(e.target.value)}
                  required
                  className="rounded-[12px] text-xs font-mono"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-xs font-mono text-muted-foreground">Mekanik yang Ditugaskan:</label>
                <select
                  value={woMechanicId}
                  onChange={(e) => setWoMechanicId(e.target.value)}
                  className="w-full h-10 px-3 rounded-[12px] border border-border/60 bg-background text-foreground text-xs"
                >
                  <option value="">Pilih Mekanik...</option>
                  {mechanicsList.map((m: any) => (
                    <option key={m.id} value={m.id}>
                      {m.fullName} ({m.role})
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-mono text-muted-foreground">Kilometer Saat Masuk (KM):</label>
                <Input
                  type="number"
                  placeholder="Contoh: 15400"
                  value={woMileage}
                  onChange={(e) => setWoMileage(e.target.value)}
                  required
                  className="rounded-[12px] text-xs font-mono"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-mono text-muted-foreground">Keluhan Konsumen / Permintaan Servis:</label>
              <Textarea
                placeholder="Rem bergetar saat deselerasi, ganti oli mesin 10.000 KM..."
                value={woComplaint}
                onChange={(e) => setWoComplaint(e.target.value)}
                required
                className="rounded-[12px] text-xs"
                rows={3}
              />
            </div>

            <DialogFooter className="pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsCreateWOOpen(false)}
                className="rounded-[14px] text-xs"
              >
                Batal
              </Button>
              <Button
                type="submit"
                disabled={createWOMutation.isPending}
                className="rounded-[14px] text-xs bg-[#18181B] dark:bg-[#FAFAFA] text-[#FAFAFA] dark:text-[#18181B]"
              >
                {createWOMutation.isPending ? 'Menerbitkan...' : 'Terbitkan SPK'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* DIALOG: ALOKASI PART KE WORK ORDER */}
      <Dialog open={isAddPartOpen} onOpenChange={setIsAddPartOpen}>
        <DialogContent className="max-w-md rounded-[28px] border-border/60 bg-card p-6">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold font-serif text-foreground">
              {t('workshop.allocatePart')}
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Alokasikan suku cadang ke Work Order #{selectedWO?.orderNumber}.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleAddPartSubmit} className="space-y-4 py-2">
            <div className="space-y-1.5">
              <label className="text-xs font-mono text-muted-foreground">Pilih Suku Cadang:</label>
              <select
                value={selectedPartId}
                onChange={(e) => setSelectedPartId(e.target.value)}
                required
                className="w-full h-10 px-3 rounded-[12px] border border-border/60 bg-background text-foreground text-xs"
              >
                <option value="">Pilih dari katalog...</option>
                {sparePartsList.map((p: any) => (
                  <option key={p.id} value={p.id}>
                    {p.partNumber} - {p.name} (Stok: {p.stockQuantity} {p.unitOfMeasure}) - Rp {Number(p.unitPrice).toLocaleString('id-ID')}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-mono text-muted-foreground">Kuantitas yang Dibutuhkan:</label>
              <Input
                type="number"
                min="1"
                value={partQuantity}
                onChange={(e) => setPartQuantity(e.target.value)}
                required
                className="rounded-[12px] text-xs font-mono"
              />
            </div>

            <DialogFooter className="pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsAddPartOpen(false)}
                className="rounded-[14px] text-xs"
              >
                Batal
              </Button>
              <Button
                type="submit"
                disabled={addPartMutation.isPending}
                className="rounded-[14px] text-xs bg-[#18181B] dark:bg-[#FAFAFA] text-[#FAFAFA] dark:text-[#18181B]"
              >
                {addPartMutation.isPending ? 'Menyimpan...' : 'Tambahkan Suku Cadang'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* DIALOG: SELESAIKAN WORK ORDER */}
      <Dialog open={isCompleteWOOpen} onOpenChange={setIsCompleteWOOpen}>
        <DialogContent className="max-w-lg rounded-[28px] border-border/60 bg-card p-6">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold font-serif text-foreground">
              {t('workshop.completeWO')}
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Finalisasi tindakan servis teknis, ongkos kerja mekanik, dan kilometer akhir.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCompleteWOSubmit} className="space-y-4 py-2">
            <div className="space-y-1.5">
              <label className="text-xs font-mono text-muted-foreground">Hasil Diagnosa Mekanik:</label>
              <Textarea
                placeholder="Diagnosa keausan, penyebab kerusakan, atau temuan teknis..."
                value={completeDiagnostic}
                onChange={(e) => setCompleteDiagnostic(e.target.value)}
                required
                className="rounded-[12px] text-xs"
                rows={2}
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-mono text-muted-foreground">Tindakan Perbaikan yang Dilakukan:</label>
              <Textarea
                placeholder="Rincian perbaikan teknis, penggantian part, penyetelan..."
                value={completeActions}
                onChange={(e) => setCompleteActions(e.target.value)}
                required
                className="rounded-[12px] text-xs"
                rows={2}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-xs font-mono text-muted-foreground">Ongkos Kerja / Jasa (IDR):</label>
                <Input
                  type="number"
                  value={completeLaborCost}
                  onChange={(e) => setCompleteLaborCost(e.target.value)}
                  className="rounded-[12px] text-xs font-mono"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-mono text-muted-foreground">Kilometer Akhir (KM):</label>
                <Input
                  type="number"
                  value={completeMileage}
                  onChange={(e) => setCompleteMileage(e.target.value)}
                  className="rounded-[12px] text-xs font-mono"
                />
              </div>
            </div>

            <DialogFooter className="pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsCompleteWOOpen(false)}
                className="rounded-[14px] text-xs"
              >
                Batal
              </Button>
              <Button
                type="submit"
                disabled={completeWOMutation.isPending}
                className="rounded-[14px] text-xs bg-emerald-600 hover:bg-emerald-700 text-white"
              >
                {completeWOMutation.isPending ? 'Menyimpan...' : 'Tandai Selesai'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* DIALOG: TAMBAH PART BARU KE KATALOG */}
      <Dialog open={isCreatePartOpen} onOpenChange={setIsCreatePartOpen}>
        <DialogContent className="max-w-md rounded-[28px] border-border/60 bg-card p-6">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold font-serif text-foreground">
              {t('workshop.addSparePart')}
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Pendaftaran master suku cadang baru ke dalam sistem inventaris showroom.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreatePartSubmit} className="space-y-4 py-2">
            <div className="space-y-1.5">
              <label className="text-xs font-mono text-muted-foreground">Part Number (OEM):</label>
              <Input
                placeholder="Contoh: 04152-YZZA6"
                value={newPartNumber}
                onChange={(e) => setNewPartNumber(e.target.value)}
                required
                className="rounded-[12px] text-xs font-mono"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-mono text-muted-foreground">Nama Suku Cadang:</label>
              <Input
                placeholder="Contoh: Filter Oli Mesin Genuine"
                value={newPartName}
                onChange={(e) => setNewPartName(e.target.value)}
                required
                className="rounded-[12px] text-xs"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-xs font-mono text-muted-foreground">Kategori Part:</label>
                <select
                  value={newPartCategoryId}
                  onChange={(e) => setNewPartCategoryId(e.target.value)}
                  required
                  className="w-full h-10 px-3 rounded-[12px] border border-border/60 bg-background text-foreground text-xs"
                >
                  <option value="">Pilih Kategori...</option>
                  {categoriesList.map((c: any) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-mono text-muted-foreground">Harga Satuan (IDR):</label>
                <Input
                  type="number"
                  value={newPartUnitPrice}
                  onChange={(e) => setNewPartUnitPrice(e.target.value)}
                  required
                  className="rounded-[12px] text-xs font-mono"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <label className="text-xs font-mono text-muted-foreground">Stok Awal:</label>
                <Input
                  type="number"
                  value={newPartInitialStock}
                  onChange={(e) => setNewPartInitialStock(e.target.value)}
                  className="rounded-[12px] text-xs font-mono"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-mono text-muted-foreground">Batas Kritis:</label>
                <Input
                  type="number"
                  value={newPartMinThreshold}
                  onChange={(e) => setNewPartMinThreshold(e.target.value)}
                  className="rounded-[12px] text-xs font-mono"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-mono text-muted-foreground">Satuan:</label>
                <Input
                  value={newPartUnitOfMeasure}
                  onChange={(e) => setNewPartUnitOfMeasure(e.target.value)}
                  className="rounded-[12px] text-xs font-mono"
                />
              </div>
            </div>

            <DialogFooter className="pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsCreatePartOpen(false)}
                className="rounded-[14px] text-xs"
              >
                Batal
              </Button>
              <Button
                type="submit"
                disabled={createPartMutation.isPending}
                className="rounded-[14px] text-xs bg-[#18181B] dark:bg-[#FAFAFA] text-[#FAFAFA] dark:text-[#18181B]"
              >
                {createPartMutation.isPending ? 'Menyimpan...' : 'Daftarkan Part'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* DIALOG: RESTOCK / ADJUST STOK */}
      <Dialog open={isAdjustStockOpen} onOpenChange={setIsAdjustStockOpen}>
        <DialogContent className="max-w-md rounded-[28px] border-border/60 bg-card p-6">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold font-serif text-foreground">
              {t('workshop.adjustStock')}
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Penyesuaian kuantitas fisik suku cadang {selectedPart?.name} ({selectedPart?.partNumber}).
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleAdjustStockSubmit} className="space-y-4 py-2">
            <div className="space-y-1.5">
              <label className="text-xs font-mono text-muted-foreground">Tipe Penyesuaian:</label>
              <select
                value={adjustType}
                onChange={(e) => setAdjustType(e.target.value as any)}
                className="w-full h-10 px-3 rounded-[12px] border border-border/60 bg-background text-foreground text-xs font-mono"
              >
                <option value="RESTOCK">RESTOCK (Penerimaan Stok Masuk)</option>
                <option value="CORRECTION_MANUAL">CORRECTION_MANUAL (Koreksi Opname)</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-mono text-muted-foreground">
                Kuantitas Perubahan (Delta):
              </label>
              <Input
                type="number"
                value={adjustDelta}
                onChange={(e) => setAdjustDelta(e.target.value)}
                required
                className="rounded-[12px] text-xs font-mono"
              />
              <p className="text-[11px] text-muted-foreground font-mono">
                Stok saat ini: {selectedPart?.stockQuantity} {selectedPart?.unitOfMeasure}
              </p>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-mono text-muted-foreground">Catatan Referensi / No. PO:</label>
              <Input
                placeholder="Surat jalan supplier, penyesuaian opname..."
                value={adjustNote}
                onChange={(e) => setAdjustNote(e.target.value)}
                className="rounded-[12px] text-xs"
              />
            </div>

            <DialogFooter className="pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsAdjustStockOpen(false)}
                className="rounded-[14px] text-xs"
              >
                Batal
              </Button>
              <Button
                type="submit"
                disabled={adjustStockMutation.isPending}
                className="rounded-[14px] text-xs bg-[#18181B] dark:bg-[#FAFAFA] text-[#FAFAFA] dark:text-[#18181B]"
              >
                {adjustStockMutation.isPending ? 'Menyimpan...' : 'Simpan Mutasi'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* DIALOG: RIWAYAT MUTASI STOK */}
      <Dialog open={isHistoryOpen} onOpenChange={setIsHistoryOpen}>
        <DialogContent className="max-w-lg max-h-[80vh] overflow-y-auto rounded-[28px] border-border/60 bg-card p-6">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold font-serif text-foreground">
              Riwayat Mutasi Stok
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Audit trail mutasi kuantitas untuk {selectedPart?.name} ({selectedPart?.partNumber}).
            </DialogDescription>
          </DialogHeader>

          <div className="divide-y divide-border/30 text-xs py-2">
            {historiesList.length === 0 ? (
              <p className="py-6 text-center text-muted-foreground font-mono">
                Belum ada rekaman riwayat mutasi.
              </p>
            ) : (
              historiesList.map((h: any) => (
                <div key={h.id} className="py-3 flex items-center justify-between">
                  <div>
                    <div className="font-mono font-medium text-foreground">
                      {h.type}
                    </div>
                    <div className="text-muted-foreground text-[11px] mt-0.5">
                      {h.referenceNote || '-'}
                    </div>
                    <div className="text-muted-foreground text-[11px] font-mono mt-0.5">
                      {new Date(h.createdAt).toLocaleDateString('id-ID', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </div>
                  </div>
                  <div className="text-right font-mono">
                    <span
                      className={
                        h.quantityDelta > 0
                          ? 'text-emerald-400 font-bold'
                          : 'text-rose-400 font-bold'
                      }
                    >
                      {h.quantityDelta > 0 ? `+${h.quantityDelta}` : h.quantityDelta}
                    </span>
                    <div className="text-muted-foreground text-[11px]">
                      Sisa: {h.balanceAfter}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};
