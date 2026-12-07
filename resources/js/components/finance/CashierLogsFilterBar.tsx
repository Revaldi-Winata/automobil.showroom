import React, { useState } from 'react';
import { format, startOfDay, startOfMonth, subDays } from 'date-fns';
import { CalendarDays, Filter, Search, X } from 'lucide-react';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { Card, CardContent } from '../ui/card';
import { DatePicker } from '../ui/date-picker';
import { Input } from '../ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '../ui/popover';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';

export type CashierCategory = 'ALL' | 'SALES' | 'WORKSHOP' | 'SPARE_PARTS';
export type ArchiveStatusFilter = 'ACTIVE' | 'INACTIVE' | 'ALL';
export type ShowroomSubTypeFilter = 'ALL' | 'PAYMENT' | 'TRADE_IN';

interface CashierLogsFilterBarProps {
  search: string;
  onSearchChange: (val: string) => void;
  statusFilter: string;
  onStatusChange: (val: string) => void;
  archiveStatus: ArchiveStatusFilter;
  onArchiveStatusChange: (val: ArchiveStatusFilter) => void;
  paymentMethod: string;
  onPaymentMethodChange: (val: string) => void;
  showroomSubType: ShowroomSubTypeFilter;
  onShowroomSubTypeChange: (val: ShowroomSubTypeFilter) => void;
  category: CashierCategory;
  onCategoryChange: (val: CashierCategory) => void;
  startDate?: Date;
  endDate?: Date;
  onDateRangeChange: (start?: Date, end?: Date) => void;
  canSwitchCategory: boolean;
  canFilterShowroomSubType: boolean;
  lockedDivisionLabel?: string;
}

const CATEGORY_TABS: { key: CashierCategory; label: string }[] = [
  { key: 'ALL', label: 'Semua' },
  { key: 'SALES', label: 'Showroom' },
  { key: 'WORKSHOP', label: 'Servis Bengkel' },
  { key: 'SPARE_PARTS', label: 'Sparepart OTC' },
];

export const CashierLogsFilterBar: React.FC<CashierLogsFilterBarProps> = ({
  search, onSearchChange, statusFilter, onStatusChange, archiveStatus, onArchiveStatusChange,
  paymentMethod, onPaymentMethodChange, showroomSubType, onShowroomSubTypeChange,
  category, onCategoryChange, startDate, endDate, onDateRangeChange,
  canSwitchCategory, canFilterShowroomSubType, lockedDivisionLabel,
}) => {
  const [isDateOpen, setIsDateOpen] = useState(false);
  const isDateInvalid = Boolean(startDate && endDate && startOfDay(startDate) > startOfDay(endDate));

  const dateLabel = !startDate
    ? 'Filter Tanggal'
    : endDate && format(startDate, 'yyyy-MM-dd') !== format(endDate, 'yyyy-MM-dd')
    ? `${format(startDate, 'dd MMM')} - ${format(endDate, 'dd MMM yyyy')}`
    : format(startDate, 'dd MMM yyyy');

  const datePresets = [
    { label: 'Hari Ini', range: () => [new Date(), new Date()] as const },
    { label: 'Kemarin', range: () => [subDays(new Date(), 1), subDays(new Date(), 1)] as const },
    { label: '7 Hari', range: () => [subDays(new Date(), 6), new Date()] as const },
    { label: 'Bulan Ini', range: () => [startOfMonth(new Date()), new Date()] as const },
  ];

  return (
    <Card className="rounded-xl bg-card border border-border">
      <CardContent className="p-4 space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="relative flex-1 min-w-[240px]">
            <Search className="h-4 w-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" strokeWidth={1.75} />
            <Input
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Cari No. Kuitansi, SPK, Invoice, Nota, Pelanggan..."
              className="pl-9"
            />
          </div>

          {canSwitchCategory ? (
            <div className="flex flex-wrap items-center gap-1.5">
              {CATEGORY_TABS.map((tab) => (
                <Button key={tab.key} type="button" size="sm" variant={category === tab.key ? 'default' : 'outline'} onClick={() => onCategoryChange(tab.key)}>
                  {tab.label}
                </Button>
              ))}
            </div>
          ) : (
            lockedDivisionLabel && <Badge variant="outline" className="self-start lg:self-auto">Pos Terkunci: {lockedDivisionLabel}</Badge>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="w-full sm:w-48">
            <Select value={statusFilter} onValueChange={onStatusChange}>
              <SelectTrigger>
                <div className="flex items-center gap-2 truncate">
                  <Filter className="h-3.5 w-3.5 text-muted-foreground shrink-0" strokeWidth={1.75} />
                  <SelectValue placeholder="Semua Status" />
                </div>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Semua Status</SelectItem>
                <SelectItem value="VERIFIED">Terverifikasi</SelectItem>
                <SelectItem value="REFUNDED">Direfund</SelectItem>
                <SelectItem value="REJECTED">Ditolak</SelectItem>
                <SelectItem value="PENDING_VERIFICATION">Menunggu Verifikasi</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="w-full sm:w-48">
            <Select value={archiveStatus} onValueChange={(v) => onArchiveStatusChange(v as ArchiveStatusFilter)}>
              <SelectTrigger><SelectValue placeholder="Status Arsip" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="ACTIVE">Aktif Saja</SelectItem>
                <SelectItem value="INACTIVE">Nonaktif Saja</SelectItem>
                <SelectItem value="ALL">Semua Data</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="w-full sm:w-48">
            <Select value={paymentMethod} onValueChange={onPaymentMethodChange}>
              <SelectTrigger><SelectValue placeholder="Semua Metode" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Semua Metode</SelectItem>
                <SelectItem value="BANK_TRANSFER">Transfer Bank</SelectItem>
                <SelectItem value="CASH">Tunai</SelectItem>
                <SelectItem value="QRIS">QRIS</SelectItem>
                <SelectItem value="DEBIT_CARD">Kartu Debit</SelectItem>
                <SelectItem value="CREDIT_CARD">Kartu Kredit</SelectItem>
                <SelectItem value="LEASING_DISBURSEMENT">Pencairan Leasing</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {canFilterShowroomSubType && (
            <div className="w-full sm:w-48">
              <Select value={showroomSubType} onValueChange={(v) => onShowroomSubTypeChange(v as ShowroomSubTypeFilter)}>
                <SelectTrigger><SelectValue placeholder="Semua Showroom" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">Semua Showroom</SelectItem>
                  <SelectItem value="PAYMENT">Payment Reguler</SelectItem>
                  <SelectItem value="TRADE_IN">Trade-In</SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}

          <Popover open={isDateOpen} onOpenChange={setIsDateOpen}>
            <PopoverTrigger asChild>
              <Button type="button" variant={startDate ? 'default' : 'outline'} size="sm">
                <CalendarDays className="h-4 w-4 mr-1.5" strokeWidth={1.75} />
                <span>{dateLabel}</span>
                {startDate && (
                  <span
                    role="button"
                    tabIndex={0}
                    onClick={(e) => { e.stopPropagation(); onDateRangeChange(undefined, undefined); }}
                    className="ml-1.5 p-0.5 rounded-lg hover:bg-stone-200/40"
                    aria-label="Hapus rentang tanggal"
                  >
                    <X className="h-3.5 w-3.5" strokeWidth={1.75} />
                  </span>
                )}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-[320px] p-3 rounded-xl border border-border bg-popover space-y-3" align="start">
              <div className="text-xs font-semibold text-foreground pb-2 border-b border-border">Pilih Periode Transaksi</div>
              <div className="grid grid-cols-4 gap-1.5">
                {datePresets.map((preset) => (
                  <Button key={preset.label} type="button" size="sm" variant="outline" onClick={() => { const [s, e] = preset.range(); onDateRangeChange(s, e); }}>
                    {preset.label}
                  </Button>
                ))}
              </div>
              <div className="space-y-2 pt-1">
                <div className="space-y-1">
                  <label className="text-xs font-medium text-muted-foreground block">Dari Tanggal</label>
                  <DatePicker value={startDate} onChange={(d) => onDateRangeChange(d, endDate)} placeholder="Pilih tanggal mulai..." className="w-full" />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium text-muted-foreground block">Sampai Tanggal (Opsional)</label>
                  <DatePicker value={endDate} onChange={(d) => onDateRangeChange(startDate, d)} placeholder="Pilih tanggal akhir..." className="w-full" minDate={startDate} />
                </div>
                {isDateInvalid && <p className="text-xs text-rose-600">Tanggal mulai tidak boleh melebihi tanggal akhir.</p>}
              </div>
              <Button type="button" size="sm" disabled={isDateInvalid} onClick={() => setIsDateOpen(false)} className="w-full">
                Terapkan Filter
              </Button>
            </PopoverContent>
          </Popover>
        </div>
      </CardContent>
    </Card>
  );
};
