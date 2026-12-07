import React from 'react';
import { SparePartItem } from '@/types/workshop';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Truck, SlidersHorizontal } from 'lucide-react';

interface StockMovementsFilterBarProps {
  selectedPartId: string;
  onPartChange: (val: string) => void;
  typeFilter: string;
  onTypeChange: (val: string) => void;
  parts: SparePartItem[];
  onRestock: () => void;
  onOpname: () => void;
}

export const StockMovementsFilterBar: React.FC<StockMovementsFilterBarProps> = ({
  selectedPartId,
  onPartChange,
  typeFilter,
  onTypeChange,
  parts,
  onRestock,
  onOpname,
}) => {
  return (
    <div className="flex flex-col gap-3 p-4">
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
        <div className="w-full sm:w-72">
          <Select value={selectedPartId} onValueChange={onPartChange}>
            <SelectTrigger>
              <SelectValue placeholder="Semua Suku Cadang" />
            </SelectTrigger>
            <SelectContent className="max-h-60">
              <SelectItem value="ALL">Semua Suku Cadang</SelectItem>
              {parts.map((p) => (
                <SelectItem key={p.id} value={String(p.id)}>
                  {p.part_number || p.partNumber} - {p.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={onOpname}
          >
            <SlidersHorizontal className="w-3.5 h-3.5 mr-1.5" strokeWidth={1.75} />
            Koreksi Fisik (Opname)
          </Button>
          <Button
            size="sm"
            onClick={onRestock}
          >
            <Truck className="w-3.5 h-3.5 mr-1.5" strokeWidth={1.75} />
            Penerimaan Barang Masuk
          </Button>
        </div>
      </div>

      <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
        {[
          { id: 'ALL', label: 'Semua Mutasi' },
          { id: 'RESTOCK', label: 'Barang Masuk' },
          { id: 'CONSUMPTION_WORK_ORDER', label: 'Dipakai SPK' },
          { id: 'OTC_SALE', label: 'Nota Penjualan' },
          { id: 'CORRECTION_MANUAL', label: 'Koreksi Stok' },
        ].map((item) => (
          <Button
            key={item.id}
            variant={typeFilter === item.id ? 'secondary' : 'ghost'}
            size="sm"
            onClick={() => onTypeChange(item.id)}
          >
            {item.label}
          </Button>
        ))}
      </div>
    </div>
  );
};
