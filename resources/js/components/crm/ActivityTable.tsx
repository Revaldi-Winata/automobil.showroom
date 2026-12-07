import React from 'react';
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  ExternalLink,
  Eye,
  FolderOpen,
  Loader2,
  MoreHorizontal,
} from 'lucide-react';
import type { CrmFollowUp } from '../../types/crm';
import { formatActivityDateTime, getFollowUpDueStatus, getFollowUpMethodMeta } from '../../utils/followUpMeta';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '../ui/dropdown-menu';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../ui/table';

interface ActivityTableProps {
  items: CrmFollowUp[];
  isLoading: boolean;
  isError: boolean;
  isFiltered: boolean;
  canMutate: boolean;
  language: string;
  onRetry: () => void;
  onResetFilters: () => void;
  onViewDetail: (activity: CrmFollowUp) => void;
  onEditSchedule: (activity: CrmFollowUp) => void;
  onComplete: (activity: CrmFollowUp) => void;
  onOpenLead: (leadId: number) => void;
}

export const ActivityTable: React.FC<ActivityTableProps> = ({
  items, isLoading, isError, isFiltered, canMutate, language,
  onRetry, onResetFilters, onViewDetail, onEditSchedule, onComplete, onOpenLead,
}) => {
  if (isLoading) {
    return (
      <div className="space-y-3 py-8 px-4">
        <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground pb-2">
          <Loader2 className="h-4 w-4 animate-spin text-flush-orange-600" strokeWidth={1.75} />
          <span>Memuat jadwal kontak...</span>
        </div>
        {[1, 2, 3].map((row) => (
          <div key={row} className="h-10 w-full rounded-lg bg-stone-100 animate-pulse" />
        ))}
      </div>
    );
  }

  if (isError) {
    return (
      <div className="flex flex-col items-center justify-center py-12 px-4 text-center space-y-3">
        <AlertTriangle className="h-8 w-8 text-rose-600" strokeWidth={1.75} />
        <div className="space-y-1">
          <p className="text-sm font-medium text-foreground">Gagal Memuat Jadwal Kontak</p>
          <p className="text-xs text-rose-600">Terjadi kesalahan saat mengambil data agenda tindak lanjut.</p>
        </div>
        <Button variant="outline" size="sm" onClick={onRetry}>Coba Lagi</Button>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 px-4 text-center space-y-3">
        <div className="h-12 w-12 rounded-full bg-flush-orange-50 border border-flush-orange-200 text-flush-orange-600 flex items-center justify-center">
          <FolderOpen className="h-5 w-5" strokeWidth={1.75} />
        </div>
        <div className="space-y-1">
          <p className="text-sm font-semibold text-foreground">Tidak Ada Jadwal Kontak</p>
          <p className="text-xs text-muted-foreground">
            {isFiltered ? 'Tidak ada agenda yang sesuai dengan kriteria filter saat ini.' : 'Belum ada agenda tindak lanjut yang terdaftar.'}
          </p>
        </div>
        {isFiltered && <Button variant="outline" size="sm" onClick={onResetFilters}>Reset Filter</Button>}
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow className="h-12">
            <TableHead>Pelanggan</TableHead>
            <TableHead>Metode</TableHead>
            <TableHead>Jadwal</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Sales</TableHead>
            <TableHead>Rencana Pembahasan</TableHead>
            <TableHead className="text-right">Aksi</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {items.map((activity) => {
            const methodMeta = getFollowUpMethodMeta(activity.method || activity.followUpMethod);
            const dueStatus = getFollowUpDueStatus(activity.scheduledDate, activity.isCompleted);

            return (
              <TableRow key={activity.id} className="h-12">
                <TableCell>
                  <div className="font-medium text-foreground">{activity.lead?.customer?.fullName || 'Tamu Showroom'}</div>
                  <div className="text-xs font-mono tabular-nums text-muted-foreground">{activity.lead?.customer?.phone || '-'}</div>
                </TableCell>
                <TableCell><Badge variant={methodMeta.variant}>{methodMeta.label}</Badge></TableCell>
                <TableCell className="text-xs font-mono tabular-nums text-muted-foreground whitespace-nowrap">
                  {formatActivityDateTime(activity.scheduledDate, language)}
                </TableCell>
                <TableCell><Badge variant={dueStatus.variant}>{dueStatus.label}</Badge></TableCell>
                <TableCell className="font-medium whitespace-nowrap">{activity.salesStaff?.fullName || '-'}</TableCell>
                <TableCell className="text-muted-foreground max-w-xs truncate">{activity.notes}</TableCell>
                <TableCell className="text-right">
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" aria-label="Menu aksi">
                        <MoreHorizontal className="h-4 w-4" strokeWidth={1.75} />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem className="flex items-center justify-between gap-4" onClick={() => onViewDetail(activity)}>
                        <span>Lihat Detail</span>
                        <Eye className="h-4 w-4 text-muted-foreground" strokeWidth={1.75} />
                      </DropdownMenuItem>
                      {!activity.isCompleted && canMutate && (
                        <>
                          <DropdownMenuItem className="flex items-center justify-between gap-4" onClick={() => onEditSchedule(activity)}>
                            <span>Ubah Jadwal</span>
                            <CalendarClock className="h-4 w-4 text-muted-foreground" strokeWidth={1.75} />
                          </DropdownMenuItem>
                          <DropdownMenuItem className="flex items-center justify-between gap-4" onClick={() => onComplete(activity)}>
                            <span>Selesaikan Jadwal</span>
                            <CheckCircle2 className="h-4 w-4 text-muted-foreground" strokeWidth={1.75} />
                          </DropdownMenuItem>
                        </>
                      )}
                      <DropdownMenuSeparator />
                      <DropdownMenuItem className="flex items-center justify-between gap-4" onClick={() => onOpenLead(activity.leadId)}>
                        <span>Buka Prospek</span>
                        <ExternalLink className="h-4 w-4 text-muted-foreground" strokeWidth={1.75} />
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
};
