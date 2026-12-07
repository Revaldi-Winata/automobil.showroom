import React, { useState, useMemo } from 'react';
import { format } from 'date-fns';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { workshopApi, mechanicApi } from '../../../services/api';
import { WorkOrderItem, ServiceReservationItem, MechanicItem } from '../../../types/workshop';
import { Button } from '../../../components/ui/button';
import { Input } from '../../../components/ui/input';
import { DatePicker } from '../../../components/ui/date-picker';
import { Card, CardContent } from '../../../components/ui/card';
import { Tabs, TabsList, TabsTrigger } from '../../../components/ui/tabs';
import { IntakeTicketDialog } from '../../../components/workshop/IntakeTicketDialog';
import { ReassignMechanicDialog } from '../../../components/workshop/ReassignMechanicDialog';
import { AddWorkOrderPartDialog } from '../../../components/workshop/AddWorkOrderPartDialog';
import { CompleteWorkOrderDialog } from '../../../components/workshop/CompleteWorkOrderDialog';
import { WorkshopReservationsTable } from '../../../components/workshop/WorkshopReservationsTable';
import { WorkshopOrdersTable, WorkshopTabKey } from '../../../components/workshop/WorkshopOrdersTable';
import { Search, Ticket, CalendarClock, RefreshCw } from 'lucide-react';

export const WorkshopOrdersPage: React.FC = () => {
  const queryClient = useQueryClient();

  const [activeTab, setActiveTab] = useState<WorkshopTabKey>('PIT_ESTIMATION');
  const [search, setSearch] = useState('');
  const [reservationDateFilter, setReservationDateFilter] = useState('');

  const [isIntakeOpen, setIsIntakeOpen] = useState(false);
  const [isReassignOpen, setIsReassignOpen] = useState(false);
  const [isAddPartOpen, setIsAddPartOpen] = useState(false);
  const [isCompleteOpen, setIsCompleteOpen] = useState(false);
  const [selectedWO, setSelectedWO] = useState<WorkOrderItem | null>(null);

  const { data: ordersRes, isLoading: isOrdersLoading } = useQuery({
    queryKey: ['workshop-active-orders', search],
    queryFn: () => workshopApi.getWorkOrders({ search: search || undefined }),
    staleTime: 30_000,
    gcTime: 300_000,
  });

  const { data: reservationsRes, isLoading: isReservationsLoading } = useQuery({
    queryKey: ['workshop-reservations', search],
    queryFn: () => workshopApi.getReservations({ status: 'PENDING', search: search || undefined }),
    staleTime: 30_000,
    gcTime: 300_000,
  });

  const { data: mechanicsRes } = useQuery({
    queryKey: ['workshop-mechanics-list'],
    queryFn: () => mechanicApi.getMechanics(),
    staleTime: 30_000,
    gcTime: 300_000,
  });

  const allOrders: WorkOrderItem[] = Array.isArray(ordersRes?.data) ? ordersRes.data : [];
  const rawReservations: ServiceReservationItem[] = Array.isArray(reservationsRes?.data) ? reservationsRes.data : [];
  const mechanics: MechanicItem[] = Array.isArray(mechanicsRes?.data) ? mechanicsRes.data : [];

  const reservations = useMemo(() => {
    if (!reservationDateFilter) return rawReservations;
    return rawReservations.filter((r) => {
      try {
        return format(new Date(r.preferred_date), 'yyyy-MM-dd') === reservationDateFilter;
      } catch {
        return false;
      }
    });
  }, [rawReservations, reservationDateFilter]);

  const activeMechanics = useMemo(() => {
    const rank = (s: string) => (s === 'AVAILABLE' ? 0 : s === 'ON_DUTY' ? 1 : 2);
    return [...mechanics]
      .filter((m) => m.status !== 'INACTIVE' && m.status !== 'OFF')
      .sort((a, b) => rank(a.status) - rank(b.status));
  }, [mechanics]);

  const queueOrders = useMemo(
    () => allOrders.filter((wo) => ['TICKET_REGISTERED', 'REQUESTED'].includes(wo.status)),
    [allOrders]
  );

  const pitEstimationOrders = useMemo(
    () =>
      allOrders.filter((wo) =>
        ['INSPECTION_DIAGNOSING', 'ESTIMATION_APPROVED', 'WAITING_PAYMENT_APPROVAL', 'PAID_READY_TO_EXECUTE'].includes(
          wo.status
        )
      ),
    [allOrders]
  );

  const inProgressOrders = useMemo(() => allOrders.filter((wo) => wo.status === 'IN_PROGRESS'), [allOrders]);
  const completedOrders = useMemo(
    () => allOrders.filter((wo) => ['COMPLETED', 'CLOSED', 'CANCELLED'].includes(wo.status)),
    [allOrders]
  );

  const currentOrders = useMemo(() => {
    if (activeTab === 'QUEUE') return queueOrders;
    if (activeTab === 'PIT_ESTIMATION') return pitEstimationOrders;
    if (activeTab === 'IN_PROGRESS') return inProgressOrders;
    if (activeTab === 'COMPLETED') return completedOrders;
    return [];
  }, [activeTab, queueOrders, pitEstimationOrders, inProgressOrders, completedOrders]);

  const handleRefresh = () => {
    if (activeTab === 'RESERVATIONS') {
      queryClient.invalidateQueries({ queryKey: ['workshop-reservations'] });
    } else {
      queryClient.invalidateQueries({ queryKey: ['workshop-active-orders'] });
    }
    queryClient.invalidateQueries({ queryKey: ['workshop-mechanics-list'] });
  };

  return (
    <div className="space-y-5 font-sans">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">Operasional & SPK Servis</h1>
          <p className="text-sm text-muted-foreground">
            Kelola antrean servis, pilih mekanik, buat estimasi, hingga teruskan tagihan ke Kasir Bengkel.
          </p>
        </div>

        <Button
          size="sm"
          onClick={() => setIsIntakeOpen(true)}
        >
          <Ticket className="h-4 w-4 mr-1.5" strokeWidth={1.75} />
          + Ambil Antrean Servis
        </Button>
      </div>

      <Card className="shadow-xs">
        <CardContent className="p-4 space-y-3">
          <div className="flex flex-col sm:flex-row items-center gap-2.5">
            <div className="relative flex-1 w-full">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari No. Antrean, No. Polisi, Kode Reservasi, atau Nama Pelanggan..."
                className="pl-9"
              />
            </div>
            {activeTab === 'RESERVATIONS' && (
              <div className="flex items-center gap-1.5 w-full sm:w-56">
                <DatePicker
                  value={reservationDateFilter}
                  onChange={(d) => setReservationDateFilter(format(d, 'yyyy-MM-dd'))}
                  placeholder="Filter jadwal..."
                  className="h-9"
                />
                {reservationDateFilter && (
                  <Button type="button" variant="ghost" size="sm" onClick={() => setReservationDateFilter('')} className="h-9 px-2 text-xs shrink-0">
                    Reset
                  </Button>
                )}
              </div>
            )}
            <Button variant="outline" size="sm" onClick={handleRefresh} className="shrink-0">
              <RefreshCw className="w-3.5 h-3.5 mr-1.5" />
              Segarkan
            </Button>
          </div>

          <div className="overflow-x-auto">
            <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as WorkshopTabKey)}>
              <TabsList className="h-9 p-1 bg-muted/60 w-full sm:w-auto justify-start">
                <TabsTrigger value="RESERVATIONS" className="text-xs gap-1.5">
                  <CalendarClock className="w-3.5 h-3.5" />
                  Reservasi ({reservations.length})
                </TabsTrigger>
                <TabsTrigger value="QUEUE" className="text-xs gap-1.5">1. Antrean Tunggu ({queueOrders.length})</TabsTrigger>
                <TabsTrigger value="PIT_ESTIMATION" className="text-xs gap-1.5">2. Cek Pit & Nego ({pitEstimationOrders.length})</TabsTrigger>
                <TabsTrigger value="IN_PROGRESS" className="text-xs gap-1.5">3. Dikerjakan ({inProgressOrders.length})</TabsTrigger>
                <TabsTrigger value="COMPLETED" className="text-xs gap-1.5">4. Selesai & Tagihan ({completedOrders.length})</TabsTrigger>
              </TabsList>
            </Tabs>
          </div>
        </CardContent>
      </Card>

      <Card className="overflow-hidden shadow-xs">
        {activeTab === 'RESERVATIONS' ? (
          <WorkshopReservationsTable
            reservations={reservations}
            isLoading={isReservationsLoading}
            onCheckedIn={() => setActiveTab('QUEUE')}
          />
        ) : (
          <WorkshopOrdersTable
            orders={currentOrders}
            isLoading={isOrdersLoading}
            activeTab={activeTab}
            onReassign={(wo) => {
              setSelectedWO(wo);
              setIsReassignOpen(true);
            }}
            onAddPart={(wo) => {
              setSelectedWO(wo);
              setIsAddPartOpen(true);
            }}
            onComplete={(wo) => {
              setSelectedWO(wo);
              setIsCompleteOpen(true);
            }}
            onStarted={() => setActiveTab('IN_PROGRESS')}
          />
        )}
      </Card>

      <IntakeTicketDialog
        open={isIntakeOpen}
        onOpenChange={setIsIntakeOpen}
        activeMechanics={activeMechanics}
        onSuccess={(order) => setActiveTab(order?.status === 'INSPECTION_DIAGNOSING' ? 'PIT_ESTIMATION' : 'QUEUE')}
      />

      <ReassignMechanicDialog
        open={isReassignOpen}
        onOpenChange={(v) => {
          setIsReassignOpen(v);
          if (!v) setSelectedWO(null);
        }}
        workOrder={selectedWO}
        activeMechanics={activeMechanics}
        onSuccess={() => {
          if (activeTab === 'QUEUE') setActiveTab('PIT_ESTIMATION');
        }}
      />

      <AddWorkOrderPartDialog
        open={isAddPartOpen}
        onOpenChange={(v) => {
          setIsAddPartOpen(v);
          if (!v) setSelectedWO(null);
        }}
        workOrder={selectedWO}
      />

      <CompleteWorkOrderDialog
        open={isCompleteOpen}
        onOpenChange={(v) => {
          setIsCompleteOpen(v);
          if (!v) setSelectedWO(null);
        }}
        workOrder={selectedWO}
        onSuccess={() => setActiveTab('COMPLETED')}
      />
    </div>
  );
};

export default WorkshopOrdersPage;
