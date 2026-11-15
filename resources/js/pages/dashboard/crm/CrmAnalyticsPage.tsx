import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { crmApi, userApi } from '../../../services/api';
import { useAuth } from '../../../context/AuthContext';
import { Card, CardHeader, CardTitle, CardContent } from '../../../components/ui/card';
import { Button } from '../../../components/ui/button';
import { Badge } from '../../../components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../../components/ui/select';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  CartesianGrid,
  Legend,
} from 'recharts';
import {
  TrendingUp,
  Sparkles,
  Users,
  Target,
  DollarSign,
  CalendarCheck,
  CheckCircle2,
  AlertTriangle,
  BrainCircuit,
  ArrowRight,
  Flame,
  Clock,
  ShieldAlert,
  ChevronRight,
  PhoneCall,
  Activity,
} from 'lucide-react';

const CHANNEL_COLORS = ['#10B981', '#3B82F6', '#8B5CF6', '#F59E0B', '#EC4899', '#6366F1'];
const FUNNEL_COLORS = ['#94A3B8', '#64748B', '#0EA5E9', '#3B82F6', '#F59E0B', '#8B5CF6', '#10B981', '#EF4444'];

export const CrmAnalyticsPage: React.FC = () => {
  const navigate = useNavigate();
  const { role } = useAuth();

  const [period, setPeriod] = useState<'all' | 'today' | 'week' | 'month'>('month');
  const [selectedSalesRep, setSelectedSalesRep] = useState<string>('ALL');

  const canFilterSales = role === 'ADMIN' || role === 'SALES_MANAGER' || role === 'MANAGEMENT';

  // 1. Fetch Sales Reps
  const { data: usersData } = useQuery({
    queryKey: ['sales-reps-analytics'],
    queryFn: () => userApi.getUsers({ limit: 100 }),
    enabled: canFilterSales,
  });

  const salesReps = (usersData?.data?.items || [])
    .filter((u: any) => ['SALES', 'SALES_MANAGER', 'ADMIN'].includes(u.role))
    .map((u: any) => ({ id: u.id, fullName: u.fullName }));

  // 2. Fetch Analytics & ML Predictions
  const salesIdParam = selectedSalesRep !== 'ALL' && selectedSalesRep !== '' ? Number(selectedSalesRep) : undefined;
  const {
    data: analyticsData,
    isLoading,
  } = useQuery({
    queryKey: ['crm-analytics-data', period, salesIdParam],
    queryFn: () => crmApi.getAnalytics(period, salesIdParam),
  });

  const payload = analyticsData?.data;
  const metrics = payload?.metrics || {
    totalLeads: 0,
    activeLeads: 0,
    soldCount: 0,
    lostCount: 0,
    conversionRate: 0,
    pipelineValue: 0,
    totalFollowUps: 0,
    completedFollowUps: 0,
    completionRate: 0,
  };

  const funnelData = payload?.funnelData || [];
  const channelData = payload?.channelData || [];
  const activityTrends = payload?.activityTrends || [];
  const mlIntelligence = payload?.mlIntelligence || {
    hotOpportunitiesCount: 0,
    highRiskDropOffCount: 0,
    topOpportunities: [],
    criticalRiskLeads: [],
    executiveDecisions: [],
  };

  const formatCurrency = (val: number) => {
    if (!val || val === 0) return 'Rp 0';
    if (val >= 1_000_000_000) {
      return `Rp ${(val / 1_000_000_000).toFixed(2)} M`;
    }
    return `Rp ${(val / 1_000_000).toFixed(0)} Jt`;
  };

  return (
    <div className="space-y-6 pb-12 max-w-7xl mx-auto">
      {/* Top Header Bar & Period Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              Rekap & Analisis CRM
            </h1>
            <Badge variant="outline" className="text-[10px] font-mono bg-primary/5 text-primary border-primary/20">
              ML Assisted
            </Badge>
          </div>
          <p className="text-xs text-muted-foreground mt-0.5">
            Rekapitulasi lengkap data prospek, visualisasi konversi, dan rekomendasi keputusan showroom
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {/* Period Selector Tabs */}
          <div className="flex items-center bg-muted/60 p-1 rounded-[10px] border border-border/80">
            <Button
              type="button"
              size="sm"
              variant={period === 'all' ? 'default' : 'ghost'}
              onClick={() => setPeriod('all')}
              className="h-7 px-3 rounded-md text-xs font-semibold"
            >
              Semua
            </Button>
            <Button
              type="button"
              size="sm"
              variant={period === 'today' ? 'default' : 'ghost'}
              onClick={() => setPeriod('today')}
              className="h-7 px-3 rounded-md text-xs font-semibold"
            >
              Hari Ini
            </Button>
            <Button
              type="button"
              size="sm"
              variant={period === 'week' ? 'default' : 'ghost'}
              onClick={() => setPeriod('week')}
              className="h-7 px-3 rounded-md text-xs font-semibold"
            >
              7 Hari
            </Button>
            <Button
              type="button"
              size="sm"
              variant={period === 'month' ? 'default' : 'ghost'}
              onClick={() => setPeriod('month')}
              className="h-7 px-3 rounded-md text-xs font-semibold"
            >
              Bulan Ini
            </Button>
          </div>

          {/* Filter Sales Rep */}
          {canFilterSales && (
            <Select value={selectedSalesRep} onValueChange={setSelectedSalesRep}>
              <SelectTrigger className="h-9 w-40 rounded-lg text-xs">
                <SelectValue placeholder="Semua Sales" />
              </SelectTrigger>
              <SelectContent className="rounded-lg">
                <SelectItem value="ALL" className="text-xs">Semua Sales</SelectItem>
                {salesReps.map((sr: any) => (
                  <SelectItem key={sr.id} value={String(sr.id)} className="text-xs">
                    {sr.fullName}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </div>
      </div>

      {/* Primary Showroom KPI Bento Grid */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3.5">
        <Card className="rounded-[14px] border border-border/80 shadow-xs bg-card">
          <CardContent className="p-3.5">
            <div className="flex items-center justify-between text-muted-foreground mb-1">
              <span className="text-[11px] font-semibold">Total Prospek</span>
              <Users className="h-4 w-4 text-primary" />
            </div>
            <div className="text-2xl font-bold font-mono text-foreground">{metrics.totalLeads}</div>
            <div className="text-[10px] text-muted-foreground mt-0.5">
              {period === 'today' ? 'Masuk hari ini' : period === 'week' ? '7 hari terakhir' : period === 'month' ? '30 hari terakhir' : 'Sepanjang waktu'}
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-[14px] border border-border/80 shadow-xs bg-card">
          <CardContent className="p-3.5">
            <div className="flex items-center justify-between text-muted-foreground mb-1">
              <span className="text-[11px] font-semibold">Pipeline Aktif</span>
              <Target className="h-4 w-4 text-amber-500" />
            </div>
            <div className="text-2xl font-bold font-mono text-amber-600">{metrics.activeLeads}</div>
            <div className="text-[10px] text-muted-foreground mt-0.5">Sedang dalam negosiasi / booking</div>
          </CardContent>
        </Card>

        <Card className="rounded-[14px] border border-border/80 shadow-xs bg-card">
          <CardContent className="p-3.5">
            <div className="flex items-center justify-between text-muted-foreground mb-1">
              <span className="text-[11px] font-semibold">Potensi Nilai OTR</span>
              <DollarSign className="h-4 w-4 text-emerald-500" />
            </div>
            <div className="text-2xl font-bold font-mono text-emerald-600 truncate">
              {formatCurrency(metrics.pipelineValue)}
            </div>
            <div className="text-[10px] text-muted-foreground mt-0.5">Estimasi bruto unit diminati</div>
          </CardContent>
        </Card>

        <Card className="rounded-[14px] border border-border/80 shadow-xs bg-card">
          <CardContent className="p-3.5">
            <div className="flex items-center justify-between text-muted-foreground mb-1">
              <span className="text-[11px] font-semibold">Rasio Konversi</span>
              <TrendingUp className="h-4 w-4 text-indigo-500" />
            </div>
            <div className="text-2xl font-bold font-mono text-indigo-600">{metrics.conversionRate}%</div>
            <div className="text-[10px] text-muted-foreground mt-0.5">
              {metrics.soldCount} Terjual vs {metrics.lostCount} Gagal
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-[14px] border border-border/80 shadow-xs bg-card col-span-2 md:col-span-1">
          <CardContent className="p-3.5">
            <div className="flex items-center justify-between text-muted-foreground mb-1">
              <span className="text-[11px] font-semibold">Penyelesaian Kontak</span>
              <CalendarCheck className="h-4 w-4 text-emerald-600" />
            </div>
            <div className="text-2xl font-bold font-mono text-emerald-600">{metrics.completionRate}%</div>
            <div className="text-[10px] text-muted-foreground mt-0.5">
              {metrics.completedFollowUps} dari {metrics.totalFollowUps} follow-up
            </div>
          </CardContent>
        </Card>
      </div>

      {/* SECTION 1: MACHINE LEARNING DECISION ENGINE */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-primary" />
            <h2 className="text-base font-black tracking-tight text-foreground">
              Pusat Pengambilan Keputusan Showroom (ML Propensity Engine)
            </h2>
          </div>
          <span className="text-[11px] text-muted-foreground font-mono">
            Multivariate Logistic Scoring Classifier
          </span>
        </div>

        {/* 3 Executive Strategy Recommendations */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {(mlIntelligence.executiveDecisions || []).map((decision: any, idx: number) => {
            const isPos = decision.type === 'POSITIVE';
            const isWarn = decision.type === 'WARNING';
            return (
              <Card
                key={idx}
                className={`rounded-[14px] border p-4 shadow-xs ${
                  isPos
                    ? 'border-emerald-500/30 bg-emerald-500/5'
                    : isWarn
                    ? 'border-rose-500/30 bg-rose-500/5'
                    : 'border-blue-500/30 bg-blue-500/5'
                }`}
              >
                <div className="flex items-start gap-2.5">
                  <div
                    className={`p-1.5 rounded-lg shrink-0 mt-0.5 ${
                      isPos
                        ? 'bg-emerald-500/20 text-emerald-600'
                        : isWarn
                        ? 'bg-rose-500/20 text-rose-600'
                        : 'bg-blue-500/20 text-blue-600'
                    }`}
                  >
                    {isPos ? (
                      <Flame className="h-4 w-4" />
                    ) : isWarn ? (
                      <AlertTriangle className="h-4 w-4" />
                    ) : (
                      <Activity className="h-4 w-4" />
                    )}
                  </div>
                  <div className="space-y-1">
                    <h3 className="text-xs font-bold text-foreground leading-snug">{decision.title}</h3>
                    <p className="text-[11px] text-muted-foreground leading-relaxed">{decision.description}</p>
                    <div className="pt-1">
                      <span
                        className={`text-[10px] font-semibold uppercase tracking-wider ${
                          isPos ? 'text-emerald-600' : isWarn ? 'text-rose-600' : 'text-blue-600'
                        }`}
                      >
                        Tindakan Disarankan: {decision.actionText}
                      </span>
                    </div>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>

        {/* Top Hot Opportunities & Critical Churn Risk Split */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Top Hot Opportunities */}
          <Card className="rounded-[14px] border border-border/80 shadow-xs bg-card">
            <CardHeader className="pb-3 border-b border-border/50 flex flex-row items-center justify-between">
              <CardTitle className="text-xs font-bold flex items-center gap-2">
                <Flame className="h-4 w-4 text-emerald-500" />
                <span>Peluang Emas Teratas (Probabilitas Konversi &gt; 70%)</span>
              </CardTitle>
              <Badge className="bg-emerald-500/10 text-emerald-600 border-emerald-500/20 text-[10px] font-mono rounded-md">
                {mlIntelligence.hotOpportunitiesCount} Prospek
              </Badge>
            </CardHeader>
            <CardContent className="pt-3 divide-y divide-border/40">
              {(mlIntelligence.topOpportunities || []).length === 0 ? (
                <div className="text-center py-8 text-xs text-muted-foreground">
                  Belum ada prospek dengan skor konversi &gt;70% pada periode ini.
                </div>
              ) : (
                mlIntelligence.topOpportunities.map((lead: any) => (
                  <div
                    key={lead.id}
                    onClick={() => navigate(`/dashboard/crm/pipeline/${lead.id}`)}
                    className="py-3 flex items-start justify-between gap-3 cursor-pointer hover:bg-muted/30 px-2 rounded-lg transition-colors"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-xs text-foreground truncate">{lead.customerName}</span>
                        <span className="font-mono text-[10px] text-muted-foreground">{lead.leadCode}</span>
                        <Badge variant="outline" className="text-[9px] font-mono py-0 rounded-md">
                          {lead.stage}
                        </Badge>
                      </div>
                      <div className="text-[11px] text-muted-foreground truncate">
                        Minat: <span className="font-medium text-foreground">{lead.vehicleName}</span> • Sales: {lead.assignedSalesName}
                      </div>
                      <p className="text-[10px] text-emerald-700 bg-emerald-500/10 px-2 py-0.5 rounded-md inline-block mt-0.5 font-medium">
                        {lead.recommendation}
                      </p>
                    </div>

                    <div className="text-right shrink-0">
                      <div className="font-mono font-bold text-sm text-emerald-600">
                        {lead.winProbability}%
                      </div>
                      <span className="text-[9px] text-muted-foreground block">Prob. Win</span>
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          {/* Critical Churn Risk Leads */}
          <Card className="rounded-[14px] border border-border/80 shadow-xs bg-card">
            <CardHeader className="pb-3 border-b border-border/50 flex flex-row items-center justify-between">
              <CardTitle className="text-xs font-bold flex items-center gap-2">
                <ShieldAlert className="h-4 w-4 text-rose-500" />
                <span>Peringatan Risiko Churn (Tidak Ada Interaksi &gt; 3 Hari)</span>
              </CardTitle>
              <Badge className="bg-rose-500/10 text-rose-600 border-rose-500/20 text-[10px] font-mono rounded-md">
                {mlIntelligence.highRiskDropOffCount} Prospek
              </Badge>
            </CardHeader>
            <CardContent className="pt-3 divide-y divide-border/40">
              {(mlIntelligence.criticalRiskLeads || []).length === 0 ? (
                <div className="text-center py-8 text-xs text-muted-foreground">
                  Semua prospek terawat dengan baik. Tidak ada risiko drop-off kritis saat ini.
                </div>
              ) : (
                mlIntelligence.criticalRiskLeads.slice(0, 5).map((lead: any) => (
                  <div
                    key={lead.id}
                    onClick={() => navigate(`/dashboard/crm/pipeline/${lead.id}`)}
                    className="py-3 flex items-start justify-between gap-3 cursor-pointer hover:bg-muted/30 px-2 rounded-lg transition-colors"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-xs text-foreground truncate">{lead.customerName}</span>
                        <span className="font-mono text-[10px] text-rose-600 font-semibold">
                          Tidak aktif {lead.daysInactive} hari
                        </span>
                      </div>
                      <div className="text-[11px] text-muted-foreground truncate">
                        Tahap: {lead.stage} • Kontak Selesai: {lead.completedInteractions} kali
                      </div>
                      <p className="text-[10px] text-rose-700 bg-rose-500/10 px-2 py-0.5 rounded-md inline-block mt-0.5 font-medium">
                        {lead.recommendation}
                      </p>
                    </div>

                    <div className="text-right shrink-0">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className="h-7 text-[10px] rounded-lg border-rose-500/30 text-rose-600 hover:bg-rose-50"
                      >
                        Follow-Up
                      </Button>
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* SECTION 2: CHARTS & VISUALIZATIONS */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Funnel Konversi Penjualan */}
        <Card className="rounded-[14px] border border-border/80 shadow-xs bg-card">
          <CardHeader className="pb-3 border-b border-border/50">
            <CardTitle className="text-xs font-bold flex items-center justify-between">
              <span>Funnel Konversi Tahapan Penjualan (Pipeline Velocity)</span>
              <span className="text-[10px] font-mono text-muted-foreground">Volume Prospek</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-4">
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={funnelData} layout="vertical" margin={{ top: 5, right: 20, left: 40, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="rgba(150,150,150,0.15)" />
                  <XAxis type="number" tick={{ fontSize: 10 }} />
                  <YAxis type="category" dataKey="label" tick={{ fontSize: 10 }} width={90} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#18181B',
                      borderColor: '#27272A',
                      borderRadius: '10px',
                      color: '#FAFAFA',
                      fontSize: '11px',
                    }}
                    formatter={(val: any) => [`${val} Prospek`, 'Volume']}
                  />
                  <Bar dataKey="count" radius={[0, 6, 6, 0]}>
                    {funnelData.map((_: any, index: number) => (
                      <Cell key={`cell-${index}`} fill={FUNNEL_COLORS[index % FUNNEL_COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Distribusi Saluran Pemasaran (Source Breakdown) */}
        <Card className="rounded-[14px] border border-border/80 shadow-xs bg-card">
          <CardHeader className="pb-3 border-b border-border/50">
            <CardTitle className="text-xs font-bold flex items-center justify-between">
              <span>Efektivitas Sumber Saluran (Channel Performance)</span>
              <span className="text-[10px] font-mono text-muted-foreground">Pangsa Prospek</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-4">
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={channelData}
                    dataKey="count"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={80}
                    paddingAngle={3}
                  >
                    {channelData.map((_: any, index: number) => (
                      <Cell key={`channel-cell-${index}`} fill={CHANNEL_COLORS[index % CHANNEL_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#18181B',
                      borderColor: '#27272A',
                      borderRadius: '10px',
                      color: '#FAFAFA',
                      fontSize: '11px',
                    }}
                    formatter={(val: any, name: any, item: any) => [
                      `${val} prospek (${item.payload.percentage}%) - Win Rate: ${item.payload.conversionRate}%`,
                      name,
                    ]}
                  />
                  <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Tren Aktivitas Kontak Harian */}
        <Card className="rounded-[14px] border border-border/80 shadow-xs bg-card lg:col-span-2">
          <CardHeader className="pb-3 border-b border-border/50">
            <CardTitle className="text-xs font-bold flex items-center justify-between">
              <span>Tren Rencana Kontak vs Realisasi Follow-Up (7 Hari Terakhir)</span>
              <span className="text-[10px] font-mono text-muted-foreground">Disiplin Sales Rep</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-4">
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={activityTrends} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(150,150,150,0.15)" />
                  <XAxis dataKey="label" tick={{ fontSize: 10 }} />
                  <YAxis tick={{ fontSize: 10 }} allowDecimals={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#18181B',
                      borderColor: '#27272A',
                      borderRadius: '10px',
                      color: '#FAFAFA',
                      fontSize: '11px',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '11px' }} />
                  <Line
                    type="monotone"
                    dataKey="planned"
                    name="Direncanakan"
                    stroke="#94A3B8"
                    strokeWidth={2}
                    dot={{ r: 3 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="completed"
                    name="Terealisasi (Selesai)"
                    stroke="#10B981"
                    strokeWidth={2.5}
                    dot={{ r: 4 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

