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
  RefreshCw,
  User,
} from 'lucide-react';

export const ActivitiesTab: React.FC = () => {
  const { t, language } = useLanguage();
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
          <Badge variant="outline" className="text-[10px] bg-emerald-500/10 text-emerald-600 border-emerald-500/20 flex items-center gap-1">
            <MessageSquare className="h-3 w-3" /> WhatsApp
          </Badge>
        );
      case 'PHONE_CALL':
        return (
          <Badge variant="outline" className="text-[10px] bg-blue-500/10 text-blue-600 border-blue-500/20 flex items-center gap-1">
            <Phone className="h-3 w-3" /> Telepon
          </Badge>
        );
      case 'SHOWROOM_VISIT':
        return (
          <Badge variant="outline" className="text-[10px] bg-purple-500/10 text-purple-600 border-purple-500/20 flex items-center gap-1">
            <Car className="h-3 w-3" /> Temu Showroom
          </Badge>
        );
      case 'TEST_DRIVE_SESSION':
        return (
          <Badge variant="outline" className="text-[10px] bg-amber-500/10 text-amber-600 border-amber-500/20 flex items-center gap-1">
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
        className: 'text-emerald-600 bg-emerald-500/10 border-emerald-500/20',
        icon: <CheckCircle2 className="h-3 w-3" />,
      };
    }
    const scheduled = new Date(scheduledDateStr);
    const now = new Date();
    const isToday =
      scheduled.getDate() === now.getDate() &&
      scheduled.getMonth() === now.getMonth() &&
      scheduled.getFullYear() === now.getFullYear();

    if (isToday) {
      return {
        label: 'Hari Ini',
        className: 'text-amber-600 bg-amber-500/10 border-amber-500/20',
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
    <div className="space-y-4">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-card/70 p-4 rounded-[20px] border border-border/70 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-[12px] bg-amber-500/10 text-amber-600 flex items-center justify-center shrink-0">
            <Calendar className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-foreground">
              {t('crm.activities.title') || 'Agenda Harian & Jadwal Kontak Tim Sales'}
            </h3>
            <p className="text-xs text-muted-foreground">
              Daftar rencana follow-up, janji temu showroom, dan komitmen jadwal agar tidak ada prospek yang terabaikan.
            </p>
          </div>
        </div>

        {/* Filter Buttons */}
        <div className="flex items-center gap-2">
          <div className="flex items-center bg-muted/60 p-1 rounded-[12px]">
            <Button
              type="button"
              size="sm"
              variant={filterStatus === 'PENDING' ? 'default' : 'ghost'}
              onClick={() => setFilterStatus('PENDING')}
              className="h-7 rounded-[8px] text-xs px-3"
            >
              Menunggu Kontak
            </Button>
            <Button
              type="button"
              size="sm"
              variant={filterStatus === 'COMPLETED' ? 'default' : 'ghost'}
              onClick={() => setFilterStatus('COMPLETED')}
              className="h-7 rounded-[8px] text-xs px-3"
            >
              Sudah Selesai
            </Button>
            <Button
              type="button"
              size="sm"
              variant={filterStatus === 'ALL' ? 'default' : 'ghost'}
              onClick={() => setFilterStatus('ALL')}
              className="h-7 rounded-[8px] text-xs px-3"
            >
              Semua
            </Button>
          </div>

          <Button variant="ghost" size="sm" onClick={() => refetch()} className="h-9 w-9 p-0 rounded-[12px]">
            <RefreshCw className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Activities Grid */}
      {isLoading ? (
        <div className="py-16 text-center text-xs text-muted-foreground">Memuat agenda aktivitas kontak...</div>
      ) : activities.length === 0 ? (
        <Card className="rounded-[20px] border-dashed border-border/80 p-12 text-center text-muted-foreground space-y-2">
          <CheckCircle2 className="h-10 w-10 text-emerald-500/60 mx-auto" />
          <p className="text-sm font-semibold text-foreground">Agenda Terkelola Rapi</p>
          <p className="text-xs max-w-sm mx-auto">
            Tidak ada komitmen kontak yang tertunda untuk status yang dipilih saat ini.
          </p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {activities.map((act) => {
            const customer = act.lead?.customer;
            const vehicle = act.lead?.interestedVehicle;
            const dueStatus = getDueDateStatus(act.scheduledDate, act.isCompleted);
            const scheduledFormatted = new Date(act.scheduledDate).toLocaleDateString(
              language === 'id' ? 'id-ID' : 'en-US',
              {
                weekday: 'short',
                day: 'numeric',
                month: 'short',
                hour: '2-digit',
                minute: '2-digit',
              }
            );

            return (
              <Card
                key={act.id}
                className={`rounded-[18px] border p-4 shadow-sm space-y-3 transition-all ${
                  act.isCompleted ? 'bg-card/70 border-border/60 opacity-90' : 'bg-card border-border/80'
                }`}
              >
                {/* Header: Customer, Badges */}
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <User className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                      <h4 className="text-sm font-bold text-foreground truncate">
                        {customer?.fullName || 'Tamu Showroom'}
                      </h4>
                    </div>
                    <p className="text-xs font-mono text-muted-foreground flex items-center gap-1 mt-0.5">
                      <Phone className="h-3 w-3" /> {customer?.phone || '-'}
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {getMethodBadge(act.method)}
                    <Badge variant="outline" className={`text-[10px] flex items-center gap-1 font-mono ${dueStatus.className}`}>
                      {dueStatus.icon}
                      <span>{dueStatus.label}</span>
                    </Badge>
                  </div>
                </div>

                {/* Notes & Agenda Content */}
                <div className="rounded-[12px] bg-muted/30 p-2.5 border border-border/40 text-xs text-foreground/90 space-y-1">
                  <p className="text-[10px] uppercase font-mono text-muted-foreground font-semibold">Komitmen Tindak Lanjut:</p>
                  <p className="leading-relaxed">&ldquo;{act.notes}&rdquo;</p>
                </div>

                {/* Outcome Notes if completed */}
                {act.outcomeStatus && (
                  <div className="rounded-[10px] bg-emerald-500/10 border border-emerald-500/20 p-2 text-xs text-emerald-800 space-y-0.5">
                    <span className="text-[10px] font-bold uppercase font-mono block">Hasil Tindak Lanjut:</span>
                    <p>{act.outcomeStatus}</p>
                  </div>
                )}

                {/* Vehicle of Interest */}
                {vehicle && (
                  <div className="flex items-center gap-2 text-xs text-muted-foreground pt-0.5">
                    <Car className="h-3.5 w-3.5 text-primary shrink-0" />
                    <span className="font-semibold text-foreground truncate">
                      {vehicle.variant?.model?.brand?.name} {vehicle.variant?.model?.name} ({vehicle.manufactureYear})
                    </span>
                  </div>
                )}

                {/* Footer: Date & Complete Button */}
                <div className="pt-2 border-t border-border/40 flex items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-1.5 text-muted-foreground font-mono text-[11px]">
                    <Clock className="h-3 w-3" />
                    <span>{scheduledFormatted}</span>
                  </div>

                  {!act.isCompleted ? (
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => setCompleteModalState({ isOpen: true, activityId: act.id })}
                      className="h-7 px-3 rounded-[8px] text-xs bg-emerald-600 hover:bg-emerald-700 text-white flex items-center gap-1 font-semibold"
                    >
                      <CheckCircle2 className="h-3 w-3" />
                      <span>Tandai Selesai</span>
                    </Button>
                  ) : (
                    <span className="text-emerald-600 font-medium text-[11px] flex items-center gap-1">
                      <CheckCircle2 className="h-3.5 w-3.5" /> Selesai
                    </span>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Complete Follow-up Dialog */}
      <Dialog
        open={completeModalState.isOpen}
        onOpenChange={() => setCompleteModalState({ isOpen: false, activityId: null })}
      >
        <DialogContent className="max-w-md rounded-[24px] p-6 border-border/80 shadow-2xl">
          <DialogHeader>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5 text-emerald-600" />
              <DialogTitle className="text-base font-bold text-foreground">
                Selesaikan Agenda Kontak Follow-Up
              </DialogTitle>
            </div>
          </DialogHeader>

          <div className="space-y-3 pt-2 text-xs">
            <label className="font-medium text-foreground">Catatan Hasil Pembicaraan / Kesepakatan Konsumen *</label>
            <Textarea
              rows={4}
              required
              placeholder="Contoh: Konsumen setuju menerima kiriman lembar spek kaca dan siap visit showroom Sabtu jam 14.00 WIB."
              value={outcomeNotes}
              onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setOutcomeNotes(e.target.value)}
              className="rounded-[12px] text-xs resize-none"
            />
          </div>

          <DialogFooter className="pt-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setCompleteModalState({ isOpen: false, activityId: null })}
              className="rounded-[12px] text-xs"
            >
              Batal
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={!outcomeNotes.trim() || completeMutation.isPending}
              onClick={() => {
                if (completeModalState.activityId) {
                  completeMutation.mutate({
                    id: completeModalState.activityId,
                    notes: outcomeNotes.trim(),
                  });
                }
              }}
              className="rounded-[12px] text-xs bg-emerald-600 hover:bg-emerald-700 text-white"
            >
              {completeMutation.isPending ? 'Menyimpan...' : 'Simpan & Selesaikan'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};
