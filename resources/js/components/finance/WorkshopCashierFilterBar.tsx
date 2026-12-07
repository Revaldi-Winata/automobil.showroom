import React from 'react';
import { RotateCcw, Search } from 'lucide-react';
import { Button } from '../ui/button';
import { Input } from '../ui/input';

interface WorkshopCashierFilterBarProps {
  search: string;
  onSearchChange: (val: string) => void;
  hasActiveFilter: boolean;
  onResetFilter: () => void;
}

export const WorkshopCashierFilterBar: React.FC<WorkshopCashierFilterBarProps> = ({
  search,
  onSearchChange,
  hasActiveFilter,
  onResetFilter,
}) => {
  return (
    <div className="p-3 rounded-xl bg-card border border-border flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
      <div className="relative flex-1">
        <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" strokeWidth={1.75} />
        <Input
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Cari No. Pembayaran, No. SPK, No. Faktur, Plat Nomor, atau Nama Pelanggan..."
          className="pl-9"
        />
      </div>

      {hasActiveFilter && (
        <Button type="button" variant="outline" size="sm" onClick={onResetFilter} className="shrink-0">
          <RotateCcw className="h-4 w-4 mr-1.5" strokeWidth={1.75} />
          Reset Filter
        </Button>
      )}
    </div>
  );
};
