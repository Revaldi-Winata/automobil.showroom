import React, { useState } from 'react';
import { useLanguage } from '../../../context/LanguageContext';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { crmApi } from '../../../services/api';
import { useToast } from '../../../context/ToastContext';
import { CrmInquiry } from '../../../types/crm';
import { Badge } from '../../../components/ui/badge';
import { Button } from '../../../components/ui/button';
import { Card } from '../../../components/ui/card';
import { Tabs, TabsList, TabsTrigger } from '../../../components/ui/tabs';
import {
  MessageSquare,
  Clock,
  CheckCircle2,
  Phone,
  Car,
  User,
  ExternalLink,
  Globe,
  Bot,
  Share2,
  Inbox,
  AlertCircle,
  Calendar,
} from 'lucide-react';
import { TestDriveScheduleModal as CreateTestDriveModal } from '../../../components/test-drives/TestDriveScheduleModal';

export const InquiriesPage: React.FC = () => {
  const { language } = useLanguage();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [activeFilter, setActiveFilter] = useState<'UNANSWERED' | 'ANSWERED' | 'ALL'>('UNANSWERED');
  const [testDriveModal, setTestDriveModal] = useState<{ open: boolean; vehicleId?: number; customerId?: number }>({
    open: false,
  });

  const { data: inquiriesData, isLoading, refetch } = useQuery({
    queryKey: ['crm-inquiries', activeFilter],
    queryFn: () => {
      const isAnswered = activeFilter === 'ALL' ? undefined : activeFilter === 'ANSWERED';
      return crmApi.getInquiries(isAnswered);
    },
  });

  const inquiries: CrmInquiry[] = inquiriesData?.data || [];

  // Metrics
  const totalCount = inquiries.length;
  const unansweredCount = inquiries.filter((i) => !i.isAnswered).length;
  const answeredCount = inquiries.filter((i) => i.isAnswered).length;

  const answerMutation = useMutation({
    mutationFn: async (id: number) => {
      return crmApi.answerInquiry(id);
    },
    onSuccess: (res: any) => {
      queryClient.invalidateQueries({ queryKey: ['crm-inquiries'] });
      toast.success(res.message || 'Pesan berhasil ditandai telah dijawab.');
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Gagal memperbarui status pesan.');
    },
  });

  const roundRobinMutation = useMutation({
    mutationFn: async (leadId: number) => {
      return crmApi.roundRobinAssign(leadId);
    },
    onSuccess: (res: any) => {
      queryClient.invalidateQueries({ queryKey: ['crm-inquiries'] });
      queryClient.invalidateQueries({ queryKey: ['crm-leads'] });
      toast.success(res.message || 'Prospek berhasil didelegasikan ke Sales Showroom!');
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Gagal mendelegasikan prospek.');
    },
  });

  const handleOpenWhatsApp = (inquiry: CrmInquiry) => {
    const rawPhone = inquiry.lead?.customer?.phone || '';
    let cleanPhone = rawPhone.replace(/\D/g, '');
    if (cleanPhone.startsWith('0')) {
      cleanPhone = '62' + cleanPhone.slice(1);
    }
    const defaultText = `Halo ${inquiry.lead?.customer?.fullName || 'Bapak/Ibu'}, terima kasih telah menghubungi AutoMobil Showroom terkait: "${inquiry.inquiryNotes}". Kami siap membantu rincian unit dan jadwal temu showroom.`;
    window.open(`https://wa.me/${cleanPhone}?text=${encodeURIComponent(defaultText)}`, '_blank');
  };

  const getSourceBadge = (source?: string) => {
    switch (source) {
      case 'WEBSITE_CATALOG':
        return (
          <Badge variant="outline" className="text-[11px] rounded-md select-text bg-blue-50 text-blue-700 border-blue-200 flex items-center gap-1 font-medium">
            <Globe className="h-3 w-3" /> Web Katalog
          </Badge>
        );
      case 'AI_ASSISTANT':
        return (
          <Badge variant="outline" className="text-[11px] rounded-md select-text bg-purple-50 text-purple-700 border-purple-200 flex items-center gap-1 font-medium">
            <Bot className="h-3 w-3" /> Asisten AI
          </Badge>
        );
      case 'WHATSAPP_INQUIRY':
        return (
          <Badge variant="outline" className="text-[11px] rounded-md select-text bg-emerald-50 text-emerald-700 border-emerald-200 flex items-center gap-1 font-medium">
            <Share2 className="h-3 w-3" /> WhatsApp
          </Badge>
        );
      default:
        return (
          <Badge variant="outline" className="text-[11px] rounded-md select-text text-zinc-700 bg-zinc-100 border-zinc-200 font-medium">
            Saluran Digital
          </Badge>
        );
    }
  };

  return (
    <div className="space-y-5">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-foreground">
            Pesan Masuk Web
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Pertanyaan calon konsumen dari website katalog, WhatsApp gateway, dan AI Gemini.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Tabs value={activeFilter} onValueChange={(v: any) => setActiveFilter(v)}>
            <TabsList className="h-9 rounded-sm bg-muted/60 p-1 border border-border/80">
              <TabsTrigger
                value="UNANSWERED"
                className="text-xs rounded-md h-7 px-3 font-semibold data-[state=active]:bg-white data-[state=active]:text-foreground data-[state=active]:shadow-xs"
              >
                Belum Dijawab
              </TabsTrigger>
              <TabsTrigger
                value="ANSWERED"
                className="text-xs rounded-md h-7 px-3 font-semibold data-[state=active]:bg-white data-[state=active]:text-foreground data-[state=active]:shadow-xs"
              >
                Sudah Dijawab
              </TabsTrigger>
              <TabsTrigger
                value="ALL"
                className="text-xs rounded-md h-7 px-3 font-semibold data-[state=active]:bg-white data-[state=active]:text-foreground data-[state=active]:shadow-xs"
              >
                Semua
              </TabsTrigger>
            </TabsList>
          </Tabs>
        </div>
      </div>

      {/* Sleek Horizontal Metric Strip */}
      <div className="flex items-center gap-3 bg-card px-4 py-2.5 rounded-sm border border-border/80 overflow-x-auto text-xs shadow-xs">
        <div className="flex items-center gap-2 pr-3 border-r border-border/50 shrink-0">
          <span className="text-muted-foreground">Total Pesan:</span>
          <span className="font-mono font-bold text-foreground text-sm select-text">{totalCount}</span>
        </div>
        <div className="flex items-center gap-2 pr-3 border-r border-border/50 shrink-0">
          <span className="text-muted-foreground">Menunggu Respon:</span>
          <span className="font-mono font-bold text-amber-600 text-sm select-text">{unansweredCount}</span>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <span className="text-muted-foreground">Telah Dibalas:</span>
          <span className="font-mono font-bold text-emerald-600 text-sm select-text">{answeredCount}</span>
        </div>
      </div>

      {/* Inquiries Content List */}
      {isLoading ? (
        <div className="py-16 text-center text-xs text-muted-foreground font-mono">
          Memuat pesan masuk...
        </div>
      ) : inquiries.length === 0 ? (
        <Card className="rounded-lg border border-dashed border-border/80 p-12 text-center text-muted-foreground space-y-2 bg-card">
          <CheckCircle2 className="h-10 w-10 text-emerald-500/60 mx-auto" />
          <p className="text-sm font-semibold text-foreground">Tidak Ada Pesan Tertunda</p>
          <p className="text-xs max-w-sm mx-auto">
            Seluruh pertanyaan calon konsumen dari website publik dan asisten AI telah direspon dengan baik.
          </p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {inquiries.map((inq) => {
            const customer = inq.lead?.customer;
            const vehicle = inq.lead?.interestedVehicle;
            const timeAgo = new Date(inq.createdAt).toLocaleTimeString(language === 'id' ? 'id-ID' : 'en-US', {
              hour: '2-digit',
              minute: '2-digit',
            });

            return (
              <Card
                key={inq.id}
                className="rounded-lg border border-border/80 p-4 shadow-xs hover:border-border transition-all space-y-3 bg-card"
              >
                {/* Header: Customer Name, Time, Source Badge */}
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <User className="h-4 w-4 text-muted-foreground shrink-0" />
                      <h4 className="text-sm font-bold text-foreground truncate">
                        {customer?.fullName || 'Pengunjung Web'}
                      </h4>
                    </div>
                    <p className="text-xs font-mono text-muted-foreground flex items-center gap-1 mt-0.5 select-text">
                      <Phone className="h-3 w-3" />
                      {customer?.phone || '-'}
                    </p>
                  </div>

                  <div className="flex flex-col items-end gap-1 shrink-0">
                    {getSourceBadge(inq.source)}
                    <span className="text-[10px] text-muted-foreground font-mono flex items-center gap-0.5 select-text">
                      <Clock className="h-2.5 w-2.5" /> {timeAgo}
                    </span>
                  </div>
                </div>

                {/* Message Body */}
                <div className="rounded-lg bg-muted/40 p-3 border border-border/60 text-xs text-foreground/90 leading-relaxed font-sans">
                  <p className="font-semibold text-muted-foreground text-[10px] uppercase mb-1">
                    Pesan Pertanyaan:
                  </p>
                  &ldquo;{inq.inquiryNotes}&rdquo;
                </div>

                {/* Attached Vehicle Preview */}
                {vehicle && (
                  <div className="rounded-lg bg-card border border-border/70 p-2.5 flex items-center gap-2.5 text-xs">
                    <Car className="h-4 w-4 text-primary shrink-0" />
                    <span className="font-semibold text-foreground truncate">
                      {vehicle.variant?.model?.brand?.name} {vehicle.variant?.model?.name} {vehicle.variant?.name} ({vehicle.manufactureYear})
                    </span>
                    <span className="font-mono text-muted-foreground ml-auto shrink-0 font-bold select-text">
                      Rp {(Number(vehicle.price) / 1_000_000).toLocaleString('id-ID')} Jt
                    </span>
                  </div>
                )}

                {/* Footer Action Buttons */}
                <div className="pt-2 border-t border-border/50 flex items-center justify-between gap-2">
                  <div className="text-[11px] text-muted-foreground">
                    {inq.isAnswered ? (
                      <span className="text-emerald-700 font-medium flex items-center gap-1">
                        <CheckCircle2 className="h-3.5 w-3.5" /> Sudah Dibalas
                      </span>
                    ) : (
                      <span className="text-amber-700 font-medium flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5" /> Perlu Respon Segera
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 flex-wrap justify-end">
                    {/* Schedule Appointment / Test Drive */}
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        setTestDriveModal({
                          open: true,
                          vehicleId: vehicle?.id,
                          customerId: customer?.id,
                        })
                      }
                      className="h-8 px-2.5 rounded-lg text-xs text-blue-700 border-blue-200 hover:bg-blue-50 flex items-center gap-1 font-medium"
                    >
                      <Calendar className="h-3 w-3" />
                      <span>Jadwal Janji Temu</span>
                    </Button>

                    {/* WhatsApp Quick Reply */}
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => handleOpenWhatsApp(inq)}
                      className="h-8 px-2.5 rounded-lg text-xs text-emerald-700 border-emerald-200 hover:bg-emerald-50 flex items-center gap-1 font-medium"
                    >
                      <ExternalLink className="h-3 w-3" />
                      <span>Balas WA</span>
                    </Button>

                    {/* Mark Answered */}
                    {!inq.isAnswered && (
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => answerMutation.mutate(inq.id)}
                        disabled={answerMutation.isPending}
                        className="h-8 px-2 rounded-lg text-xs text-muted-foreground hover:text-foreground"
                      >
                        Tandai Dijawab
                      </Button>
                    )}

                    {/* Round-Robin Dispatch */}
                    {inq.lead && !inq.lead.assignedSalesId && (
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => roundRobinMutation.mutate(inq.leadId)}
                        disabled={roundRobinMutation.isPending}
                        className="h-8 px-2.5 rounded-lg text-xs bg-primary text-primary-foreground hover:bg-primary/90 flex items-center gap-1 font-semibold shadow-xs"
                      >
                        <Share2 className="h-3 w-3" />
                        <span>Disposisi Sales</span>
                      </Button>
                    )}
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Modal Jadwalkan Test Drive / Janji Temu */}
      <CreateTestDriveModal
        open={testDriveModal.open}
        onOpenChange={(open) => setTestDriveModal({ open })}
        initialVehicleId={testDriveModal.vehicleId}
        initialCustomerId={testDriveModal.customerId}
        initialBookingSource="SALES_ONLINE"
      />
    </div>
  );
};
