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
  RefreshCw,
  Globe,
  Bot,
  Share2,
} from 'lucide-react';

export const InquiriesTab: React.FC = () => {
  const { t, language } = useLanguage();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [activeFilter, setActiveFilter] = useState<'UNANSWERED' | 'ANSWERED' | 'ALL'>('UNANSWERED');

  const { data: inquiriesData, isLoading, refetch } = useQuery({
    queryKey: ['crm-inquiries', activeFilter],
    queryFn: () => {
      const isAnswered = activeFilter === 'ALL' ? undefined : activeFilter === 'ANSWERED';
      return crmApi.getInquiries(isAnswered);
    },
  });

  const inquiries: CrmInquiry[] = inquiriesData?.data || [];

  const answerMutation = useMutation({
    mutationFn: async (id: number) => {
      return crmApi.answerInquiry(id);
    },
    onSuccess: (res: any) => {
      queryClient.invalidateQueries({ queryKey: ['crm-inquiries'] });
      toast.success(res.message || 'Pesan inquiry berhasil ditandai telah dijawab.');
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Gagal memperbarui status inquiry.');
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
    const defaultText = `Halo ${inquiry.lead?.customer?.fullName || 'Bapak/Ibu'}, terima kasih telah bertanya di AutoMobil Showroom terkait: "${inquiry.inquiryNotes}". Kami siap membantu rincian unit dan jadwal visit showroom.`;
    window.open(`https://wa.me/${cleanPhone}?text=${encodeURIComponent(defaultText)}`, '_blank');
  };

  const getSourceBadge = (source?: string) => {
    switch (source) {
      case 'WEBSITE_CATALOG':
        return (
          <Badge variant="outline" className="text-[10px] bg-blue-500/10 text-blue-600 border-blue-500/20 flex items-center gap-1">
            <Globe className="h-3 w-3" /> Web Catalog
          </Badge>
        );
      case 'AI_ASSISTANT':
        return (
          <Badge variant="outline" className="text-[10px] bg-purple-500/10 text-purple-600 border-purple-500/20 flex items-center gap-1">
            <Bot className="h-3 w-3" /> AI Assistant
          </Badge>
        );
      case 'WHATSAPP_INQUIRY':
        return (
          <Badge variant="outline" className="text-[10px] bg-emerald-500/10 text-emerald-600 border-emerald-500/20 flex items-center gap-1">
            <Share2 className="h-3 w-3" /> WhatsApp
          </Badge>
        );
      default:
        return (
          <Badge variant="outline" className="text-[10px]">
            Digital Inbound
          </Badge>
        );
    }
  };

  return (
    <div className="space-y-4">
      {/* Top Header & Triage Explainer */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-card/70 p-4 rounded-[20px] border border-border/70 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-[12px] bg-blue-500/10 text-blue-600 flex items-center justify-center shrink-0">
            <MessageSquare className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-foreground">
              {t('crm.inquiries.title') || 'Kotak Pesan Masuk Digital (Lead Triage)'}
            </h3>
            <p className="text-xs text-muted-foreground">
              Dikelola oleh Admin Digital / CRM untuk respon cepat (&lt; 15 menit) sebelum didelegasikan ke Sales Showroom.
            </p>
          </div>
        </div>

        {/* Tab Filters */}
        <div className="flex items-center gap-2">
          <Tabs value={activeFilter} onValueChange={(v: any) => setActiveFilter(v)}>
            <TabsList className="h-9 rounded-[12px] bg-muted/60 p-1">
              <TabsTrigger value="UNANSWERED" className="text-xs rounded-[8px]">
                Belum Dijawab
              </TabsTrigger>
              <TabsTrigger value="ANSWERED" className="text-xs rounded-[8px]">
                Sudah Dijawab
              </TabsTrigger>
              <TabsTrigger value="ALL" className="text-xs rounded-[8px]">
                Semua
              </TabsTrigger>
            </TabsList>
          </Tabs>

          <Button
            variant="ghost"
            size="sm"
            onClick={() => refetch()}
            className="h-9 w-9 p-0 rounded-[12px]"
          >
            <RefreshCw className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Inquiries List */}
      {isLoading ? (
        <div className="py-16 text-center text-xs text-muted-foreground">
          Memuat pesan masuk...
        </div>
      ) : inquiries.length === 0 ? (
        <Card className="rounded-[20px] border-dashed border-border/80 p-12 text-center text-muted-foreground space-y-2">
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
                className="rounded-[18px] border-border/70 p-4 shadow-sm hover:shadow-md transition-all space-y-3 bg-card"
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
                    <p className="text-xs font-mono text-muted-foreground flex items-center gap-1 mt-0.5">
                      <Phone className="h-3 w-3" />
                      {customer?.phone || '-'}
                    </p>
                  </div>

                  <div className="flex flex-col items-end gap-1 shrink-0">
                    {getSourceBadge(inq.source)}
                    <span className="text-[10px] text-muted-foreground font-mono flex items-center gap-0.5">
                      <Clock className="h-2.5 w-2.5" /> {timeAgo}
                    </span>
                  </div>
                </div>

                {/* Consumer's Original Inquired Message */}
                <div className="rounded-[12px] bg-muted/40 p-3 border border-border/50 text-xs text-foreground/90 leading-relaxed font-sans">
                  <p className="font-semibold text-muted-foreground text-[10px] uppercase mb-1">Pesan Pertanyaan:</p>
                  &ldquo;{inq.inquiryNotes}&rdquo;
                </div>

                {/* Unit of Interest Preview (if attached) */}
                {vehicle && (
                  <div className="rounded-[10px] bg-card border border-border/60 p-2 flex items-center gap-2.5 text-xs">
                    <Car className="h-4 w-4 text-primary shrink-0" />
                    <span className="font-semibold text-foreground truncate">
                      {vehicle.variant?.model?.brand?.name} {vehicle.variant?.model?.name} {vehicle.variant?.name} ({vehicle.manufactureYear})
                    </span>
                    <span className="font-mono text-muted-foreground ml-auto shrink-0 font-bold">
                      Rp {(Number(vehicle.price) / 1_000_000).toLocaleString('id-ID')} Jt
                    </span>
                  </div>
                )}

                {/* Action Footer: WA Share, Mark Answered, Auto-Assign */}
                <div className="pt-2 border-t border-border/40 flex items-center justify-between gap-2">
                  <div className="text-[11px] text-muted-foreground">
                    {inq.isAnswered ? (
                      <span className="text-emerald-600 font-medium flex items-center gap-1">
                        <CheckCircle2 className="h-3 w-3" /> Sudah Dibalas
                      </span>
                    ) : (
                      <span className="text-amber-600 font-medium flex items-center gap-1">
                        <Clock className="h-3 w-3" /> Perlu Respon Segera
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5">
                    {/* Balas via WhatsApp */}
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => handleOpenWhatsApp(inq)}
                      className="h-7 px-2.5 rounded-[8px] text-xs text-emerald-600 border-emerald-500/30 hover:bg-emerald-500/10 flex items-center gap-1"
                    >
                      <ExternalLink className="h-3 w-3" />
                      <span>Balas WA</span>
                    </Button>

                    {/* Tandai Dijawab */}
                    {!inq.isAnswered && (
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => answerMutation.mutate(inq.id)}
                        disabled={answerMutation.isPending}
                        className="h-7 px-2 rounded-[8px] text-xs text-muted-foreground hover:text-foreground"
                      >
                        Tandai Dijawab
                      </Button>
                    )}

                    {/* Disposisi Round-Robin ke Sales Showroom */}
                    {inq.lead && !inq.lead.assignedSalesId && (
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => roundRobinMutation.mutate(inq.leadId)}
                        disabled={roundRobinMutation.isPending}
                        className="h-7 px-2.5 rounded-[8px] text-xs bg-primary text-primary-foreground hover:bg-primary/90 flex items-center gap-1 font-semibold"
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
    </div>
  );
};
