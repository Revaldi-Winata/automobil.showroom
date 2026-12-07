import React from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { BookingItem } from '../../types/sales';
import { formatCurrency, formatDate } from '../../utils/formatters';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '../ui/dropdown-menu';
import {
  Table,
  TableHeader,
  TableRow,
  TableHead,
  TableBody,
  TableCell,
} from '../ui/table';
import {
  Lock,
  Clock,
  ArrowRight,
  XCircle,
  Loader2,
  FolderOpen,
  Plus,
  MoreHorizontal,
} from 'lucide-react';

interface BookingTableProps {
  bookings: BookingItem[];
  isLoading: boolean;
  isFiltered: boolean;
  role: string | null;
  isCancelling: boolean;
  onCancelClick: (booking: BookingItem) => void;
  onConvertOrderClick: (booking: BookingItem) => void;
  onResetFilter: () => void;
  onCreateClick: () => void;
}

const getVehicleLabel = (v?: any): string => {
  if (!v) return '-';
  const brand = typeof v.brand === 'object' ? v.brand?.name : v.brand;
  const model = typeof v.model === 'object' ? v.model?.name : v.model;
  const variant = typeof v.variant === 'object' ? v.variant?.name : v.variant;
  const year = v.manufactureYear || v.year || '';
  return `${brand || ''} ${model || ''} ${variant || ''} ${year ? `(${year})` : ''}`.trim();
};

const getCountdownBadge = (expiresAt: string) => {
  const diffMs = new Date(expiresAt).getTime() - Date.now();
  if (diffMs <= 0) {
    return { label: 'Kedaluwarsa', variant: 'destructive' as const };
  }
  if (diffMs < 86_400_000) {
    return { label: '< 24 Jam', variant: 'destructive' as const };
  }
  const days = Math.floor(diffMs / 86_400_000);
  return { label: `${days} Hari Lagi`, variant: 'secondary' as const };
};

const getStatusBadgeConfig = (status: string) => {
  switch (status) {
    case 'CONFIRMED':
      return { label: 'Terkonfirmasi', variant: 'info' as const };
    case 'CONVERTED_TO_ORDER':
      return { label: 'Konversi SPK', variant: 'success' as const };
    case 'CANCELLED':
      return { label: 'Dibatalkan', variant: 'destructive' as const };
    case 'EXPIRED':
      return { label: 'Kedaluwarsa', variant: 'secondary' as const };
    case 'PENDING':
      return { label: 'Menunggu', variant: 'warning' as const };
    default:
      return { label: status, variant: 'outline' as const };
  }
};

export const BookingTable: React.FC<BookingTableProps> = ({
  bookings,
  isLoading,
  isFiltered,
  role,
  isCancelling,
  onCancelClick,
  onConvertOrderClick,
  onResetFilter,
  onCreateClick,
}) => {
  const { t, language } = useLanguage();

  if (isLoading) {
    return (
      <div className="py-10 space-y-4">
        <div className="flex items-center justify-center gap-2 text-xs text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin text-flush-orange-600" strokeWidth={1.75} />
          <span>{t('common.loading')}</span>
        </div>
        <div className="space-y-2.5">
          <div className="h-10 w-full rounded-lg bg-stone-100 animate-pulse" />
          <div className="h-10 w-full rounded-lg bg-stone-100 animate-pulse" />
          <div className="h-10 w-full rounded-lg bg-stone-100 animate-pulse" />
        </div>
      </div>
    );
  }

  if (bookings.length === 0) {
    return (
      <div className="py-12 text-center space-y-3">
        <div className="mx-auto h-12 w-12 rounded-full bg-flush-orange-50 border border-flush-orange-200 flex items-center justify-center text-flush-orange-600">
          <FolderOpen className="h-5 w-5" strokeWidth={1.75} />
        </div>
        <div className="space-y-1">
          <p className="text-sm font-semibold text-foreground">Belum ada data booking</p>
          <p className="text-xs text-muted-foreground">
            Ubah filter pencarian atau buat penguncian unit booking baru.
          </p>
        </div>
        <div className="pt-1 flex items-center justify-center gap-2">
          {isFiltered && (
            <Button variant="outline" size="sm" onClick={onResetFilter}>
              Reset Filter
            </Button>
          )}
          <Button size="sm" onClick={onCreateClick}>
            <Plus className="h-4 w-4 mr-1.5" strokeWidth={1.75} />
            Booking Baru
          </Button>
        </div>
      </div>
    );
  }

  return (
    <Table>
      <TableHeader>
        <TableRow className="h-12">
          <TableHead>{t('sales.colBookingNo')}</TableHead>
          <TableHead>{t('sales.colCustomer')}</TableHead>
          <TableHead>{t('sales.colVehicle')}</TableHead>
          <TableHead>{t('sales.colBookingFee')}</TableHead>
          <TableHead>{t('sales.colExpiry')}</TableHead>
          <TableHead>{t('sales.colStatus')}</TableHead>
          <TableHead className="text-right">{t('sales.colActions')}</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {bookings.map((b) => {
          const countdown = b.status === 'CONFIRMED' ? getCountdownBadge(b.expiresAt) : null;
          const statusConfig = getStatusBadgeConfig(b.status);
          const isConfirmed = b.status === 'CONFIRMED';

          return (
            <TableRow key={b.id} className="h-12">
              <TableCell>
                <span className="font-mono text-xs tabular-nums whitespace-nowrap font-semibold block text-foreground">
                  {b.bookingNumber}
                </span>
                <span className="text-xs text-muted-foreground tabular-nums">
                  {formatDate(b.bookingDate, language)}
                </span>
              </TableCell>
              <TableCell className="max-w-[200px]">
                <span className="font-medium text-foreground block truncate" title={b.customer?.fullName}>
                  {b.customer?.fullName || '-'}
                </span>
                <span className="text-xs text-muted-foreground font-mono tabular-nums">
                  {b.customer?.phone || '-'}
                </span>
              </TableCell>
              <TableCell className="max-w-[240px]">
                <span className="font-medium text-foreground block truncate mb-1" title={getVehicleLabel(b.vehicle)}>
                  {getVehicleLabel(b.vehicle)}
                </span>
                <Badge variant="warning">
                  <Lock className="h-3 w-3 mr-1" strokeWidth={1.75} />
                  Terkunci
                </Badge>
              </TableCell>
              <TableCell className="font-mono font-semibold text-xs tabular-nums whitespace-nowrap">
                {formatCurrency(b.bookingFee, language)}
              </TableCell>
              <TableCell>
                <span className="font-mono text-xs tabular-nums whitespace-nowrap block mb-1">
                  {formatDate(b.expiresAt, language)}
                </span>
                {countdown && (
                  <Badge variant={countdown.variant}>
                    <Clock className="h-3 w-3 mr-1" strokeWidth={1.75} />
                    {countdown.label}
                  </Badge>
                )}
              </TableCell>
              <TableCell>
                <Badge variant={statusConfig.variant}>{statusConfig.label}</Badge>
              </TableCell>
              <TableCell className="text-right">
                {isConfirmed ? (
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" aria-label="Menu aksi">
                        <MoreHorizontal className="h-4 w-4" strokeWidth={1.75} />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      {role !== 'CUSTOMER' && (
                        <DropdownMenuItem
                          className="flex items-center justify-between gap-4"
                          onClick={() => onConvertOrderClick(b)}
                        >
                          <span>Buat SPK</span>
                          <ArrowRight className="h-3.5 w-3.5 text-muted-foreground" strokeWidth={1.75} />
                        </DropdownMenuItem>
                      )}
                      <DropdownMenuItem
                        className="flex items-center justify-between gap-4 text-destructive"
                        disabled={isCancelling}
                        onClick={() => onCancelClick(b)}
                      >
                        <span>Batalkan Booking</span>
                        <XCircle className="h-3.5 w-3.5" strokeWidth={1.75} />
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                ) : (
                  <span className="text-xs text-muted-foreground">-</span>
                )}
              </TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
};
