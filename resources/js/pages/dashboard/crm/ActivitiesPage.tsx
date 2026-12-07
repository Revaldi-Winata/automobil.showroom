import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, RefreshCw, RotateCcw, Search } from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';
import { useLanguage } from '../../../context/LanguageContext';
import { useToast } from '../../../context/ToastContext';
import { crmApi } from '../../../services/api';
import type { ActivitiesMeta, CrmFollowUp } from '../../../types/crm';
import { FOLLOW_UP_METHOD_OPTIONS } from '../../../utils/followUpMeta';
import { ActivityDetailDialog } from '../../../components/crm/ActivityDetailDialog';
import { ActivityPagination } from '../../../components/crm/ActivityPagination';
import { ActivityStatsCards } from '../../../components/crm/ActivityStatsCards';
import { ActivityTable } from '../../../components/crm/ActivityTable';
import { AddFollowUpDialog } from '../../../components/crm/AddFollowUpDialog';
import { CompleteActivityDialog } from '../../../components/crm/CompleteActivityDialog';
import { Button } from '../../../components/ui/button';
import { Card, CardContent, CardFooter, CardHeader } from '../../../components/ui/card';
import { Input } from '../../../components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../../components/ui/select';

const PAGE_SIZE = 10;

export const ActivitiesPage: React.FC = () => {
  const navigate = useNavigate();
  const { role } = useAuth();
  const { language } = useLanguage();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const canMutate = role !== 'MANAGEMENT';
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState<'PENDING' | 'COMPLETED' | 'ALL'>('PENDING');
  const [filterMethod, setFilterMethod] = useState<string>('ALL');
  const [currentPage, setCurrentPage] = useState(1);

  const [isFollowUpOpen, setIsFollowUpOpen] = useState(false);
  const [editingActivity, setEditingActivity] = useState<CrmFollowUp | null>(null);
  const [detailActivity, setDetailActivity] = useState<CrmFollowUp | null>(null);
  const [completingActivity, setCompletingActivity] = useState<CrmFollowUp | null>(null);

  const { data: res, isLoading, isError, refetch } = useQuery({
    queryKey: ['crm-activities', filterStatus, filterMethod, searchQuery.trim(), currentPage],
    queryFn: () =>
      crmApi.getActivities({
        status: filterStatus,
        method: filterMethod !== 'ALL' ? filterMethod : undefined,
        search: searchQuery.trim() || undefined,
        page: currentPage,
        limit: PAGE_SIZE,
      }),
  });

  const items: CrmFollowUp[] = res?.data || [];
  const meta: ActivitiesMeta = res?.meta || {
    currentPage: 1,
    lastPage: 1,
    perPage: PAGE_SIZE,
    total: 0,
    summary: { totalCount: 0, todayCount: 0, overdueCount: 0, completedCount: 0 },
  };
  const isFiltered = searchQuery.trim() !== '' || filterStatus !== 'PENDING' || filterMethod !== 'ALL';

  const completeMutation = useMutation({
    mutationFn: ({ id, outcomeNotes }: { id: number; outcomeNotes: string }) =>
      crmApi.completeFollowUp(id, outcomeNotes),
    onSuccess: (response: any) => {
      queryClient.invalidateQueries({ queryKey: ['crm-activities'] });
      queryClient.invalidateQueries({ queryKey: ['crm-leads'] });
      toast.success(response?.message || 'Jadwal kontak berhasil ditandai selesai.');
      setCompletingActivity(null);
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || 'Gagal menyelesaikan jadwal kontak.');
      if (err?.response?.status === 422 && err?.response?.data?.message?.includes('sudah selesai')) {
        setCompletingActivity(null);
        queryClient.invalidateQueries({ queryKey: ['crm-activities'] });
      }
    },
  });

  const handleResetFilters = () => {
    setSearchQuery('');
    setFilterStatus('PENDING');
    setFilterMethod('ALL');
    setCurrentPage(1);
  };

  return (
    <div className="space-y-6 pb-8">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-stone-200 pb-6">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">Jadwal Kontak</h1>
          <p className="text-sm text-muted-foreground">
            Agenda harian tindak lanjut, panggilan telepon, dan temu janji konsumen.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="outline" onClick={() => refetch()}>
            <RefreshCw className="h-4 w-4 mr-1.5" strokeWidth={1.75} />
            Muat Ulang
          </Button>
          {canMutate && (
            <Button onClick={() => { setEditingActivity(null); setIsFollowUpOpen(true); }}>
              <Plus className="h-4 w-4 mr-1.5" strokeWidth={1.75} />
              Buat Jadwal
            </Button>
          )}
        </div>
      </div>

      <ActivityStatsCards summary={meta.summary} />

      <Card>
        <CardHeader className="border-b border-stone-200 pb-4">
          <div className="flex flex-col lg:flex-row lg:items-center gap-3">
            <div className="relative flex-1">
              <Search className="h-4 w-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" strokeWidth={1.75} />
              <Input
                value={searchQuery}
                onChange={(e) => { setSearchQuery(e.target.value); setCurrentPage(1); }}
                placeholder="Cari pelanggan, nomor telepon, sales, atau catatan..."
                className="pl-9"
              />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="w-44">
                <Select value={filterStatus} onValueChange={(v) => { setFilterStatus(v as 'PENDING' | 'COMPLETED' | 'ALL'); setCurrentPage(1); }}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="PENDING">Menunggu</SelectItem>
                    <SelectItem value="COMPLETED">Selesai</SelectItem>
                    <SelectItem value="ALL">Semua Status</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="w-48">
                <Select value={filterMethod} onValueChange={(v) => { setFilterMethod(v); setCurrentPage(1); }}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ALL">Semua Metode</SelectItem>
                    {FOLLOW_UP_METHOD_OPTIONS.map((opt) => (
                      <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              {isFiltered && (
                <Button variant="outline" size="sm" onClick={handleResetFilters}>
                  <RotateCcw className="h-3.5 w-3.5 mr-1.5" strokeWidth={1.75} />
                  Reset Filter
                </Button>
              )}
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-0">
      <ActivityTable
        items={items} isLoading={isLoading} isError={isError} isFiltered={isFiltered} canMutate={canMutate} language={language}
        onRetry={refetch} onResetFilters={handleResetFilters} onViewDetail={setDetailActivity}
        onEditSchedule={(act) => { setEditingActivity(act); setIsFollowUpOpen(true); }}
        onComplete={setCompletingActivity} onOpenLead={(id) => navigate(`/dashboard/crm/pipeline/${id}`)}
      />
        </CardContent>

        {!isLoading && !isError && meta.total > 0 && (
          <CardFooter className="border-t border-stone-200 pt-4">
            <ActivityPagination currentPage={meta.currentPage} lastPage={meta.lastPage} total={meta.total} visibleCount={items.length} onPageChange={setCurrentPage} />
          </CardFooter>
        )}
      </Card>

      <AddFollowUpDialog open={isFollowUpOpen} onOpenChange={(open) => { setIsFollowUpOpen(open); if (!open) setEditingActivity(null); }} initialFollowUp={editingActivity} />
      <ActivityDetailDialog activity={detailActivity} canMutate={canMutate} language={language} onClose={() => setDetailActivity(null)} onCompleteRequest={setCompletingActivity} />
      <CompleteActivityDialog activity={completingActivity} isPending={completeMutation.isPending} onClose={() => setCompletingActivity(null)} onConfirm={(id, outcomeNotes) => completeMutation.mutate({ id, outcomeNotes })} />
    </div>
  );
};
