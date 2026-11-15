import React, { useState, useMemo } from 'react';
import { Popover, PopoverContent, PopoverTrigger } from '../ui/popover';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Badge } from '../ui/badge';
import { Search, ChevronsUpDown, Check, AlertCircle, Package } from 'lucide-react';
import { SparePartItem } from '../../types/workshop';

interface SparePartSearchSelectProps {
  parts: SparePartItem[];
  value: string;
  onChange: (val: string) => void;
  disabled?: boolean;
}

export const SparePartSearchSelect: React.FC<SparePartSearchSelectProps> = ({
  parts,
  value,
  onChange,
  disabled = false,
}) => {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');

  const selectedPart = useMemo(() => {
    if (!value) return null;
    return parts.find((p) => String(p.id) === String(value));
  }, [parts, value]);

  const filteredParts = useMemo(() => {
    const q = search.toLowerCase().trim();
    if (!q) return parts;
    return parts.filter((p) => {
      const name = (p.name || '').toLowerCase();
      const code = (p.part_number || p.partNumber || '').toLowerCase();
      const categoryName = typeof p.category === 'object' && p.category?.name
        ? p.category.name.toLowerCase()
        : String(p.category || '').toLowerCase();
      return name.includes(q) || code.includes(q) || categoryName.includes(q);
    });
  }, [parts, search]);

  const formatRupiah = (val?: number | string | null) =>
    `Rp ${(Number(val) || 0).toLocaleString('id-ID')}`;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          role="combobox"
          aria-expanded={open}
          disabled={disabled}
          className="w-full h-9 justify-between rounded-lg border-zinc-200/80 bg-white px-3 text-xs font-normal text-zinc-900 hover:bg-zinc-50 shadow-xs focus:ring-1 focus:ring-zinc-900"
        >
          {selectedPart ? (
            <div className="flex items-center gap-2 truncate">
              <Package className="h-3.5 w-3.5 text-zinc-500 shrink-0" />
              <span className="font-semibold text-zinc-900 truncate">{selectedPart.name}</span>
              <span className="font-mono text-[11px] text-zinc-500">
                ({selectedPart.part_number || selectedPart.partNumber})
              </span>
              <span className="font-mono font-bold text-zinc-800 text-[11px]">
                {formatRupiah(selectedPart.unit_price ?? selectedPart.unitPrice)}
              </span>
            </div>
          ) : (
            <span className="text-zinc-400">Cari & pilih suku cadang (Nama, Kode Part)...</span>
          )}
          <ChevronsUpDown className="ml-2 h-3.5 w-3.5 shrink-0 text-zinc-400" />
        </Button>
      </PopoverTrigger>

      <PopoverContent
        align="start"
        className="w-[calc(100vw-2rem)] sm:w-[460px] p-2 rounded-[12px] bg-white border border-zinc-200/80 shadow-lg text-xs"
      >
        {/* Input Pencarian */}
        <div className="relative mb-2">
          <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-zinc-400" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Ketik nama part, part number, atau kategori..."
            className="pl-8 h-8 text-xs rounded-md border-zinc-200/80 bg-zinc-50/50 focus:bg-white"
            autoFocus
          />
        </div>

        {/* Daftar Suku Cadang Terstruktur */}
        <div className="max-h-[260px] overflow-y-auto space-y-1 pr-1">
          {filteredParts.length === 0 ? (
            <div className="p-4 text-center text-zinc-500 text-xs">
              Tidak ditemukan suku cadang dengan kata kunci &quot;{search}&quot;.
            </div>
          ) : (
            filteredParts.map((p) => {
              const isSelected = String(p.id) === String(value);
              const stock = Number(p.stock_quantity ?? p.stockQuantity ?? 0);
              const minStock = Number(p.min_stock_threshold ?? p.minStockThreshold ?? 5);
              const price = Number(p.unit_price ?? p.unitPrice ?? 0);
              const uom = p.unit_of_measure || p.unitOfMeasure || 'PCS';
              const isOutOfStock = stock <= 0;
              const isLowStock = !isOutOfStock && stock <= minStock;
              const categoryLabel = typeof p.category === 'object' && p.category?.name
                ? p.category.name
                : String(p.category || '');

              return (
                <div
                  key={p.id}
                  onClick={() => {
                    if (isOutOfStock) return;
                    onChange(String(p.id));
                    setOpen(false);
                    setSearch('');
                  }}
                  className={`flex items-center justify-between p-2 rounded-md transition-colors cursor-pointer border ${
                    isSelected
                      ? 'bg-zinc-100 border-zinc-300 font-medium'
                      : isOutOfStock
                      ? 'opacity-40 cursor-not-allowed bg-zinc-50/50 border-transparent'
                      : 'hover:bg-zinc-50 border-transparent hover:border-zinc-200/80'
                  }`}
                >
                  <div className="flex items-start gap-2 min-w-0 flex-1">
                    <div className="mt-0.5 shrink-0">
                      {isSelected ? (
                        <Check className="h-4 w-4 text-zinc-900" />
                      ) : (
                        <div className="h-4 w-4 rounded-full border border-zinc-200 shrink-0" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-semibold text-zinc-900 truncate">{p.name}</span>
                        {categoryLabel && (
                          <span className="text-[10px] uppercase tracking-wider text-zinc-400 bg-zinc-100 px-1 rounded">
                            {categoryLabel}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2 mt-0.5 text-[11px] text-zinc-500 font-mono select-text">
                        <span>PN: {p.part_number || p.partNumber || '-'}</span>
                        <span>&bull;</span>
                        <span className="font-bold text-zinc-900">{formatRupiah(price)}</span>
                        <span>/ {uom}</span>
                      </div>
                    </div>
                  </div>

                  {/* Stock Badge */}
                  <div className="shrink-0 text-right ml-2">
                    {isOutOfStock ? (
                      <Badge variant="outline" className="bg-rose-50 text-rose-700 border-rose-200 text-[10px] select-text">
                        Habis (0)
                      </Badge>
                    ) : isLowStock ? (
                      <Badge variant="outline" className="bg-amber-50 text-amber-700 border-amber-200 text-[10px] select-text">
                        Sisa {stock} {uom}
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="bg-emerald-50 text-emerald-700 border-emerald-200 text-[10px] select-text">
                        Stok {stock} {uom}
                      </Badge>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
};
