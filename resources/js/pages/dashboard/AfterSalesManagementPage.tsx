import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Calendar } from 'lucide-react';
import { afterSalesApi } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { Button } from '../../components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../components/ui/tabs';
import { AfterSalesStatsCards } from '../../components/after-sales/AfterSalesStatsCards';
import { HandoversTab } from '../../components/after-sales/HandoversTab';
import { WarrantiesTab } from '../../components/after-sales/WarrantiesTab';
import { RemindersTab } from '../../components/after-sales/RemindersTab';
import { ScheduleHandoverDialog } from '../../components/after-sales/ScheduleHandoverDialog';
import { HandoverChecklistDialog } from '../../components/after-sales/HandoverChecklistDialog';
import { HandoverDocumentDialog } from '../../components/after-sales/HandoverDocumentDialog';
import { CreateReminderDialog } from '../../components/after-sales/CreateReminderDialog';
import {
  HANDOVER_MUTATION_ROLES, REMINDER_MUTATION_ROLES, VehicleHandoverDTO, extractAfterSalesError,
} from '../../components/after-sales/afterSalesConstants';

type TabKey = 'handovers' | 'warranties' | 'reminders';
const VALID_TABS: TabKey[] = ['handovers', 'warranties', 'reminders'];

export const AfterSalesManagementPage: React.FC = () => {
  const { role } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const tabParam = searchParams.get('tab') as TabKey | null;
  const actionParam = searchParams.get('action');
  const salesOrderIdParam = searchParams.get('salesOrderId') || '';

  const [activeTab, setActiveTab] = useState<TabKey>(tabParam && VALID_TABS.includes(tabParam) ? tabParam : 'handovers');
  const [handoverStatusFilter, setHandoverStatusFilter] = useState('ALL');
  const [reminderStatusFilter, setReminderStatusFilter] = useState('ALL');
  const [scheduleDialogOpen, setScheduleDialogOpen] = useState(false);
  const [scheduleMode, setScheduleMode] = useState<'create' | 'reschedule'>('create');
  const [selectedHandover, setSelectedHandover] = useState<VehicleHandoverDTO | null>(null);
  const [checklistOpen, setChecklistOpen] = useState(false);
  const [documentState, setDocumentState] = useState({ open: false, autoPrint: false });
  const [createReminderOpen, setCreateReminderOpen] = useState(false);

  const canMutateHandover = HANDOVER_MUTATION_ROLES.includes(role || '');
  const canMutateReminder = REMINDER_MUTATION_ROLES.includes(role || '');

  useEffect(() => { if (tabParam && VALID_TABS.includes(tabParam)) setActiveTab(tabParam); }, [tabParam]);
  useEffect(() => {
    if (actionParam === 'schedule' && canMutateHandover) {
      setScheduleMode('create'); setSelectedHandover(null); setScheduleDialogOpen(true);
    }
  }, [actionParam, canMutateHandover]);

  const handleTabChange = (val: string) => { setActiveTab(val as TabKey); setSearchParams({ tab: val }, { replace: true }); };

  const summaryQuery = useQuery({ queryKey: ['after-sales', 'summary'], queryFn: () => afterSalesApi.getSummary() });
  const handoversQuery = useQuery({
    queryKey: ['after-sales', 'handovers', handoverStatusFilter],
    queryFn: () => afterSalesApi.getHandovers(handoverStatusFilter !== 'ALL' ? { status: handoverStatusFilter } : undefined),
  });
  const warrantiesQuery = useQuery({ queryKey: ['after-sales', 'warranties'], queryFn: () => afterSalesApi.getWarranties(), enabled: activeTab === 'warranties' });
  const remindersQuery = useQuery({ queryKey: ['after-sales', 'reminders'], queryFn: () => afterSalesApi.getReminders(), enabled: activeTab === 'reminders' });

  const handleConflict = (err: any, closeFn: (v: boolean) => void) => {
    if (err?.response?.status === 409) { closeFn(false); queryClient.invalidateQueries({ queryKey: ['after-sales'] }); }
  };

  const scheduleMutation = useMutation({
    mutationFn: (p: { salesOrderId: number; scheduledDate: string; notes?: string }) => afterSalesApi.scheduleHandover(p),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['after-sales'] }); toast.success('Jadwal BASTK berhasil didaftarkan.'); setScheduleDialogOpen(false); },
    onError: (err: any) => toast.error(extractAfterSalesError(err, 'Gagal menjadwalkan BASTK.')),
  });

  const rescheduleMutation = useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: { scheduledDate: string; notes?: string } }) => afterSalesApi.rescheduleHandover(id, payload),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['after-sales'] }); toast.success('Jadwal BASTK berhasil diperbarui.'); setScheduleDialogOpen(false); },
    onError: (err: any) => { toast.error(extractAfterSalesError(err, 'Gagal menjadwalkan ulang BASTK.')); handleConflict(err, setScheduleDialogOpen); },
  });

  const completeMutation = useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: { checklist: Record<string, boolean>; notes?: string } }) =>
      afterSalesApi.completeHandover(id, { ...payload, customerSignUrl: 'SIGNED_DIGITALLY_ON_DELIVERY' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['after-sales'] });
      queryClient.invalidateQueries({ queryKey: ['vehicles'] });
      queryClient.invalidateQueries({ queryKey: ['sales-orders'] });
      toast.success('BASTK selesai, sertifikat garansi & pengingat servis perdana diterbitkan.');
      setChecklistOpen(false);
    },
    onError: (err: any) => { toast.error(extractAfterSalesError(err, 'Gagal menyelesaikan checklist BASTK.')); handleConflict(err, setChecklistOpen); },
  });

  const createReminderMutation = useMutation({
    mutationFn: (p: { customerId: number; reminderDate: string; serviceMileage: number; reminderNotes: string }) => afterSalesApi.createReminder(p),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['after-sales'] }); toast.success('Pengingat servis berhasil ditambahkan.'); setCreateReminderOpen(false); },
    onError: (err: any) => toast.error(extractAfterSalesError(err, 'Gagal menambahkan pengingat servis.')),
  });

  const markSentMutation = useMutation({
    mutationFn: (id: number) => afterSalesApi.markReminderSent(id),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['after-sales'] }); toast.success('Status pengingat ditandai terkirim.'); },
    onError: (err: any) => toast.error(extractAfterSalesError(err, 'Gagal memperbarui status pengingat.')),
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">Serah Terima & Garansi</h1>
          <p className="text-sm text-muted-foreground max-w-2xl">
            Penjadwalan BASTK, inspeksi digital 10-titik, penerbitan sertifikat garansi resmi, dan pengingat servis berkala.
          </p>
        </div>
        {canMutateHandover && (
          <Button onClick={() => { setScheduleMode('create'); setSelectedHandover(null); setScheduleDialogOpen(true); }}>
            <Calendar className="h-4 w-4 mr-1.5" strokeWidth={1.75} /> Jadwalkan BASTK
          </Button>
        )}
      </div>

      <AfterSalesStatsCards summary={summaryQuery.data?.data} />

      <Tabs value={activeTab} onValueChange={handleTabChange} className="space-y-4">
        <TabsList>
          <TabsTrigger value="handovers">Serah Terima (BASTK)</TabsTrigger>
          <TabsTrigger value="warranties">Sertifikat Garansi</TabsTrigger>
          <TabsTrigger value="reminders">Pengingat Servis</TabsTrigger>
        </TabsList>

        <TabsContent value="handovers">
          <HandoversTab
            handovers={handoversQuery.data?.data || []} isLoading={handoversQuery.isLoading} isError={handoversQuery.isError} refetch={handoversQuery.refetch}
            statusFilter={handoverStatusFilter} onStatusFilterChange={setHandoverStatusFilter} canMutate={canMutateHandover}
            onOpenChecklist={(h) => { setSelectedHandover(h); setChecklistOpen(true); }}
            onOpenReschedule={(h) => { setSelectedHandover(h); setScheduleMode('reschedule'); setScheduleDialogOpen(true); }}
            onOpenDocument={(h, autoPrint) => { setSelectedHandover(h); setDocumentState({ open: true, autoPrint }); }}
          />
        </TabsContent>

        <TabsContent value="warranties">
          <WarrantiesTab warranties={warrantiesQuery.data?.data || []} isLoading={warrantiesQuery.isLoading} isError={warrantiesQuery.isError} refetch={warrantiesQuery.refetch} />
        </TabsContent>

        <TabsContent value="reminders">
          <RemindersTab
            reminders={remindersQuery.data?.data || []} isLoading={remindersQuery.isLoading} isError={remindersQuery.isError} refetch={remindersQuery.refetch}
            statusFilter={reminderStatusFilter} onStatusFilterChange={setReminderStatusFilter} canMutate={canMutateReminder}
            onOpenCreate={() => setCreateReminderOpen(true)} onMarkSent={(id) => markSentMutation.mutate(id)}
          />
        </TabsContent>
      </Tabs>

      <ScheduleHandoverDialog
        open={scheduleDialogOpen} onOpenChange={setScheduleDialogOpen} mode={scheduleMode}
        initialSalesOrderId={salesOrderIdParam} targetHandover={selectedHandover}
        isPending={scheduleMutation.isPending || rescheduleMutation.isPending}
        onSubmitCreate={(payload) => scheduleMutation.mutate(payload)}
        onSubmitReschedule={(id, payload) => rescheduleMutation.mutate({ id, payload })}
      />
      <HandoverChecklistDialog
        open={checklistOpen} onOpenChange={setChecklistOpen} handover={selectedHandover}
        isPending={completeMutation.isPending} onSubmit={(id, payload) => completeMutation.mutate({ id, payload })}
      />
      <HandoverDocumentDialog
        open={documentState.open} onOpenChange={(open) => setDocumentState((p) => ({ ...p, open }))}
        handover={selectedHandover} autoPrint={documentState.autoPrint}
      />
      <CreateReminderDialog
        open={createReminderOpen} onOpenChange={setCreateReminderOpen}
        isPending={createReminderMutation.isPending} onSubmit={(payload) => createReminderMutation.mutate(payload)}
      />
    </div>
  );
};
