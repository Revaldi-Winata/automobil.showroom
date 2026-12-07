import React from 'react';
import { Filter, RotateCcw, Search } from 'lucide-react';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../ui/select';

interface TradeInFilterBarProps {
  searchQuery: string;
  onSearchChange: (val: string) => void;
  statusFilter: string;
  onStatusChange: (val: string) => void;
  hasActiveFilter: boolean;
  onResetFilter: () => void;
}

export const TradeInFilterBar: React.FC<TradeInFilterBarProps> = ({
  searchQuery,
  onSearchChange,
  statusFilter,
  onStatusChange,
  hasActiveFilter,
  onResetFilter,
}) => {
  return (
    <div className="flex flex-wrap items-center gap-2.5 bg-card p-3.5 rounded-xl border border-border">
      <div className="relative w-full sm:w-80">
        <Search
          className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground"
          strokeWidth={1.75}
        />
        <Input
          placeholder="Cari merek, model, plat nomor, no. SPK, pelanggan..."
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          className="pl-9 h-9 text-xs rounded-lg bg-background border-border"
        />
      </div>

      <Select value={statusFilter} onValueChange={onStatusChange}>
        <SelectTrigger className="w-full sm:w-52 h-9 text-xs rounded-lg bg-background border-border">
          <div className="flex items-center gap-1.5 truncate">
            <Filter className="h-3.5 w-3.5 text-muted-foreground shrink-0" strokeWidth={1.75} />
            <SelectValue placeholder="Status Trade-In" />
          </div>
        </SelectTrigger>
        <SelectContent className="rounded-lg">
          <SelectItem value="ALL">Semua Status</SelectItem>
          <SelectItem value="PENDING_INSPECTION">Menunggu Inspeksi</SelectItem>
          <SelectItem value="APPRAISED">Sudah Ditaksir</SelectItem>
          <SelectItem value="ACCEPTED">Disetujui</SelectItem>
          <SelectItem value="REJECTED">Ditolak</SelectItem>
        </SelectContent>
      </Select>

      {hasActiveFilter && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onResetFilter}
          className="h-9 rounded-lg text-xs gap-1.5"
        >
          <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} />
          <span>Reset Filter</span>
        </Button>
      )}
    </div>
  );
};
