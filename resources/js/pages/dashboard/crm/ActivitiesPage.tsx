import React, { useState } from 'react';
import { useLanguage } from '../../../context/LanguageContext';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { crmApi } from '../../../services/api';
import { useToast } from '../../../context/ToastContext';
import { CrmFollowUp } from '../../../types/crm';
import { Badge } from '../../../components/ui/badge';
import { Button } from '../../../components/ui/button';
import { Card } from '../../../components/ui/card';
import { Textarea } from '../../../components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '../../../components/ui/dialog';
import {
  Calendar,
  Clock,
  CheckCircle2,
  Phone,
  MessageSquare,
  Car,
  AlertTriangle,
  User,
  CheckSquare,
  AlertCircle,
  CalendarCheck,
} from 'lucide-react';

export const ActivitiesPage: React.FC = () => {
  const { language } = useLanguage();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [filterStatus, setFilterStatus] = useState<'ALL' | 'PENDING' | 'COMPLETED'>('PENDING');
  const [completeModalState, setCompleteModalState] = useState<{
    isOpen: boolean;
    activityId: number | null;
  }>({ isOpen: false, activityId: null });
  const [outcomeNotes, setOutcomeNotes] = useState('');

  const { data: activitiesData, isLoading, refetch } = useQuery({
    queryKey: ['crm-activities', filterStatus],
    queryFn: () => {
      const isCompleted = filterStatus === 'ALL' ? undefined : filterStatus === 'COMPLETED';
      return crmApi.getActivities({ isCompleted });
    },
  });

  const activities: CrmFollowUp[] = activitiesData?.data || [];

  // Metrics
  const totalCount = activities.length;
  const pendingCount = activities.filter((a) => !a.isCompleted).length;
  const completedCount = activities.filter((a) => a.isCompleted).length;

  const now = new Date();
  const todayCount = activities.filter((a) => {
    if (a.isCompleted) return false;
    const d = new Date(a.scheduledDate);
    return (
      d.getDate() === now.getDate() &&
      d.getMonth() === now.getMonth() &&
      d.getFullYear() === now.getFullYear()
    );
  }).length;

  const overdueCount = activities.filter((a) => {
    if (a.isCompleted) return false;
    const d = new Date(a.scheduledDate);
    return d < now;
  }).length;

  const completeMutation = useMutation({
    mutationFn: async ({ id, notes }: { id: number; notes: string }) => {
      return crmApi.completeFollowUp(id, notes);
    },
    onSuccess: (res: any) => {
      queryClient.invalidateQueries({ queryKey: ['crm-activities'] });
      queryClient.invalidateQueries({ queryKey: ['crm-leads'] });
      toast.success(res.message || 'Jadwal kontak berhasil ditandai selesai.');
      setCompleteModalState({ isOpen: false, activityId: null });
      setOutcomeNotes('');
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Gagal memperbarui status aktivitas.');
    },
  });

  const getMethodBadge = (method?: string) => {
    switch (method) {
      case 'WHATSAPP_CHAT':
        return (
          <Badge variant="outline" className="text-[10px] bg-emerald-500/10 text-emerald-600 border-emerald-500/20 flex items-center gap-1 font-medium">
            <MessageSquare className="h-3 w-3" /> WhatsApp
          </Badge>
        );
      case 'PHONE_CALL':
        return (
          <Badge variant="outline" className="text-[10px] bg-blue-500/10 text-blue-600 border-blue-500/20 flex items-center gap-1 font-medium">
            <Phone className="h-3 w-3" /> Telepon
          </Badge>
        );
      case 'SHOWROOM_VISIT':
        return (
          <Badge variant="outline" className="text-[10px] bg-purple-500/10 text-purple-600 border-purple-500/20 flex items-center gap-1 font-medium">
            <Car className="h-3 w-3" /> Temu Showroom
          </Badge>
        );
      case 'TEST_DRIVE_SESSION':
        return (
          <Badge variant="outline" className="text-[10px] bg-amber-500/10 text-amber-600 border-amber-500/20 flex items-center gap-1 font-medium">
            <Calendar className="h-3 w-3" /> Uji Kendara
          </Badge>
        );
      default:
        return (
          <Badge variant="outline" className="text-[10px]">
            Follow-Up
          </Badge>
        );
    }
  };

  const getDueDateStatus = (scheduledDateStr: string, isCompleted?: boolean) => {
    if (isCompleted) {
      return {
        label: 'Selesai',
        className: 'text-emerald-600 bg-emerald-500/10 border-emerald-500/20 font-medium',
        icon: <CheckCircle2 className="h-3 w-3" />,
      };
    }
    const scheduled = new Date(scheduledDateStr);
    const isToday =
      scheduled.getDate() === now.getDate() &&
      scheduled.getMonth() === now.getMonth() &&
      scheduled.getFullYear() === now.getFullYear();

    if (isToday) {
      return {
        label: 'Hari Ini',
        className: 'text-amber-600 bg-amber-500/10 border-amber-500/20 font-bold',
        icon: <Clock className="h-3 w-3" />,
      };
    }

    if (scheduled < now) {
      return {
        label: 'Terlambat',
        className: 'text-rose-600 bg-rose-500/10 border-rose-500/20 font-bold',
        icon: <AlertTriangle className="h-3 w-3" />,
      };
    }

    return {
      label: 'Mendatang',
      className: 'text-muted-foreground bg-muted/40 border-border/60',
      icon: <Calendar className="h-3 w-3" />,
    };
  };

  return (
    <div className="space-y-5">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-foreground">
            Jadwal Kontak
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Agenda harian tindak lanjut, panggilan telepon, dan temu janji konsumen.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {/* Filter Status Pills */}
          <div className="flex items-center gap-1 bg-muted/60 p-1 rounded-[10px] border border-border/80 h-9">
            <Button
              type="button"
              size="sm"
              variant={filterStatus === 'PENDING' ? 'default' : 'ghost'}
              onClick={() => setFilterStatus('PENDING')}
              className="h-7 px-3 rounded-md text-xs font-semibold"
            >
              Menunggu ({pendingCount})
            </Button>
            <Button
              type="button"
              size="sm"
              variant={filterStatus === 'COMPLETED' ? 'default' : 'ghost'}
              onClick={() => setFilterStatus('COMPLETED')}
              className="h-7 px-3 rounded-md text-xs font-semibold"
            >
              Selesai ({completedCount})
            </Button>
            <Button
              type="button"
              size="sm"
              variant={filterStatus === 'ALL' ? 'default' : 'ghost'}
              onClick={() => setFilterStatus('ALL')}
              className="h-7 px-3 rounded-md text-xs font-semibold"
            >
              Semua ({totalCount})
            </Button>
          </div>
        </div>
      </div>

      {/* Sleek Horizontal Metric Strip */}
      <div className="flex items-center gap-3 bg-card px-4 py-2.5 rounded-[10px] border border-border/80 overflow-x-auto text-xs shadow-xs">
        <div className="flex items-center gap-2 pr-3 border-r border-border/50 shrink-0">
          <span className="text-muted-foreground">Total Agenda:</span>
          <span className="font-mono font-bold text-foreground text-sm select-text">{totalCount}</span>
        </div>
        <div className="flex items-center gap-2 pr-3 border-r border-border/50 shrink-0">
          <span className="text-muted-foreground">Janji Hari Ini:</span>
          <span className="font-mono font-bold text-amber-600 text-sm select-text">{todayCount}</span>
        </div>
        <div className="flex items-center gap-2 pr-3 border-r border-border/50 shrink-0">
          <span className="text-muted-foreground">Perlu Respon (Lewat):</span>
          <span className="font-mono font-bold text-rose-600 text-sm select-text">{overdueCount}</span>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <span className="text-muted-foreground">Telah Terlaksana:</span>
          <span className="font-mono font-bold text-emerald-600 text-sm select-text">{completedCount}</span>
        </div>
      </div>

      {/* Activities Timeline / Cards List */}
      {isLoading ? (
        <div className="py-16 text-center text-xs text-muted-foreground">
          Memuat jadwal aktivitas...
        </div>
      ) : activities.length === 0 ? (
        <Card className="rounded-[20px] border-dashed border-border/80 p-12 text-center text-muted-foreground space-y-2">
          <CheckCircle2 className="h-10 w-10 text-emerald-500/60 mx-auto" />
          <p className="text-sm font-semibold text-foreground">Tidak Ada Jadwal Tertunda</p>
          <p className="text-xs max-w-sm mx-auto">
            Semua agenda kontak dan janji temu konsumen telah diselesaikan dengan baik.
          </p>
        </Card>
      ) : (
        <div className="space-y-3">
          {activities.map((act) => {
            const customer = act.lead?.customer;
            const vehicle = act.lead?.interestedVehicle;
            const dueStatus = getDueDateStatus(act.scheduledDate, act.isCompleted);
            const dateDisplay = new Date(act.scheduledDate).toLocaleDateString(
              language === 'id' ? 'id-ID' : 'en-US',
              {
                weekday: 'short',
                day: 'numeric',
                month: 'short',
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
              }
            );

            return (
              <Card
                key={act.id}
                className="rounded-[14px] border border-border/80 p-4 shadow-xs hover:border-border transition-all bg-card space-y-3"
              >
                {/* Top Row: Method, Due Date Badge, Time */}
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-2">
                    {getMethodBadge(act.method)}
                    <Badge variant="outline" className={`text-[11px] px-2 py-0.5 rounded-md select-text font-medium flex items-center gap-1 ${dueStatus.className}`}>
                      {dueStatus.icon}
                      <span>{dueStatus.label}</span>
                    </Badge>
                  </div>

                  <span className="text-xs font-mono text-muted-foreground flex items-center gap-1 select-text">
                    <Clock className="h-3 w-3" />
                    {dateDisplay}
                  </span>
                </div>

                {/* Content: Customer & Note */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1">
                  {/* Col 1: Customer info */}
                  <div className="space-y-1">
                    <div className="flex items-center gap-1.5">
                      <User className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                      <span className="font-bold text-xs text-foreground truncate">
                        {customer?.fullName || 'Tamu Showroom'}
                      </span>
                    </div>
                    <p className="text-xs font-mono text-muted-foreground flex items-center gap-1 select-text">
                      <Phone className="h-3 w-3 text-muted-foreground/70" />
                      {customer?.phone || '-'}
                    </p>
                    {vehicle && (
                      <p className="text-[11px] text-muted-foreground flex items-center gap-1 pt-0.5">
                        <Car className="h-3 w-3 text-primary shrink-0" />
                        <span className="truncate">{vehicle.variant?.model?.brand?.name} {vehicle.variant?.model?.name}</span>
                      </p>
                    )}
                  </div>

                  {/* Col 2: Notes & Goals */}
                  <div className="md:col-span-2 rounded-lg bg-muted/40 p-3 border border-border/60 text-xs text-foreground/90 leading-relaxed font-sans space-y-1">
                    <span className="text-[10px] font-semibold text-muted-foreground uppercase font-mono block">
                      Rencana Pembahasan:
                    </span>
                    <p className="whitespace-pre-wrap">{act.notes}</p>

                    {act.outcomeStatus && (
                      <div className="pt-2 mt-2 border-t border-border/50 text-[11px] text-emerald-700 font-medium">
                        <span className="font-bold">Hasil Tindak Lanjut: </span>
                        {act.outcomeStatus}
                      </div>
                    )}
                  </div>
                </div>

                {/* Footer: Sales Staff & Action Button */}
                <div className="pt-2 border-t border-border/50 flex items-center justify-between gap-2">
                  <span className="text-[11px] text-muted-foreground">
                    Ditugaskan ke: <span className="font-medium text-foreground">{act.salesStaff?.fullName || 'Sales Showroom'}</span>
                  </span>

                  {!act.isCompleted && (
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => {
                        setCompleteModalState({ isOpen: true, activityId: act.id });
                        setOutcomeNotes('');
                      }}
                      className="h-8 px-3 rounded-lg text-xs bg-emerald-600 hover:bg-emerald-700 text-white font-semibold flex items-center gap-1 shadow-xs"
                    >
                      <CheckCircle2 className="h-3 w-3" />
                      <span>Selesaikan Jadwal</span>
                    </Button>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Modal Dialog Selesaikan Jadwal (Compact Outcome Notes) */}
      <Dialog
        open={completeModalState.isOpen}
        onOpenChange={(open) => {
          if (!open) setCompleteModalState({ isOpen: false, activityId: null });
        }}
      >
        <DialogContent className="max-w-md rounded-[14px] p-5 border border-border/80 shadow-lg bg-card">
          <DialogHeader>
            <div className="flex items-center gap-2">
              <div className="h-8 w-8 rounded-lg bg-emerald-500/10 text-emerald-600 flex items-center justify-center">
                <CheckCircle2 className="h-4 w-4" />
              </div>
              <div>
                <DialogTitle className="text-base font-bold text-foreground">
                  Catat Hasil Tindak Lanjut
                </DialogTitle>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Tuliskan kesimpulan percakapan sebelum menandai agenda selesai
                </p>
              </div>
            </div>
          </DialogHeader>

          <div className="space-y-3 pt-2">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-foreground">
                Hasil / Respon Konsumen *
              </label>
              <Textarea
                rows={3}
                placeholder="Contoh: Konsumen bersedia test drive hari Sabtu jam 10 pagi, minta siapkan Innova Zenix..."
                value={outcomeNotes}
                onChange={(e) => setOutcomeNotes(e.target.value)}
                className="rounded-lg text-xs"
              />
            </div>
          </div>

          <DialogFooter className="pt-2 border-t border-border/50">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setCompleteModalState({ isOpen: false, activityId: null })}
              className="rounded-lg text-xs h-9"
            >
              Batal
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={completeMutation.isPending || !outcomeNotes.trim()}
              onClick={() => {
                if (completeModalState.activityId) {
                  completeMutation.mutate({
                    id: completeModalState.activityId,
                    notes: outcomeNotes.trim(),
                  });
                }
              }}
              className="rounded-lg text-xs h-9 px-4 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold shadow-xs"
            >
              {completeMutation.isPending ? 'Menyimpan...' : 'Simpan'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};
