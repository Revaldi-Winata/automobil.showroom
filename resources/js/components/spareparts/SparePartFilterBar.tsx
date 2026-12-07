import React from 'react';
import { SparePartCategoryItem } from '@/types/workshop';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Search, Plus, FolderPlus, Filter } from 'lucide-react';

interface SparePartFilterBarProps {
  search: string;
  onSearchChange: (val: string) => void;
  categoryId: string;
  onCategoryChange: (val: string) => void;
  status: string;
  onStatusChange: (val: string) => void;
  categories: SparePartCategoryItem[];
  onAddPart: () => void;
  onManageCategories: () => void;
}

export const SparePartFilterBar: React.FC<SparePartFilterBarProps> = ({
  search,
  onSearchChange,
  categoryId,
  onCategoryChange,
  status,
  onStatusChange,
  categories,
  onAddPart,
  onManageCategories,
}) => {
  return (
    <div className="flex flex-col gap-3 p-4">
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
        <div className="flex items-center gap-2 flex-1">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" strokeWidth={1.75} />
            <Input
              type="text"
              placeholder="Cari nomor part atau nama..."
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
              className="pl-9"
            />
          </div>

          <div className="w-48">
            <Select value={categoryId} onValueChange={onCategoryChange}>
              <SelectTrigger>
                <div className="flex items-center gap-1.5 truncate">
                  <Filter className="w-3.5 h-3.5 text-muted-foreground shrink-0" strokeWidth={1.75} />
                  <SelectValue placeholder="Semua Kategori" />
                </div>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Semua Kategori</SelectItem>
                {categories.map((c) => (
                  <SelectItem key={c.id} value={String(c.id)}>
                    {c.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={onManageCategories}
          >
            <FolderPlus className="w-3.5 h-3.5 mr-1.5" strokeWidth={1.75} />
            Kelola Kategori
          </Button>
          <Button
            size="sm"
            onClick={onAddPart}
          >
            <Plus className="w-3.5 h-3.5 mr-1.5" strokeWidth={1.75} />
            Tambah Suku Cadang
          </Button>
        </div>
      </div>

      <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
        {[
          { id: 'ALL', label: 'Semua Stok' },
          { id: 'IN_STOCK', label: 'Stok Aman' },
          { id: 'LOW_STOCK', label: 'Stok Menipis' },
          { id: 'OUT_OF_STOCK', label: 'Stok Habis' },
        ].map((tab) => (
          <Button
            key={tab.id}
            variant={status === tab.id ? 'secondary' : 'ghost'}
            size="sm"
            onClick={() => onStatusChange(tab.id)}
          >
            {tab.label}
          </Button>
        ))}
      </div>
    </div>
  );
};
