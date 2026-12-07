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

interface FinancingFilterBarProps {
  searchQuery: string;
  onSearchChange: (val: string) => void;
  statusFilter: string;
  onStatusChange: (val: string) => void;
  hasActiveFilter: boolean;
  onResetFilter: () => void;
}

export const FinancingFilterBar: React.FC<FinancingFilterBarProps> = ({
  searchQuery,
  onSearchChange,
  statusFilter,
  onStatusChange,
  hasActiveFilter,
  onResetFilter,
}) => {
  return (
    <div className="flex flex-wrap items-center gap-2.5 bg-card p-3.5 rounded-xl border border-border">
      <div className="relative flex-1 min-w-[240px]">
        <Search
          className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground"
          strokeWidth={1.75}
        />
        <Input
          type="text"
          placeholder="Cari lembaga leasing, no. SPK, pelanggan, catatan PO..."
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          className="pl-9"
        />
      </div>

      <Select value={statusFilter} onValueChange={onStatusChange}>
        <SelectTrigger className="w-full sm:w-56">
          <div className="flex items-center gap-1.5 truncate">
            <Filter className="h-3.5 w-3.5 text-muted-foreground shrink-0" strokeWidth={1.75} />
            <SelectValue placeholder="Pilih Status Leasing" />
          </div>
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="ALL">Semua Status</SelectItem>
          <SelectItem value="SUBMITTED">Diajukan</SelectItem>
          <SelectItem value="SURVEY_IN_PROGRESS">Survei</SelectItem>
          <SelectItem value="APPROVED">Disetujui</SelectItem>
          <SelectItem value="DISBURSED">Dana Cair</SelectItem>
          <SelectItem value="REJECTED">Ditolak</SelectItem>
        </SelectContent>
      </Select>

      {hasActiveFilter && (
        <Button type="button" variant="outline" size="sm" onClick={onResetFilter}>
          <RotateCcw className="h-3.5 w-3.5 mr-1.5" strokeWidth={1.75} />
          Reset Filter
        </Button>
      )}
    </div>
  );
};
