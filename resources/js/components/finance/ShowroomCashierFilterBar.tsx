import React from 'react';
import { Filter, Search } from 'lucide-react';
import { Input } from '../ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../ui/select';

interface ShowroomCashierFilterBarProps {
  searchQuery: string;
  onSearchChange: (val: string) => void;
  statusFilter: string;
  onStatusChange: (val: string) => void;
}

export const ShowroomCashierFilterBar: React.FC<ShowroomCashierFilterBarProps> = ({
  searchQuery,
  onSearchChange,
  statusFilter,
  onStatusChange,
}) => {
  return (
    <div className="flex flex-wrap items-center gap-2.5 bg-card p-3.5 rounded-xl border border-border">
      <div className="relative w-full sm:w-72">
        <Search
          className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground"
          strokeWidth={1.75}
        />
        <Input
          placeholder="Cari no. SPK, pelanggan, plat, mobil..."
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          className="pl-9 h-9 text-xs rounded-lg bg-background border-border"
        />
      </div>

      <Select value={statusFilter} onValueChange={onStatusChange}>
        <SelectTrigger className="w-full sm:w-48 h-9 text-xs rounded-lg bg-background border-border">
          <div className="flex items-center gap-1.5 truncate">
            <Filter className="h-3.5 w-3.5 text-muted-foreground shrink-0" strokeWidth={1.75} />
            <SelectValue placeholder="Status Pembayaran" />
          </div>
        </SelectTrigger>
        <SelectContent className="rounded-lg">
          <SelectItem value="ALL">Semua Antrean</SelectItem>
          <SelectItem value="PENDING_VERIF">Butuh Verifikasi</SelectItem>
          <SelectItem value="OUTSTANDING">Piutang Aktif</SelectItem>
          <SelectItem value="PAID">Lunas</SelectItem>
          <SelectItem value="COMMISSION_ACCRUED">Komisi Siap Cair</SelectItem>
          <SelectItem value="DELIVERED">Diserahkan</SelectItem>
        </SelectContent>
      </Select>
    </div>
  );
};
