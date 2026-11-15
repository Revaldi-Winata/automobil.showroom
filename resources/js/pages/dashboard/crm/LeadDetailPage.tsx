import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { crmApi, userApi } from '../../../services/api';
import { useToast } from '../../../context/ToastContext';
import { useAuth } from '../../../context/AuthContext';
import { Lead, LeadStatus } from '../../../types/crm';
import { Card, CardHeader, CardTitle, CardContent } from '../../../components/ui/card';
import { Badge } from '../../../components/ui/badge';
import { Button } from '../../../components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../../components/ui/select';
import { AddFollowUpDialog } from '../../../components/crm/AddFollowUpDialog';
import { CreateQuotationModal } from '../../../components/crm/CreateQuotationModal';
import { LostReasonModal } from '../../../components/crm/LostReasonModal';
import {
  ArrowLeft,
  Calendar,
  Car,
  FileText,
  Phone,
  Mail,
  Send,
  Plus,
  CheckCircle2,
  Clock,
  User,
  ShieldCheck,
  Eye,
  DollarSign,
  AlertTriangle,
} from 'lucide-react';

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

export const LeadDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { role } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const leadId = Number(id);

  const [activeTab, setActiveTab] = useState<'timeline' | 'quotations' | 'notes'>('timeline');
  const [isFollowUpOpen, setIsFollowUpOpen] = useState(false);
  const [isQuotationOpen, setIsQuotationOpen] = useState(false);
  const [isLostModalOpen, setIsLostModalOpen] = useState(false);

  // Phone unmasking state
  const [displayedPhone, setDisplayedPhone] = useState<string>('');
  const [isRevealingPhone, setIsRevealingPhone] = useState(false);

  const canAssign = role === 'ADMIN' || role === 'SALES_MANAGER' || role === 'MANAGEMENT';

  // 1. Fetch Lead Details
  const { data: leadRes, isLoading } = useQuery({
    queryKey: ['crm-lead-detail', leadId],
    queryFn: async () => {
      const res = await crmApi.getLeadById(leadId);
      if (res?.data?.customer?.phone) {
        setDisplayedPhone(res.data.customer.phone);
      }
      return res;
    },
    enabled: !!leadId,
  });

  const lead: Lead | undefined = leadRes?.data;

  // 2. Fetch Sales Reps for Reassignment
  const { data: usersData } = useQuery({
    queryKey: ['sales-reps-list-detail'],
    queryFn: () => userApi.getUsers({ limit: 100 }),
    enabled: canAssign,
  });
  const salesReps = (usersData?.data?.items || []).filter((u: any) =>
    ['SALES', 'SALES_MANAGER', 'ADMIN'].includes(u.role)
  );

  // Mutation Update Pipeline Stage
  const moveStageMutation = useMutation({
    mutationFn: async ({
      newStatus,
      lostReason,
      lostReasonDetails,
    }: {
      newStatus: LeadStatus;
      lostReason?: any;
      lostReasonDetails?: string;
    }) => {
      return crmApi.updatePipelineStatus(leadId, {
        status: newStatus,
        lostReason,
        lostReasonDetails,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['crm-lead-detail', leadId] });
      queryClient.invalidateQueries({ queryKey: ['crm-leads'] });
      toast.success('Tahapan prospek berhasil diperbarui.');
      setIsLostModalOpen(false);
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Gagal mengubah status prospek.');
    },
  });

  // Mutation Assign Sales Rep
  const assignMutation = useMutation({
    mutationFn: async (salesId: number) => {
      return crmApi.assignLead(leadId, { assignedSalesId: salesId });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['crm-lead-detail', leadId] });
      queryClient.invalidateQueries({ queryKey: ['crm-leads'] });
      toast.success('Penugasan sales rep berhasil disimpan.');
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Gagal mengubah penugasan sales.');
    },
  });

  const handleStageChange = (targetStatus: LeadStatus) => {
    if (targetStatus === 'LOST') {
      setIsLostModalOpen(true);
      return;
    }
    moveStageMutation.mutate({ newStatus: targetStatus });
  };

  const handleConfirmLost = (reason: any, details?: string) => {
    moveStageMutation.mutate({
      newStatus: 'LOST',
      lostReason: reason,
      lostReasonDetails: details,
    });
  };

  const handleRevealPhone = async () => {
    setIsRevealingPhone(true);
    try {
      const res = await crmApi.revealContact(leadId);
      if (res.data?.phone) {
        setDisplayedPhone(res.data.phone);
        toast.success('Nomor telepon berhasil dibuka (terekam audit log).');
      }
    } catch {
      toast.error('Gagal membuka sensor kontak.');
    } finally {
      setIsRevealingPhone(false);
    }
  };

  const handleScheduleTestDrive = () => {
    if (!lead) return;
    const params = new URLSearchParams();
    params.set('leadId', String(lead.id));
    if (lead.customer?.fullName) params.set('customerName', lead.customer.fullName);
    if (lead.customer?.phone) params.set('customerPhone', lead.customer.phone);
    const vehicleId = (lead as any).interested_vehicle_id ?? lead.interestedVehicleId;
    if (vehicleId) params.set('vehicleId', String(vehicleId));
    navigate(`/dashboard/test-drives?${params.toString()}`);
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
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[300px] text-xs text-muted-foreground font-mono">
        Memuat detail prospek...
      </div>
    );
  }

  if (!lead) {
    return (
      <div className="text-center py-12 space-y-3">
        <p className="text-sm font-semibold text-foreground">Data prospek tidak ditemukan</p>
        <Button size="sm" variant="outline" onClick={() => navigate('/dashboard/crm/pipeline')}>
          Kembali ke Pipeline
        </Button>
      </div>
    );
  }

  const vehicle = lead.interestedVehicle;
  const isMasked = displayedPhone.includes('****');

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-12">
      {/* Top Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-card p-4 rounded-[20px] border border-border/80 shadow-sm">
        <div className="flex items-center gap-3">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => navigate('/dashboard/crm/pipeline')}
            className="h-9 w-9 p-0 rounded-[10px] text-muted-foreground hover:text-foreground"
            aria-label="Kembali"
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs font-bold text-muted-foreground bg-muted/60 px-2 py-0.5 rounded-[6px]">
                {lead.leadCode || `#LEAD-${lead.id}`}
              </span>
              <h1 className="text-xl font-black tracking-tight text-foreground">
                {lead.customer?.fullName || 'Tamu Showroom'}
              </h1>
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">
              Saluran: <span className="font-semibold text-foreground">{lead.source}</span> • Terdaftar sejak {new Date(lead.createdAt).toLocaleDateString('id-ID')}
            </p>
          </div>
        </div>

        {/* Stage Selector */}
        <div className="flex items-center gap-2">
          <span className="text-xs font-medium text-muted-foreground">Tahapan:</span>
          <Select value={lead.status} onValueChange={(val) => handleStageChange(val as LeadStatus)}>
            <SelectTrigger className="w-44 h-9 rounded-[12px] text-xs font-bold">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="rounded-[14px]">
              {ALL_STAGES.map((st) => (
                <SelectItem key={st} value={st} className="text-xs">
                  {st}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Action CTA Bar (Cross-Module Handoffs) */}
      <div className="flex items-center justify-between gap-3 p-3 bg-muted/40 rounded-[16px] border border-border/60 flex-wrap">
        <div className="flex items-center gap-2 flex-wrap">
          <Button
            size="sm"
            onClick={() => setIsQuotationOpen(true)}
            className="h-8 px-3 rounded-[10px] text-xs font-semibold flex items-center gap-1.5 shadow-xs"
          >
            <FileText className="h-3.5 w-3.5" />
            <span>Terbitkan Penawaran</span>
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={handleScheduleTestDrive}
            className="h-8 px-3 rounded-[10px] text-xs font-semibold flex items-center gap-1.5 border-border/80 hover:bg-muted"
          >
            <Calendar className="h-3.5 w-3.5 text-blue-500" />
            <span>Jadwalkan Test Drive</span>
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={handleBookUnit}
            className="h-8 px-3 rounded-[10px] text-xs font-semibold flex items-center gap-1.5 border-border/80 hover:bg-muted"
          >
            <Car className="h-3.5 w-3.5 text-emerald-500" />
            <span>Booking Unit Showroom</span>
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsFollowUpOpen(true)}
            className="h-8 px-3 rounded-[10px] text-xs font-semibold flex items-center gap-1.5"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Tambah Follow-Up</span>
          </Button>
        </div>

        {lead.customer?.phone && (
          <a
            href={`https://wa.me/${lead.customer.phone.replace(/[^0-9]/g, '')}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-xs text-emerald-700 bg-emerald-500/10 hover:bg-emerald-500/20 px-3 py-1.5 rounded-[10px] font-semibold transition-colors"
          >
            <Send className="h-3.5 w-3.5" />
            <span>WhatsApp</span>
          </a>
        )}
      </div>

      {/* Main Two-Column Layout */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Left Column: Info Prospek & Pelanggan */}
        <div className="space-y-6 md:col-span-1">
          {/* Unit Kendaraan */}
          <Card className="rounded-[20px] border border-border/80 shadow-sm">
            <CardHeader className="pb-3 border-b border-border/50">
              <CardTitle className="text-sm font-bold flex items-center gap-2">
                <Car className="h-4 w-4 text-primary" />
                <span>Unit yang Diminati</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-4 space-y-3 text-xs">
              {vehicle ? (
                <div className="space-y-3">
                  {vehicle.photos && vehicle.photos.length > 0 ? (
                    <img
                      src={vehicle.photos[0].photoUrl}
                      alt="Car"
                      className="w-full h-36 object-cover rounded-[12px] border border-border/50"
                    />
                  ) : (
                    <div className="w-full h-28 bg-muted/50 rounded-[12px] flex items-center justify-center border border-border/50">
                      <Car className="h-8 w-8 text-muted-foreground/40" />
                    </div>
                  )}
                  <div>
                    <h4 className="font-bold text-sm text-foreground">
                      {vehicle.variant?.model?.brand?.name} {vehicle.variant?.model?.name} {vehicle.variant?.name}
                    </h4>
                    <p className="text-xs text-muted-foreground font-mono mt-0.5">
                      Tahun {vehicle.manufactureYear} • {vehicle.color}
                    </p>
                    <p className="text-base font-black text-primary font-mono mt-1">
                      Rp {(Number(vehicle.price) / 1_000_000).toLocaleString('id-ID')} Jt
                    </p>
                  </div>
                </div>
              ) : (
                <div className="space-y-1">
                  <span className="text-muted-foreground">Estimasi Budget:</span>
                  <p className="text-sm font-bold font-mono text-emerald-600">
                    {lead.budgetRange ? `Rp ${(Number(lead.budgetRange) / 1_000_000).toLocaleString('id-ID')} Jt` : 'Tidak dicantumkan'}
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Kontak Pelanggan */}
          <Card className="rounded-[20px] border border-border/80 shadow-sm">
            <CardHeader className="pb-3 border-b border-border/50">
              <CardTitle className="text-sm font-bold flex items-center gap-2">
                <User className="h-4 w-4 text-primary" />
                <span>Kontak Pelanggan</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-4 space-y-3 text-xs">
              <div className="flex justify-between py-1 border-b border-border/40">
                <span className="text-muted-foreground">Nama</span>
                <span className="font-semibold text-foreground">{lead.customer?.fullName}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-border/40">
                <span className="text-muted-foreground">Telepon</span>
                <div className="flex items-center gap-1 font-mono">
                  <span>{displayedPhone}</span>
                  {isMasked && (
                    <button
                      type="button"
                      onClick={handleRevealPhone}
                      disabled={isRevealingPhone}
                      className="text-[10px] text-primary hover:underline ml-1"
                      title="Buka Masking (UU PDP)"
                    >
                      <Eye className="h-3 w-3 inline" />
                    </button>
                  )}
                </div>
              </div>
              <div className="flex justify-between py-1 border-b border-border/40">
                <span className="text-muted-foreground">Email</span>
                <span className="font-mono text-foreground">{lead.customer?.email || '-'}</span>
              </div>
              <div className="py-1">
                <span className="text-muted-foreground block mb-1">Sales Penanggung Jawab:</span>
                {canAssign ? (
                  <Select
                    value={lead.assignedSalesId ? String(lead.assignedSalesId) : ''}
                    onValueChange={(val) => assignMutation.mutate(Number(val))}
                  >
                    <SelectTrigger className="rounded-[10px] text-xs h-8">
                      <SelectValue placeholder="Pilih Sales..." />
                    </SelectTrigger>
                    <SelectContent className="rounded-[12px]">
                      {salesReps.map((sr: any) => (
                        <SelectItem key={sr.id} value={String(sr.id)} className="text-xs">
                          {sr.fullName}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                ) : (
                  <p className="font-semibold text-foreground">{lead.assignedSales?.fullName || 'Belum Ditetapkan'}</p>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right Column: Timeline, Penawaran, Catatan */}
        <div className="space-y-4 md:col-span-2">
          {/* Tab Navigation */}
          <div className="flex items-center gap-1 bg-muted/60 p-1 rounded-[12px]">
            <Button
              type="button"
              size="sm"
              variant={activeTab === 'timeline' ? 'default' : 'ghost'}
              onClick={() => setActiveTab('timeline')}
              className="h-7 px-3 rounded-[8px] text-xs font-semibold"
            >
              Histori Follow-Up ({lead.followUps?.length || 0})
            </Button>
            <Button
              type="button"
              size="sm"
              variant={activeTab === 'quotations' ? 'default' : 'ghost'}
              onClick={() => setActiveTab('quotations')}
              className="h-7 px-3 rounded-[8px] text-xs font-semibold"
            >
              Surat Penawaran ({lead.quotations?.length || 0})
            </Button>
            <Button
              type="button"
              size="sm"
              variant={activeTab === 'notes' ? 'default' : 'ghost'}
              onClick={() => setActiveTab('notes')}
              className="h-7 px-3 rounded-[8px] text-xs font-semibold"
            >
              Catatan Kebutuhan
            </Button>
          </div>

          {/* TAB 1: Follow-Ups */}
          {activeTab === 'timeline' && (
            <Card className="rounded-[20px] border border-border/80 p-5 space-y-4 shadow-sm">
              <div className="flex items-center justify-between border-b border-border/50 pb-3">
                <span className="text-xs font-bold text-foreground">Aktivitas Kontak Sales</span>
                <Button
                  size="sm"
                  onClick={() => setIsFollowUpOpen(true)}
                  className="rounded-[8px] h-7 text-xs font-semibold"
                >
                  <Plus className="h-3 w-3 mr-1" /> Catat Interaksi
                </Button>
              </div>

              {lead.followUps && lead.followUps.length > 0 ? (
                <div className="space-y-3">
                  {lead.followUps.map((fu) => (
                    <div key={fu.id} className="p-3.5 rounded-[12px] bg-muted/20 border border-border/50 text-xs space-y-2">
                      <div className="flex items-center justify-between">
                        <Badge variant="outline" className="font-mono text-[10px]">
                          {fu.followUpMethod || 'TELEPON'}
                        </Badge>
                        <span className="text-muted-foreground font-mono text-[11px]">
                          {new Date(fu.scheduledDate).toLocaleDateString('id-ID')}
                        </span>
                      </div>
                      <p className="text-foreground leading-relaxed whitespace-pre-wrap">{fu.notes}</p>
                      {fu.outcome && (
                        <p className="text-[11px] text-primary font-semibold bg-primary/5 p-2 rounded-[8px]">
                          Hasil: {fu.outcome}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-muted-foreground py-6 text-center">
                  Belum ada catatan interaksi follow-up untuk prospek ini.
                </p>
              )}
            </Card>
          )}

          {/* TAB 2: Quotations */}
          {activeTab === 'quotations' && (
            <Card className="rounded-[20px] border border-border/80 p-5 space-y-4 shadow-sm">
              <div className="flex items-center justify-between border-b border-border/50 pb-3">
                <span className="text-xs font-bold text-foreground">Surat Penawaran Resmi (Quotation)</span>
                <Button
                  size="sm"
                  onClick={() => setIsQuotationOpen(true)}
                  className="rounded-[8px] h-7 text-xs font-semibold"
                >
                  <Plus className="h-3 w-3 mr-1" /> Buat Penawaran
                </Button>
              </div>

              {lead.quotations && lead.quotations.length > 0 ? (
                <div className="space-y-3">
                  {lead.quotations.map((q) => (
                    <div key={q.id} className="p-3.5 rounded-[12px] bg-card border border-border/70 text-xs space-y-2 shadow-xs">
                      <div className="flex items-center justify-between">
                        <span className="font-mono font-bold text-foreground">{q.quotationNumber}</span>
                        <Badge variant="outline" className="font-mono text-[10px]">
                          {q.status}
                        </Badge>
                      </div>
                      <div className="grid grid-cols-3 gap-2 font-mono text-[11px] py-1 border-t border-border/40">
                        <div>
                          <span className="text-muted-foreground block text-[10px]">Harga OTR:</span>
                          <span>Rp {(Number(q.vehiclePrice) / 1_000_000).toLocaleString('id-ID')} Jt</span>
                        </div>
                        <div>
                          <span className="text-muted-foreground block text-[10px]">Diskon:</span>
                          <span className="text-rose-600">- Rp {(Number(q.discountAmount) / 1_000_000).toLocaleString('id-ID')} Jt</span>
                        </div>
                        <div>
                          <span className="text-muted-foreground block text-[10px]">Harga Net:</span>
                          <span className="font-bold text-foreground">Rp {(Number(q.finalPrice) / 1_000_000).toLocaleString('id-ID')} Jt</span>
                        </div>
                      </div>
                      {q.notes && (
                        <p className="text-[11px] text-muted-foreground italic bg-muted/20 p-2 rounded-[8px]">
                          "{q.notes}"
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-muted-foreground py-6 text-center">
                  Belum ada penawaran harga yang diterbitkan.
                </p>
              )}
            </Card>
          )}

          {/* TAB 3: Notes & Inquiries */}
          {activeTab === 'notes' && (
            <Card className="rounded-[20px] border border-border/80 p-5 space-y-4 shadow-sm">
              <div>
                <h4 className="text-xs font-bold text-foreground mb-1">Catatan Awal Prospek</h4>
                <p className="text-xs bg-muted/30 p-3 rounded-[12px] text-foreground leading-relaxed whitespace-pre-wrap">
                  {lead.notes || 'Tidak ada catatan awal khusus.'}
                </p>
              </div>

              {lead.inquiries && lead.inquiries.length > 0 && (
                <div className="space-y-2 pt-2 border-t border-border/40">
                  <h4 className="text-xs font-bold text-foreground">Pertanyaan Masuk Digital</h4>
                  {lead.inquiries.map((inq) => (
                    <div key={inq.id} className="p-2.5 rounded-[10px] bg-muted/20 border border-border/40 text-xs">
                      <span className="font-mono text-[10px] text-muted-foreground block">
                        {new Date(inq.createdAt).toLocaleDateString('id-ID')}
                      </span>
                      <p className="text-foreground mt-0.5">{inq.inquiryNotes}</p>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          )}
        </div>
      </div>

      {/* Child Dialogs */}
      <AddFollowUpDialog
        open={isFollowUpOpen}
        onOpenChange={setIsFollowUpOpen}
        leadId={leadId}
        customerName={lead.customer?.fullName}
      />

      <CreateQuotationModal
        open={isQuotationOpen}
        onOpenChange={setIsQuotationOpen}
        leadId={leadId}
        customerName={lead.customer?.fullName}
      />

      <LostReasonModal
        isOpen={isLostModalOpen}
        onClose={() => setIsLostModalOpen(false)}
        onConfirm={handleConfirmLost}
      />
    </div>
  );
};
