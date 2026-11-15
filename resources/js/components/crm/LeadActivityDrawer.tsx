import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { crmApi } from '../../services/api';
import { Lead, LeadStatus } from '../../types/crm';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../ui/select';
import { AddFollowUpDialog } from './AddFollowUpDialog';
import { CreateQuotationModal } from './CreateQuotationModal';
import {
  X,
  Phone,
  Mail,
  Calendar,
  Clock,
  FileText,
  Send,
  Plus,
  CheckCircle2,
  Car,
} from 'lucide-react';

interface LeadActivityDrawerProps {
  leadId: number | null;
  onClose: () => void;
  salesReps?: Array<{ id: number; fullName: string; role: string }>;
  onMoveStage: (leadId: number, targetStatus: LeadStatus) => void;
}

const ALL_STAGES: LeadStatus[] = [
  'LEAD',
  'INQUIRY',
  'CONTACTED',
  'INTERESTED',
  'NEGOTIATION',
  'BOOKING',
  'SOLD',
  'LOST',
];

export const LeadActivityDrawer: React.FC<LeadActivityDrawerProps> = ({
  leadId,
  onClose,
  salesReps = [],
  onMoveStage,
}) => {
  const { t, language } = useLanguage();
  const navigate = useNavigate();
  const { role } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [activeTab, setActiveTab] = useState<'timeline' | 'quotations' | 'details'>('timeline');
  const [selectedSalesId, setSelectedSalesId] = useState<string>('');
  const [isFollowUpOpen, setIsFollowUpOpen] = useState<boolean>(false);
  const [isQuotationOpen, setIsQuotationOpen] = useState<boolean>(false);

  const canAssign = role === 'ADMIN' || role === 'SALES_MANAGER';

  // Fetch full lead detail
  const { data: leadDetailRes, isLoading } = useQuery({
    queryKey: ['crm-lead', leadId],
    queryFn: () => crmApi.getLeadById(leadId!),
    enabled: !!leadId,
  });

  const lead: Lead | undefined = leadDetailRes?.data;

  // Sync selected sales id when lead data arrives
  useEffect(() => {
    if (lead?.assignedSalesId) {
      setSelectedSalesId(String(lead.assignedSalesId));
    } else {
      setSelectedSalesId('');
    }
  }, [lead?.assignedSalesId]);

  // Assignment mutation
  const assignMutation = useMutation({
    mutationFn: async (salesId: number) => {
      return crmApi.assignLead(leadId!, { assignedSalesId: salesId });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['crm-lead', leadId] });
      queryClient.invalidateQueries({ queryKey: ['crm-leads'] });
      toast.success(t('crm.drawer.assignSuccess'));
    },
    onError: (err: any) => {
      const msg = err?.response?.data?.message || err.message || 'Gagal menugaskan sales rep';
      toast.error(msg);
    },
  });

  const handleSaveAssignment = () => {
    if (!selectedSalesId || !leadId) return;
    assignMutation.mutate(Number(selectedSalesId));
  };

  const formatCurrency = (val?: number | string | null) => {
    if (!val) return '-';
    const num = Number(val);
    if (isNaN(num) || num === 0) return '-';
    return `Rp ${num.toLocaleString('id-ID')}`;
  };

  const formatDate = (dateStr?: string | null) => {
    if (!dateStr) return '-';
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString(language === 'id' ? 'id-ID' : 'en-US', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return dateStr;
    }
  };

  // Close on ESC
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const handleScheduleTestDrive = () => {
    if (!lead) return;
    const params = new URLSearchParams();
    params.set('leadId', String(lead.id));
    if (lead.customer?.fullName) params.set('customerName', lead.customer.fullName);
    if (lead.customer?.phone) params.set('customerPhone', lead.customer.phone);
    const vehicleId = (lead as any).interested_vehicle_id ?? lead.interestedVehicleId;
    if (vehicleId) params.set('vehicleId', String(vehicleId));
    navigate(`/dashboard/test-drives?${params.toString()}`);
    onClose();
  };

  const handleBookUnit = () => {
    if (!lead) return;
    const params = new URLSearchParams();
    params.set('tab', 'bookings');
    params.set('leadId', String(lead.id));
    if (lead.customer?.fullName) params.set('customerName', lead.customer.fullName);
    if (lead.customer?.phone) params.set('customerPhone', lead.customer.phone);
    const vehicleId = (lead as any).interested_vehicle_id ?? lead.interestedVehicleId;
    if (vehicleId) params.set('vehicleId', String(vehicleId));
    navigate(`/dashboard/sales?${params.toString()}`);
    onClose();
  };

  if (!leadId) return null;

  return (
    <>
      {/* Backdrop overlay */}
      <div
        className="fixed inset-0 z-50 bg-[#09090B]/60 backdrop-blur-sm transition-opacity animate-in fade-in"
        onClick={onClose}
      />

      {/* Slide-over Sheet Panel */}
      <aside
        className="fixed inset-y-0 right-0 z-50 w-full sm:max-w-xl md:max-w-2xl bg-card border-l border-border shadow-2xl flex flex-col justify-between overflow-hidden animate-in slide-in-from-right duration-300"
        role="dialog"
        aria-modal="true"
        aria-label={t('crm.drawer.title')}
      >
        {/* Header Bar */}
        <div className="p-5 border-b border-border/60 bg-card/80 backdrop-blur flex items-start justify-between gap-4">
          <div className="space-y-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[11px] font-mono text-muted-foreground uppercase tracking-wider">
                PROSPECT #{leadId}
              </span>
              {lead?.status && (
                <Badge variant="outline" className="text-[10px] font-mono font-bold">
                  {t(`crm.stage.${lead.status}`)}
                </Badge>
              )}
              {lead?.source && (
                <Badge variant="secondary" className="text-[10px]">
                  {t(`crm.source.${lead.source}`)}
                </Badge>
              )}
            </div>
            <h2 className="text-xl font-extrabold text-foreground tracking-tight truncate">
              {lead?.customer?.fullName || 'Memuat Data Prospek...'}
            </h2>
            <p className="text-xs text-muted-foreground flex items-center gap-2">
              <Phone className="h-3 w-3" />
              <span>{lead?.customer?.phone || '-'}</span>
              {lead?.customer?.email && (
                <>
                  <span className="text-muted-foreground/40">•</span>
                  <Mail className="h-3 w-3" />
                  <span className="truncate">{lead.customer.email}</span>
                </>
              )}
            </p>
          </div>

          <Button
            variant="ghost"
            size="sm"
            onClick={onClose}
            className="h-8 w-8 p-0 rounded-full text-muted-foreground hover:text-foreground hover:bg-muted"
            aria-label={t('common.close')}
          >
            <X className="h-4 w-4" />
          </Button>
        </div>

        {/* Action CTA Bar */}
        <div className="px-5 py-3 border-b border-border/40 bg-muted/20 flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2 flex-wrap">
            <Button
              size="sm"
              onClick={() => setIsQuotationOpen(true)}
              className="h-8 px-3 rounded-[14px] text-xs font-semibold gap-1.5 shadow-sm"
            >
              <FileText className="h-3.5 w-3.5" />
              <span>{t('crm.drawer.createQuotation')}</span>
            </Button>

            <Button
              variant="outline"
              size="sm"
              onClick={handleScheduleTestDrive}
              className="h-8 px-3 rounded-[14px] text-xs font-semibold gap-1.5 border-border/70 hover:bg-muted"
            >
              <Calendar className="h-3.5 w-3.5 text-blue-500" />
              <span>{t('crm.drawer.scheduleTestDrive')}</span>
            </Button>

            <Button
              variant="outline"
              size="sm"
              onClick={handleBookUnit}
              className="h-8 px-3 rounded-[14px] text-xs font-semibold gap-1.5 border-border/70 hover:bg-muted"
            >
              <Car className="h-3.5 w-3.5 text-emerald-500" />
              <span>{t('crm.drawer.bookUnit')}</span>
            </Button>

            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsFollowUpOpen(true)}
              className="h-8 px-3 rounded-[14px] text-xs font-semibold gap-1.5"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>{t('crm.drawer.addFollowUp')}</span>
            </Button>
          </div>

          {lead?.customer?.phone && (
            <a
              href={`https://wa.me/${lead.customer.phone.replace(/[^0-9]/g, '')}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-xs text-emerald-500 hover:text-emerald-400 font-semibold px-2 py-1 rounded-[8px] hover:bg-emerald-500/10 transition-colors"
            >
              <Send className="h-3.5 w-3.5" />
              <span>WhatsApp</span>
            </a>
          )}
        </div>

        {/* Scrollable Content Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-6">
          {isLoading ? (
            <div className="space-y-4 py-8 text-center text-muted-foreground text-xs">
              <div className="h-8 w-8 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-2" />
              <p>Memuat profil dan aktivitas prospek...</p>
            </div>
          ) : lead ? (
            <>
              {/* Pipeline Stage Quick Changer & Assignment Box */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-[16px] bg-muted/30 border border-border/50">
                {/* Stage selector */}
                <div className="space-y-1.5">
                  <label className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
                    {t('crm.drawer.pipelineStage')}
                  </label>
                  <Select
                    value={lead.status}
                    onValueChange={(val) => onMoveStage(lead.id, val as LeadStatus)}
                  >
                    <SelectTrigger className="rounded-[10px] h-9 text-xs font-semibold">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="rounded-[12px]">
                      {ALL_STAGES.map((st) => (
                        <SelectItem key={st} value={st}>
                          {t(`crm.stage.${st}`)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* Sales Rep Assignment */}
                <div className="space-y-1.5">
                  <label className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
                    {t('crm.drawer.assignRep')}
                  </label>
                  {canAssign ? (
                    <div className="flex items-center gap-1.5">
                      <Select value={selectedSalesId} onValueChange={setSelectedSalesId}>
                        <SelectTrigger className="rounded-[10px] h-9 text-xs flex-1">
                          <SelectValue placeholder="Pilih Sales Rep..." />
                        </SelectTrigger>
                        <SelectContent className="rounded-[12px]">
                          {salesReps.map((rep) => (
                            <SelectItem key={rep.id} value={String(rep.id)}>
                              {rep.fullName} ({rep.role})
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <Button
                        size="sm"
                        variant="secondary"
                        disabled={assignMutation.isPending || !selectedSalesId}
                        onClick={handleSaveAssignment}
                        className="rounded-[10px] h-9 px-2.5 text-xs shrink-0"
                      >
                        {assignMutation.isPending ? '...' : t('common.save')}
                      </Button>
                    </div>
                  ) : (
                    <div className="h-9 px-3 rounded-[10px] bg-background border flex items-center text-xs">
                      {lead.assignedSales?.fullName || t('crm.card.unassigned')}
                    </div>
                  )}
                </div>
              </div>

              {/* Navigation Tabs for Drawer Subsections */}
              <div className="flex items-center gap-1 border-b border-border/60 pb-1">
                <button
                  onClick={() => setActiveTab('timeline')}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-[8px] transition-colors ${
                    activeTab === 'timeline'
                      ? 'bg-muted text-foreground'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {t('crm.drawer.followUpLogs')} ({lead.followUps?.length || 0})
                </button>
                <button
                  onClick={() => setActiveTab('quotations')}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-[8px] transition-colors ${
                    activeTab === 'quotations'
                      ? 'bg-muted text-foreground'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {t('crm.drawer.quotations')} ({lead.quotations?.length || 0})
                </button>
                <button
                  onClick={() => setActiveTab('details')}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-[8px] transition-colors ${
                    activeTab === 'details'
                      ? 'bg-muted text-foreground'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {t('crm.drawer.customerInfo')}
                </button>
              </div>

              {/* TAB 1: Follow-Up Timeline */}
              {activeTab === 'timeline' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                      {t('crm.drawer.followUpLogs')}
                    </h3>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setIsFollowUpOpen(true)}
                      className="h-7 px-2.5 rounded-[8px] text-xs gap-1"
                    >
                      <Plus className="h-3 w-3" />
                      <span>{t('crm.drawer.addFollowUp')}</span>
                    </Button>
                  </div>

                  {!lead.followUps || lead.followUps.length === 0 ? (
                    <div className="p-6 text-center rounded-[14px] border border-dashed border-border/60 text-muted-foreground text-xs">
                      <Clock className="h-6 w-6 mx-auto mb-2 opacity-40" />
                      <p>{t('crm.drawer.noFollowUps')}</p>
                    </div>
                  ) : (
                    <div className="relative pl-6 space-y-4 before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-border/60">
                      {lead.followUps.map((item) => (
                        <div key={item.id} className="relative group">
                          {/* Timeline dot */}
                          <div className="absolute -left-6 top-1.5 h-3 w-3 rounded-full bg-primary ring-4 ring-card border border-primary-foreground/30" />

                          <div className="p-3.5 rounded-[14px] bg-card border border-border/60 space-y-2 shadow-sm">
                            <div className="flex items-center justify-between text-[11px] gap-2">
                              <span className="font-mono text-muted-foreground flex items-center gap-1">
                                <Calendar className="h-3 w-3" />
                                {formatDate(item.scheduledDate)}
                              </span>
                              {item.outcomeStatus && (
                                <Badge
                                  variant="secondary"
                                  className="text-[10px] font-medium px-1.5 py-0"
                                >
                                  {item.outcomeStatus}
                                </Badge>
                              )}
                            </div>

                            <p className="text-xs text-foreground/90 whitespace-pre-wrap leading-relaxed">
                              {item.notes}
                            </p>

                            {item.actualDate && (
                              <p className="text-[10px] text-emerald-500 font-mono flex items-center gap-1">
                                <CheckCircle2 className="h-3 w-3" />
                                Selesai: {formatDate(item.actualDate)}
                              </p>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* TAB 2: Quotations List */}
              {activeTab === 'quotations' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                      {t('crm.drawer.quotations')}
                    </h3>
                    <Button
                      size="sm"
                      onClick={() => setIsQuotationOpen(true)}
                      className="h-7 px-2.5 rounded-[8px] text-xs gap-1"
                    >
                      <Plus className="h-3 w-3" />
                      <span>{t('crm.drawer.createQuotation')}</span>
                    </Button>
                  </div>

                  {!lead.quotations || lead.quotations.length === 0 ? (
                    <div className="p-6 text-center rounded-[14px] border border-dashed border-border/60 text-muted-foreground text-xs">
                      <FileText className="h-6 w-6 mx-auto mb-2 opacity-40" />
                      <p>{t('crm.drawer.noQuotations')}</p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {lead.quotations.map((q) => (
                        <div
                          key={q.id}
                          className="p-4 rounded-[14px] bg-card border border-border/60 space-y-2 shadow-sm"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <p className="text-xs font-extrabold font-mono text-foreground">
                                {q.quotationNumber}
                              </p>
                              <p className="text-[11px] text-muted-foreground">
                                {q.vehicle
                                  ? `${q.vehicle.model?.brand?.name || ''} ${q.vehicle.model?.name || ''} (${q.vehicle.year})`
                                  : `Vehicle #${q.vehicleId}`}
                              </p>
                            </div>
                            <Badge
                              variant={q.status === 'ISSUED' ? 'secondary' : 'outline'}
                              className={`text-[10px] font-mono ${
                                q.status === 'ISSUED'
                                  ? 'text-emerald-500 border-emerald-500/30'
                                  : q.status === 'DRAFT'
                                  ? 'text-amber-500 border-amber-500/30'
                                  : ''
                              }`}
                            >
                              {q.status}
                            </Badge>
                          </div>

                          <div className="grid grid-cols-2 gap-2 text-xs pt-1 border-t border-border/40 font-mono">
                            <div>
                              <span className="text-[10px] text-muted-foreground block">
                                Harga Unit
                              </span>
                              <span>Rp {Number(q.vehiclePrice).toLocaleString('id-ID')}</span>
                            </div>
                            <div>
                              <span className="text-[10px] text-muted-foreground block">
                                Diskon
                              </span>
                              <span className="text-destructive">
                                - Rp {Number(q.discountAmount).toLocaleString('id-ID')}
                              </span>
                            </div>
                            <div className="col-span-2 pt-1">
                              <span className="text-[10px] text-muted-foreground block">
                                Harga Akhir (Net)
                              </span>
                              <span className="text-sm font-bold text-foreground">
                                Rp {Number(q.finalPrice).toLocaleString('id-ID')}
                              </span>
                            </div>
                          </div>

                          {q.notes && (
                            <p className="text-[11px] text-muted-foreground italic bg-muted/20 p-2 rounded-[8px]">
                              {q.notes}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* TAB 3: Complete Details */}
              {activeTab === 'details' && (
                <div className="space-y-4">
                  <div className="p-4 rounded-[16px] bg-card border border-border/60 space-y-3">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                      {t('crm.drawer.customerInfo')}
                    </h4>
                    <div className="grid grid-cols-2 gap-3 text-xs">
                      <div>
                        <span className="text-[10px] text-muted-foreground block">
                          Nama Lengkap
                        </span>
                        <span className="font-semibold">{lead.customer?.fullName}</span>
                      </div>
                      <div>
                        <span className="text-[10px] text-muted-foreground block">
                          Telepon / WhatsApp
                        </span>
                        <span className="font-mono">{lead.customer?.phone}</span>
                      </div>
                      <div>
                        <span className="text-[10px] text-muted-foreground block">Email</span>
                        <span className="truncate block font-mono">
                          {lead.customer?.email || '-'}
                        </span>
                      </div>
                      <div>
                        <span className="text-[10px] text-muted-foreground block">
                          Klasifikasi
                        </span>
                        <span className="font-mono text-[11px]">
                          {lead.customer?.classification || 'REGULAR'}
                        </span>
                      </div>
                      <div>
                        <span className="text-[10px] text-muted-foreground block">
                          Estimasi Budget
                        </span>
                        <span className="font-mono font-bold text-emerald-500">
                          {formatCurrency(lead.budgetRange)}
                        </span>
                      </div>
                      <div>
                        <span className="text-[10px] text-muted-foreground block">
                          Tanggal Dibuat
                        </span>
                        <span className="font-mono text-[11px]">
                          {formatDate(lead.createdAt)}
                        </span>
                      </div>
                    </div>

                    {lead.notes && (
                      <div className="pt-2 border-t border-border/40">
                        <span className="text-[10px] text-muted-foreground block mb-1">
                          {t('crm.drawer.initialNotes')}
                        </span>
                        <p className="text-xs bg-muted/30 p-2.5 rounded-[10px] text-foreground/90 whitespace-pre-wrap leading-relaxed">
                          {lead.notes}
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Inquiries Excerpt */}
                  {lead.inquiries && lead.inquiries.length > 0 && (
                    <div className="p-4 rounded-[16px] bg-card border border-border/60 space-y-3">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                        {t('crm.drawer.inquiries')}
                      </h4>
                      <div className="space-y-2">
                        {lead.inquiries.map((inq) => (
                          <div
                            key={inq.id}
                            className="p-3 rounded-[10px] bg-muted/20 border border-border/40 text-xs space-y-1"
                          >
                            <span className="text-[10px] font-mono text-muted-foreground block">
                              {formatDate(inq.createdAt)}
                            </span>
                            <p className="text-foreground/90">{inq.inquiryNotes}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </>
          ) : null}
        </div>

        {/* Footer info */}
        <div className="p-4 border-t border-border/60 bg-muted/20 flex items-center justify-between text-xs text-muted-foreground">
          <span className="font-mono text-[11px]">AutoMobil CRM Cockpit</span>
          <Button
            variant="outline"
            size="sm"
            onClick={onClose}
            className="rounded-[8px] h-8 text-xs"
          >
            {t('common.close')}
          </Button>
        </div>
      </aside>

      {/* Child Dialogs */}
      <AddFollowUpDialog
        open={isFollowUpOpen}
        onOpenChange={setIsFollowUpOpen}
        leadId={leadId}
        customerName={lead?.customer?.fullName}
      />

      <CreateQuotationModal
        open={isQuotationOpen}
        onOpenChange={setIsQuotationOpen}
        leadId={leadId}
        customerName={lead?.customer?.fullName}
      />
    </>
  );
};
