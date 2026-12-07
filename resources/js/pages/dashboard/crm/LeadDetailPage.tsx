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
import { Tabs, TabsList, TabsTrigger, TabsContent } from '../../../components/ui/tabs';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../../components/ui/select';
import { AddFollowUpDialog } from '../../../components/crm/AddFollowUpDialog';
import { CreateQuotationModal } from '../../../components/sales/CreateQuotationModal';
import { LostReasonModal } from '../../../components/crm/LostReasonModal';
import {
  ArrowLeft,
  Calendar,
  Car,
  FileText,
  Send,
  Plus,
  User,
  Eye,
  AlertTriangle,
  Loader2,
} from 'lucide-react';

const STAGE_LABELS: Record<LeadStatus, string> = {
  LEAD: 'Prospek Baru',
  INQUIRY: 'Pertanyaan',
  CONTACTED: 'Dihubungi',
  INTERESTED: 'Tertarik',
  NEGOTIATION: 'Negosiasi',
  BOOKING: 'Booking',
  SOLD: 'Terjual',
  LOST: 'Batal',
};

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
      <div className="space-y-4 max-w-5xl mx-auto pb-12">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin text-flush-orange-600" strokeWidth={1.75} />
          <span>Memuat detail prospek...</span>
        </div>
        <div className="h-16 w-full rounded-xl bg-stone-100 animate-pulse" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="h-64 rounded-xl bg-stone-100 animate-pulse" />
          <div className="h-64 md:col-span-2 rounded-xl bg-stone-100 animate-pulse" />
        </div>
      </div>
    );
  }

  if (!lead) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-center space-y-3">
        <div className="h-12 w-12 rounded-full bg-flush-orange-50 border border-flush-orange-200 text-flush-orange-600 flex items-center justify-center">
          <AlertTriangle className="h-5 w-5" strokeWidth={1.75} />
        </div>
        <div className="space-y-1">
          <p className="text-sm font-semibold text-foreground">Data prospek tidak ditemukan</p>
          <p className="text-xs text-muted-foreground">
            Prospek mungkin sudah dihapus atau Anda tidak memiliki akses.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={() => navigate('/dashboard/crm/pipeline')}>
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
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => navigate('/dashboard/crm/pipeline')}
            aria-label="Kembali"
          >
            <ArrowLeft className="h-4 w-4" strokeWidth={1.75} />
          </Button>
          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-mono text-xs tabular-nums text-muted-foreground bg-stone-100 px-2.5 py-1 rounded-lg">
                {lead.leadCode || `#LEAD-${lead.id}`}
              </span>
              <h1 className="text-2xl font-semibold tracking-tight text-foreground">
                {lead.customer?.fullName || 'Tamu Showroom'}
              </h1>
            </div>
            <p className="text-sm text-muted-foreground">
              Saluran: <span className="font-medium text-foreground">{lead.source}</span> • Terdaftar sejak{' '}
              <span className="tabular-nums">{new Date(lead.createdAt).toLocaleDateString('id-ID')}</span>
            </p>
          </div>
        </div>

        {/* Stage Selector */}
        <div className="flex items-center gap-2">
          <span className="text-xs font-medium text-muted-foreground">Tahapan:</span>
          <Select value={lead.status} onValueChange={(val) => handleStageChange(val as LeadStatus)}>
            <SelectTrigger className="w-44">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {ALL_STAGES.map((st) => (
                <SelectItem key={st} value={st}>
                  {STAGE_LABELS[st]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Action CTA Bar (Cross-Module Handoffs) */}
      <div className="flex items-center justify-between gap-3 p-3 bg-card rounded-xl border border-border flex-wrap">
        <div className="flex items-center gap-2 flex-wrap">
          <Button
            size="sm"
            onClick={() => setIsQuotationOpen(true)}
          >
            <FileText className="h-4 w-4 mr-1.5" strokeWidth={1.75} />
            <span>Terbitkan Penawaran</span>
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={handleScheduleTestDrive}
          >
            <Calendar className="h-4 w-4 mr-1.5" strokeWidth={1.75} />
            <span>Jadwalkan Test Drive</span>
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={handleBookUnit}
          >
            <Car className="h-4 w-4 mr-1.5" strokeWidth={1.75} />
            <span>Booking Unit Showroom</span>
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsFollowUpOpen(true)}
          >
            <Plus className="h-4 w-4 mr-1.5" strokeWidth={1.75} />
            <span>Tambah Follow-Up</span>
          </Button>
        </div>

        {lead.customer?.phone && (
          <Button asChild variant="outline" size="sm" className="text-emerald-700 border-emerald-200 bg-emerald-50/50">
            <a
              href={`https://wa.me/${lead.customer.phone.replace(/[^0-9]/g, '')}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              <Send className="h-4 w-4 mr-1.5 text-emerald-600" strokeWidth={1.75} />
              <span>WhatsApp</span>
            </a>
          </Button>
        )}
      </div>

      {/* Main Two-Column Layout */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Left Column: Info Prospek & Pelanggan */}
        <div className="space-y-6 md:col-span-1">
          {/* Unit Kendaraan */}
          <Card>
            <CardHeader className="pb-3 border-b border-border">
              <CardTitle className="text-base font-semibold tracking-tight flex items-center gap-2">
                <Car className="h-4 w-4 text-flush-orange-600" strokeWidth={1.75} />
                <span>Unit yang Diminati</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-4 space-y-3 text-xs">
              {vehicle ? (
                <div className="space-y-3">
                  {vehicle.photos && vehicle.photos.length > 0 ? (
                    <img
                      src={vehicle.photos[0].photoUrl}
                      alt="Unit Kendaraan"
                      className="w-full h-36 object-cover rounded-lg border border-border"
                    />
                  ) : (
                    <div className="w-full h-28 bg-stone-100 rounded-lg flex items-center justify-center border border-border">
                      <Car className="h-8 w-8 text-muted-foreground" strokeWidth={1.75} />
                    </div>
                  )}
                  <div className="space-y-1">
                    <h4 className="font-semibold text-sm text-foreground">
                      {vehicle.variant?.model?.brand?.name} {vehicle.variant?.model?.name} {vehicle.variant?.name}
                    </h4>
                    <p className="text-xs text-muted-foreground font-mono tabular-nums">
                      Tahun {vehicle.manufactureYear} • {vehicle.color}
                    </p>
                    <p className="text-base font-semibold tabular-nums text-flush-orange-600 font-mono">
                      Rp {(Number(vehicle.price) / 1_000_000).toLocaleString('id-ID')} Jt
                    </p>
                  </div>
                </div>
              ) : (
                <div className="space-y-1">
                  <span className="text-muted-foreground">Estimasi Budget:</span>
                  <p className="text-sm font-semibold font-mono tabular-nums text-emerald-600">
                    {lead.budgetRange ? `Rp ${(Number(lead.budgetRange) / 1_000_000).toLocaleString('id-ID')} Jt` : 'Tidak dicantumkan'}
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Kontak Pelanggan */}
          <Card>
            <CardHeader className="pb-3 border-b border-border">
              <CardTitle className="text-base font-semibold tracking-tight flex items-center gap-2">
                <User className="h-4 w-4 text-flush-orange-600" strokeWidth={1.75} />
                <span>Kontak Pelanggan</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-4 space-y-3 text-xs">
              <div className="flex justify-between py-1.5 border-b border-border">
                <span className="text-muted-foreground">Nama</span>
                <span className="font-medium text-foreground">{lead.customer?.fullName}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-border">
                <span className="text-muted-foreground">Telepon</span>
                <div className="flex items-center gap-1.5 font-mono tabular-nums">
                  <span>{displayedPhone}</span>
                  {isMasked && (
                    <button
                      type="button"
                      onClick={handleRevealPhone}
                      disabled={isRevealingPhone}
                      className="text-xs text-primary hover:underline"
                      title="Buka Masking (UU PDP)"
                    >
                      <Eye className="h-3.5 w-3.5 inline" strokeWidth={1.75} />
                    </button>
                  )}
                </div>
              </div>
              <div className="flex justify-between py-1.5 border-b border-border">
                <span className="text-muted-foreground">Email</span>
                <span className="font-mono text-foreground">{lead.customer?.email || '-'}</span>
              </div>
              <div className="pt-1 space-y-1.5">
                <span className="text-muted-foreground block">Sales Penanggung Jawab:</span>
                {canAssign ? (
                  <Select
                    value={lead.assignedSalesId ? String(lead.assignedSalesId) : ''}
                    onValueChange={(val) => assignMutation.mutate(Number(val))}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Pilih Sales..." />
                    </SelectTrigger>
                    <SelectContent>
                      {salesReps.map((sr: any) => (
                        <SelectItem key={sr.id} value={String(sr.id)}>
                          {sr.fullName}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                ) : (
                  <p className="font-medium text-foreground">{lead.assignedSales?.fullName || 'Belum Ditetapkan'}</p>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right Column: Timeline, Penawaran, Catatan */}
        <div className="md:col-span-2">
          <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as any)}>
            <TabsList>
              <TabsTrigger value="timeline">
                Histori Follow-Up ({lead.followUps?.length || 0})
              </TabsTrigger>
              <TabsTrigger value="quotations">
                Surat Penawaran ({lead.quotations?.length || 0})
              </TabsTrigger>
              <TabsTrigger value="notes">
                Catatan Kebutuhan
              </TabsTrigger>
            </TabsList>

            <TabsContent value="timeline">
              <Card>
                <CardHeader className="pb-3 border-b border-border flex flex-row items-center justify-between">
                  <CardTitle className="text-base font-semibold tracking-tight">
                    Aktivitas Kontak Sales
                  </CardTitle>
                  <Button size="sm" onClick={() => setIsFollowUpOpen(true)}>
                    <Plus className="h-4 w-4 mr-1.5" strokeWidth={1.75} />
                    Catat Interaksi
                  </Button>
                </CardHeader>
                <CardContent className="pt-4">
                  {lead.followUps && lead.followUps.length > 0 ? (
                    <div className="space-y-3">
                      {lead.followUps.map((fu) => (
                        <div key={fu.id} className="p-3.5 rounded-lg bg-stone-50 border border-border text-xs space-y-2">
                          <div className="flex items-center justify-between">
                            <Badge variant="outline">
                              {fu.followUpMethod || 'Telepon'}
                            </Badge>
                            <span className="text-muted-foreground font-mono tabular-nums text-xs">
                              {new Date(fu.scheduledDate).toLocaleDateString('id-ID')}
                            </span>
                          </div>
                          <p className="text-sm text-foreground leading-relaxed whitespace-pre-wrap">{fu.notes}</p>
                          {fu.outcome && (
                            <p className="text-xs text-flush-orange-800 font-medium bg-flush-orange-50 border border-flush-orange-200 p-2 rounded-lg">
                              Hasil: {fu.outcome}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-muted-foreground py-8 text-center">
                      Belum ada catatan interaksi follow-up untuk prospek ini.
                    </p>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="quotations">
              <Card>
                <CardHeader className="pb-3 border-b border-border flex flex-row items-center justify-between">
                  <CardTitle className="text-base font-semibold tracking-tight">
                    Surat Penawaran Resmi
                  </CardTitle>
                  <Button size="sm" onClick={() => setIsQuotationOpen(true)}>
                    <Plus className="h-4 w-4 mr-1.5" strokeWidth={1.75} />
                    Buat Penawaran
                  </Button>
                </CardHeader>
                <CardContent className="pt-4">
                  {lead.quotations && lead.quotations.length > 0 ? (
                    <div className="space-y-3">
                      {lead.quotations.map((q) => (
                        <div key={q.id} className="p-3.5 rounded-lg bg-card border border-border text-xs space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="font-mono font-semibold text-foreground">{q.quotationNumber}</span>
                            <Badge variant="outline">{q.status}</Badge>
                          </div>
                          <div className="grid grid-cols-3 gap-2 font-mono tabular-nums text-xs py-2 border-t border-border">
                            <div>
                              <span className="text-muted-foreground block">Harga OTR:</span>
                              <span>Rp {(Number(q.vehiclePrice) / 1_000_000).toLocaleString('id-ID')} Jt</span>
                            </div>
                            <div>
                              <span className="text-muted-foreground block">Diskon:</span>
                              <span className="text-rose-600">- Rp {(Number(q.discountAmount) / 1_000_000).toLocaleString('id-ID')} Jt</span>
                            </div>
                            <div>
                              <span className="text-muted-foreground block">Harga Net:</span>
                              <span className="font-semibold text-foreground">Rp {(Number(q.finalPrice) / 1_000_000).toLocaleString('id-ID')} Jt</span>
                            </div>
                          </div>
                          {q.notes && (
                            <p className="text-xs text-muted-foreground italic bg-stone-50 p-2 rounded-lg">
                              "{q.notes}"
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-muted-foreground py-8 text-center">
                      Belum ada penawaran harga yang diterbitkan.
                    </p>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="notes">
              <Card>
                <CardHeader className="pb-3 border-b border-border">
                  <CardTitle className="text-base font-semibold tracking-tight">
                    Catatan Awal Prospek
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-4 space-y-4">
                  <p className="text-sm bg-stone-50 border border-border p-3 rounded-lg text-foreground leading-relaxed whitespace-pre-wrap">
                    {lead.notes || 'Tidak ada catatan awal khusus.'}
                  </p>

                  {lead.inquiries && lead.inquiries.length > 0 && (
                    <div className="space-y-2 pt-2 border-t border-border">
                      <h4 className="text-sm font-semibold text-foreground">Pertanyaan Masuk Digital</h4>
                      {lead.inquiries.map((inq) => (
                        <div key={inq.id} className="p-3 rounded-lg bg-stone-50 border border-border text-xs space-y-1">
                          <span className="font-mono tabular-nums text-muted-foreground block">
                            {new Date(inq.createdAt).toLocaleDateString('id-ID')}
                          </span>
                          <p className="text-sm text-foreground">{inq.inquiryNotes}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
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
