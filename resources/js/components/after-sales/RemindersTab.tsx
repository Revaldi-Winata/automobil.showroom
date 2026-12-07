import React, { useEffect, useMemo, useState } from 'react';
import { Card, CardContent } from '../ui/card';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Badge } from '../ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '../ui/dropdown-menu';
import { AlertTriangle, Filter, FolderOpen, Loader2, MoreHorizontal, Plus, RotateCcw, Search, Send } from 'lucide-react';
import { formatDate } from '../../utils/formatters';
import { generateServiceReminderWaLink, sanitizePhoneNumber } from '../../utils/whatsapp';
import { useToast } from '../../context/ToastContext';
import { AfterSalesPaginationFooter } from './AfterSalesPaginationFooter';
import { PAGE_SIZE, ServiceReminderDTO } from './afterSalesConstants';

interface RemindersTabProps {
  reminders: ServiceReminderDTO[];
  isLoading: boolean;
  isError: boolean;
  refetch: () => void;
  statusFilter: string;
  onStatusFilterChange: (val: string) => void;
  canMutate: boolean;
  onOpenCreate: () => void;
  onMarkSent: (id: number) => void;
}

export const RemindersTab: React.FC<RemindersTabProps> = ({
  reminders, isLoading, isError, refetch, statusFilter, onStatusFilterChange,
  canMutate, onOpenCreate, onMarkSent,
}) => {
  const { toast } = useToast();
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const isFiltered = searchQuery.trim() !== '' || statusFilter !== 'ALL';

  const filtered = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return reminders.filter((item) => {
      if (statusFilter === 'SENT' && !item.isSent) return false;
      if (statusFilter === 'PENDING' && item.isSent) return false;
      if (!q) return true;
      return (
        (item.customer?.fullName || '').toLowerCase().includes(q) ||
        (item.customer?.phone || '').toLowerCase().includes(q) ||
        (item.reminderNotes || '').toLowerCase().includes(q)
      );
    });
  }, [reminders, searchQuery, statusFilter]);

  useEffect(() => { setCurrentPage(1); }, [searchQuery, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const paginated = useMemo(
    () => filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE),
    [filtered, safePage]
  );

  const handleReset = () => { setSearchQuery(''); onStatusFilterChange('ALL'); setCurrentPage(1); };

  const handleSendWhatsApp = (item: ServiceReminderDTO) => {
    const rawPhone = item.customer?.phone?.trim() || '';
    if (!rawPhone || sanitizePhoneNumber(rawPhone).length < 8) {
      toast.error('Nomor WhatsApp pelanggan belum tersedia. Lengkapi di menu Data Pelanggan terlebih dahulu.');
      return;
    }
    const url = generateServiceReminderWaLink(
      rawPhone, item.customer?.fullName || 'Pelanggan', item.serviceMileage, formatDate(item.reminderDate), item.reminderNotes
    );
    window.open(url, '_blank', 'noopener,noreferrer');
    onMarkSent(item.id);
  };

  return (
    <Card className="border-border/80 shadow-xs">
      <div className="p-4 border-b border-border/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-col sm:flex-row sm:items-center gap-2 flex-1">
          <div className="relative flex-1 max-w-sm">
            <Search className="h-4 w-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" strokeWidth={1.75} />
            <Input value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="Cari pelanggan, telepon, atau catatan..." className="pl-9 h-9 text-xs" />
          </div>
          <Select value={statusFilter} onValueChange={onStatusFilterChange}>
            <SelectTrigger className="w-[170px] h-9 text-xs">
              <Filter className="h-3.5 w-3.5 mr-1.5 text-muted-foreground" strokeWidth={1.75} />
              <SelectValue placeholder="Status Kirim" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Semua Status</SelectItem>
              <SelectItem value="PENDING">Menunggu Kirim</SelectItem>
              <SelectItem value="SENT">Terkirim</SelectItem>
            </SelectContent>
          </Select>
          {isFiltered && (
            <Button variant="ghost" size="sm" onClick={handleReset} className="h-9 text-xs">
              <RotateCcw className="h-4 w-4 mr-1.5" strokeWidth={1.75} /> Reset Filter
            </Button>
          )}
        </div>
        {canMutate && (
          <Button size="sm" onClick={onOpenCreate} className="h-9">
            <Plus className="h-4 w-4 mr-1.5" strokeWidth={1.75} /> Tambah Pengingat
          </Button>
        )}
      </div>

      <CardContent className="p-0">
        {isLoading ? (
          <div className="p-6 space-y-3">
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin text-flush-orange-600" />
              <span>Memuat pengingat servis berkala...</span>
            </div>
            <div className="h-10 w-full rounded-lg bg-stone-100 animate-pulse" />
            <div className="h-10 w-full rounded-lg bg-stone-100 animate-pulse" />
          </div>
        ) : isError ? (
          <div className="p-10 flex flex-col items-center justify-center text-center gap-3">
            <AlertTriangle className="h-8 w-8 text-rose-600" strokeWidth={1.75} />
            <p className="text-xs text-rose-600">Gagal memuat daftar pengingat servis.</p>
            <Button variant="outline" size="sm" onClick={refetch}>Coba Lagi</Button>
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-10 flex flex-col items-center justify-center text-center gap-3">
            <div className="h-12 w-12 rounded-full bg-flush-orange-50 border border-flush-orange-200 text-flush-orange-600 flex items-center justify-center">
              <FolderOpen className="h-5 w-5" strokeWidth={1.75} />
            </div>
            <div className="space-y-1">
              <p className="text-sm font-semibold text-foreground">Belum ada pengingat servis</p>
              <p className="text-xs text-muted-foreground">
                {isFiltered ? 'Tidak ada pengingat yang cocok dengan filter.' : 'Pengingat perdana otomatis dibuat setelah BASTK selesai.'}
              </p>
            </div>
            {isFiltered && (
              <Button variant="outline" size="sm" onClick={handleReset}>
                <RotateCcw className="h-4 w-4 mr-1.5" strokeWidth={1.75} /> Reset Filter
              </Button>
            )}
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="text-xs">Pelanggan</TableHead>
                <TableHead className="text-xs">Tanggal Pengingat</TableHead>
                <TableHead className="text-xs">Target KM</TableHead>
                <TableHead className="text-xs">Catatan Servis</TableHead>
                <TableHead className="text-xs">Status</TableHead>
                <TableHead className="text-xs text-right">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {paginated.map((item) => (
                <TableRow key={item.id} className="h-12">
                  <TableCell className="text-xs">
                    <div className="font-medium text-foreground">{item.customer?.fullName || '-'}</div>
                    <div className="text-muted-foreground">{item.customer?.phone || '-'}</div>
                  </TableCell>
                  <TableCell className="text-xs font-mono tabular-nums">{formatDate(item.reminderDate)}</TableCell>
                  <TableCell className="text-xs font-mono tabular-nums">{item.serviceMileage.toLocaleString('id-ID')} KM</TableCell>
                  <TableCell className="text-xs max-w-xs truncate">{item.reminderNotes}</TableCell>
                  <TableCell>
                    <Badge variant={item.isSent ? 'success' : 'info'}>{item.isSent ? 'Terkirim' : 'Menunggu Kirim'}</Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-8 w-8" aria-label="Aksi Pengingat">
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        {canMutate ? (
                          <DropdownMenuItem onClick={() => handleSendWhatsApp(item)}>
                            <Send className="h-4 w-4 mr-2" /> {item.isSent ? 'Kirim Ulang WA' : 'Kirim Pengingat WA'}
                          </DropdownMenuItem>
                        ) : <DropdownMenuItem disabled>Hanya Baca</DropdownMenuItem>}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>

      {!isLoading && !isError && filtered.length > 0 && (
        <AfterSalesPaginationFooter currentPage={safePage} totalPages={totalPages} totalItems={filtered.length} itemLabel="pengingat" onPageChange={setCurrentPage} />
      )}
    </Card>
  );
};
