import React, { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { sparePartsApi } from '../../services/api';
import { SparePartItem } from '../../types/workshop';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '../ui/dialog';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Badge } from '../ui/badge';
import {
  Search,
  Check,
  Plus,
  Minus,
  PackageCheck,
  AlertCircle,
  Sparkles,
  Wrench,
  CheckSquare,
  Square,
} from 'lucide-react';

interface SelectedPartEntry {
  spare_part_id: number;
  part: SparePartItem;
  quantity: number;
}

interface SparePartsCheckboxPickerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (selectedParts: Array<{ spare_part_id: number; quantity: number }>) => void;
  initialParts?: Array<{ spare_part_id: number; quantity: number }>;
}

export const SparePartsCheckboxPickerModal: React.FC<SparePartsCheckboxPickerModalProps> = ({
  isOpen,
  onClose,
  onConfirm,
  initialParts = [],
}) => {
  const [search, setSearch] = useState('');
  const [selectedMap, setSelectedMap] = useState<Record<number, number>>({});

  // Query spare parts inventory
  const { data: partsRes, isLoading } = useQuery({
    queryKey: ['spare-parts-for-picker'],
    queryFn: () => sparePartsApi.getSpareParts({ limit: 100 }),
    enabled: isOpen,
  });

  const spareParts: SparePartItem[] = partsRes?.data || [];

  // Initialize selectedMap on open
  React.useEffect(() => {
    if (isOpen) {
      const initialMap: Record<number, number> = {};
      initialParts.forEach((p) => {
        initialMap[p.spare_part_id] = p.quantity;
      });
      setSelectedMap(initialMap);
    }
  }, [isOpen, initialParts]);

  // Common quick service items (fast moving parts typically needed in workshop periodic services)
  const commonKeywords = ['busi', 'oli', 'filter', 'cleaner', 'rem', 'pad', 'flush', 'radiator'];

  const filteredParts = useMemo(() => {
    if (!search.trim()) return spareParts;
    const q = search.toLowerCase();
    return spareParts.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.partNumber.toLowerCase().includes(q) ||
        p.category?.name?.toLowerCase().includes(q)
    );
  }, [spareParts, search]);

  const togglePart = (partId: number) => {
    setSelectedMap((prev) => {
      const next = { ...prev };
      if (next[partId]) {
        delete next[partId];
      } else {
        next[partId] = 1;
      }
      return next;
    });
  };

  const updateQuantity = (partId: number, delta: number) => {
    setSelectedMap((prev) => {
      const current = prev[partId] || 1;
      const nextQty = Math.max(1, current + delta);
      return { ...prev, [partId]: nextQty };
    });
  };

  const selectedCount = Object.keys(selectedMap).length;

  const totalCalculated = useMemo(() => {
    let sum = 0;
    Object.entries(selectedMap).forEach(([idStr, qty]) => {
      const part = spareParts.find((p) => p.id === Number(idStr));
      if (part) {
        sum += part.unitPrice * qty;
      }
    });
    return sum;
  }, [selectedMap, spareParts]);

  const handleApply = () => {
    const payload = Object.entries(selectedMap).map(([idStr, qty]) => ({
      spare_part_id: Number(idStr),
      quantity: qty,
    }));
    onConfirm(payload);
    onClose();
  };

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0,
    }).format(val || 0);
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-3xl rounded-[18px] p-6 max-h-[90vh] flex flex-col font-sans">
        <DialogHeader className="pb-3 border-b border-border/70">
          <div className="flex items-center gap-2 text-primary">
            <CheckSquare className="w-5 h-5 text-primary" />
            <DialogTitle className="text-lg font-bold tracking-tight">
              Pilih Suku Cadang Servis (Centang Cepat)
            </DialogTitle>
          </div>
          <DialogDescription className="text-xs text-muted-foreground mt-1">
            Centang komponen suku cadang dan bahan yang dibutuhkan dari tim suku cadang gudang AutoMobil. Kuota stok akan dicek otomatis.
          </DialogDescription>
        </DialogHeader>

        {/* Search Bar & Quick Helpers */}
        <div className="py-2 space-y-2">
          <div className="relative">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama suku cadang, part number (cth: Busi Iridium, Filter Oli, Cleaner)..."
              className="pl-9 rounded-[10px] text-xs h-9"
            />
          </div>

          {/* Quick Filter Tags */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-[11px] text-muted-foreground">
            <span className="font-semibold text-foreground flex items-center gap-1 shrink-0">
              <Sparkles className="w-3 h-3 text-amber-500" /> Cepat:
            </span>
            {['Semua', 'Busi', 'Oli', 'Filter Oli', 'Filter Udara', 'Brake Cleaner', 'Minyak Rem'].map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => setSearch(tag === 'Semua' ? '' : tag)}
                className={`px-2 py-0.5 rounded-full border text-[11px] transition-colors shrink-0 ${
                  (tag === 'Semua' && !search) || search.toLowerCase() === tag.toLowerCase()
                    ? 'bg-primary/10 border-primary text-primary font-semibold'
                    : 'border-border/80 hover:bg-muted text-muted-foreground'
                }`}
              >
                {tag}
              </button>
            ))}
          </div>
        </div>

        {/* Scrollable Parts Checkbox List */}
        <div className="flex-1 overflow-y-auto min-h-[300px] max-h-[420px] divide-y divide-border/60 border border-border/80 rounded-[12px] bg-muted/10">
          {isLoading ? (
            <div className="p-8 text-center text-xs text-muted-foreground">
              Memuat katalog suku cadang gudang...
            </div>
          ) : filteredParts.length === 0 ? (
            <div className="p-8 text-center text-xs text-muted-foreground">
              Tidak ada suku cadang yang cocok dengan pencarian &ldquo;{search}&rdquo;.
            </div>
          ) : (
            filteredParts.map((part) => {
              const isChecked = !!selectedMap[part.id];
              const qty = selectedMap[part.id] || 1;
              const isOutOfStock = part.stockQuantity <= 0;

              return (
                <div
                  key={part.id}
                  className={`p-3 flex items-center justify-between gap-3 transition-colors ${
                    isChecked ? 'bg-primary/5' : 'hover:bg-muted/40'
                  } ${isOutOfStock ? 'opacity-50' : ''}`}
                >
                  {/* Left: Checkbox & Name */}
                  <div
                    onClick={() => !isOutOfStock && togglePart(part.id)}
                    className="flex items-start gap-3 flex-1 cursor-pointer select-none"
                  >
                    <div className="mt-0.5">
                      {isChecked ? (
                        <div className="w-4 h-4 rounded bg-primary text-primary-foreground flex items-center justify-center">
                          <Check className="w-3 h-3 stroke-[3]" />
                        </div>
                      ) : (
                        <div className="w-4 h-4 rounded border border-neutral-400 bg-background" />
                      )}
                    </div>
                    <div>
                      <div className="text-xs font-semibold text-foreground flex items-center gap-2">
                        {part.name}
                        {part.category?.name && (
                          <span className="text-[10px] font-normal text-muted-foreground px-1.5 py-0.2 rounded bg-muted">
                            {part.category.name}
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-muted-foreground mt-0.5 font-mono">
                        PN: {part.partNumber} • {formatCurrency(part.unitPrice)} / {part.unitOfMeasure}
                      </div>
                    </div>
                  </div>

                  {/* Right: Stock Badge & Quantity Stepper */}
                  <div className="flex items-center gap-3">
                    <Badge
                      variant="outline"
                      className={`text-[10px] font-medium ${
                        isOutOfStock
                          ? 'border-destructive text-destructive'
                          : part.stockQuantity <= part.minStockThreshold
                          ? 'border-amber-500 text-amber-600'
                          : 'border-muted-foreground/30 text-muted-foreground'
                      }`}
                    >
                      Stok: {part.stockQuantity} {part.unitOfMeasure}
                    </Badge>

                    {isChecked && (
                      <div className="flex items-center border border-border rounded-[8px] bg-background p-0.5 shadow-sm">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => updateQuantity(part.id, -1)}
                          className="h-6 w-6 rounded-[6px] text-muted-foreground hover:text-foreground"
                        >
                          <Minus className="h-3 w-3" />
                        </Button>
                        <span className="w-7 text-center font-bold text-xs font-mono">
                          {qty}
                        </span>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => updateQuantity(part.id, 1)}
                          disabled={qty >= part.stockQuantity}
                          className="h-6 w-6 rounded-[6px] text-muted-foreground hover:text-foreground"
                        >
                          <Plus className="h-3 w-3" />
                        </Button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer Summary & Action */}
        <div className="pt-3 mt-1 border-t border-border/70 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-3">
            <span className="font-medium text-muted-foreground">
              Dipilih: <strong className="text-foreground">{selectedCount} komponen</strong>
            </span>
            <span className="text-muted-foreground">•</span>
            <span className="font-medium text-muted-foreground">
              Estimasi Biaya Part: <strong className="text-primary font-bold">{formatCurrency(totalCalculated)}</strong>
            </span>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onClose}
              className="rounded-[10px] text-xs h-9 flex-1 sm:flex-none"
            >
              Batal
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={handleApply}
              className="rounded-[12px] text-xs font-semibold h-9 bg-primary hover:bg-primary/90 text-primary-foreground shadow flex-1 sm:flex-none"
            >
              <PackageCheck className="w-4 h-4 mr-1.5" />
              Terapkan {selectedCount} Suku Cadang
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default SparePartsCheckboxPickerModal;

