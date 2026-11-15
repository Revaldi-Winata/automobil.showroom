import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { sparePartsApi } from '../../../services/api';
import { useToast } from '../../../context/ToastContext';
import {
  SparePartStockHistoryItem,
  SparePartItem,
  AdjustStockPayload,
} from '../../../types/workshop';
import { Button } from '../../../components/ui/button';
import { Input } from '../../../components/ui/input';
import { Badge } from '../../../components/ui/badge';
import { Card, CardContent } from '../../../components/ui/card';
import { Label } from '../../../components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../../components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../../../components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '../../../components/ui/dialog';
import {
  ArrowUpRight,
  ArrowDownRight,
  Truck,
  RotateCcw,
} from 'lucide-react';

export const StockMovementsPage: React.FC = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [typeFilter, setTypeFilter] = useState<string>('ALL');
  const [selectedPartId, setSelectedPartId] = useState<string>('ALL');

  // Modal Penerimaan / Barang Masuk
  const [isRestockOpen, setIsRestockOpen] = useState(false);
  const [restockPartId, setRestockPartId] = useState<string>('');
  const [restockQty, setRestockQty] = useState<number>(10);
  const [restockNote, setRestockNote] = useState('');

  // Queries
  const { data: historiesRes, isLoading: isHistoriesLoading } = useQuery({
    queryKey: ['stock-movements-list', typeFilter, selectedPartId],
    queryFn: () =>
      sparePartsApi.getHistories({
        type: typeFilter === 'ALL' ? undefined : typeFilter,
        sparePartId: selectedPartId === 'ALL' ? undefined : Number(selectedPartId),
      }),
  });

  const { data: partsRes } = useQuery({
    queryKey: ['spare-parts-for-movements'],
    queryFn: () => sparePartsApi.getSpareParts(),
  });

  const historiesList: SparePartStockHistoryItem[] = Array.isArray(historiesRes?.data)
    ? historiesRes.data
    : [];
  const partsList: SparePartItem[] = Array.isArray(partsRes?.data) ? partsRes.data : [];

  const restockMutation = useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: AdjustStockPayload }) =>
      sparePartsApi.adjustStock(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['stock-movements-list'] });
      queryClient.invalidateQueries({ queryKey: ['spare-parts-inventory'] });
      queryClient.invalidateQueries({ queryKey: ['spare-parts-analytics'] });
      queryClient.invalidateQueries({ queryKey: ['spare-parts-low-stock-analytics'] });
      queryClient.invalidateQueries({ queryKey: ['spare-parts-for-dispensary'] });
      queryClient.invalidateQueries({ queryKey: ['spare-parts-for-movements'] });
      setIsRestockOpen(false);
      setRestockPartId('');
      setRestockQty(10);
      setRestockNote('');
      toast.success('Barang masuk sparepart berhasil dicatat.', 'Stok Diperbarui');
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Gagal mencatat barang masuk.', 'Gagal');
    },
  });

  const handleRestockSubmit = () => {
    if (!restockPartId) {
      toast.error('Pilih suku cadang yang diterima.', 'Form Belum Lengkap');
      return;
    }
    restockMutation.mutate({
      id: Number(restockPartId),
      payload: {
        type: 'RESTOCK',
        quantityDelta: Math.abs(restockQty),
        referenceNote: restockNote.trim() || 'Penerimaan barang dari supplier',
      },
    });
  };

  const getMutationBadge = (type: string) => {
    switch (type) {
      case 'RESTOCK':
        return (
          <Badge
            variant="outline"
            className="bg-emerald-50 text-emerald-700 border-emerald-200 text-[10px] font-semibold inline-flex items-center gap-1"
          >
            <ArrowDownRight className="w-3 h-3" />
            Barang Masuk
          </Badge>
        );
      case 'CONSUMPTION_WORK_ORDER':
        return (
          <Badge
            variant="outline"
            className="bg-amber-50 text-amber-800 border-amber-200 text-[10px] font-semibold inline-flex items-center gap-1"
          >
            <ArrowUpRight className="w-3 h-3" />
            Dipakai SPK
          </Badge>
        );
      case 'OTC_SALE':
        return (
          <Badge
            variant="outline"
            className="bg-blue-50 text-blue-700 border-blue-200 text-[10px] font-semibold inline-flex items-center gap-1"
          >
            <ArrowUpRight className="w-3 h-3" />
            Nota Penjualan
          </Badge>
        );
      case 'CORRECTION_MANUAL':
      default:
        return (
          <Badge
            variant="outline"
            className="bg-purple-50 text-purple-700 border-purple-200 text-[10px] font-semibold inline-flex items-center gap-1"
          >
            <RotateCcw className="w-3 h-3" />
            Koreksi Stok
          </Badge>
        );
    }
  };

  return (
    <div className="space-y-5 font-sans">
      {/* Header Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <h1 className="text-lg md:text-xl font-bold tracking-tight text-foreground">
            Mutasi & Barang Masuk
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5 max-w-2xl leading-relaxed">
            Riwayat pergerakan stok: barang masuk supplier, pemakaian SPK bengkel, pencatatan nota, dan koreksi stok.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            onClick={() => setIsRestockOpen(true)}
            size="sm"
            className="rounded-[10px] text-xs font-semibold h-8 bg-primary hover:bg-primary/90 text-primary-foreground shadow-xs"
          >
            <Truck className="w-3.5 h-3.5 mr-1.5" />
            Catat Barang Masuk
          </Button>
        </div>
      </div>

      {/* Filter Bar */}
      <Card className="rounded-[14px] border-border/80 shadow-xs">
        <CardContent className="p-2.5 flex flex-col sm:flex-row items-center justify-between gap-2.5">
          <div className="w-full sm:w-72">
            <Select value={selectedPartId} onValueChange={setSelectedPartId}>
              <SelectTrigger className="h-8 rounded-[8px] text-xs">
                <SelectValue placeholder="Semua Suku Cadang" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Semua Suku Cadang</SelectItem>
                {partsList.map((p) => (
                  <SelectItem key={p.id} value={String(p.id)}>
                    {p.part_number || p.partNumber} - {p.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-center gap-1 flex-wrap w-full sm:w-auto">
            {[
              { id: 'ALL', label: 'Semua' },
              { id: 'RESTOCK', label: 'Barang Masuk' },
              { id: 'CONSUMPTION_WORK_ORDER', label: 'Dipakai SPK' },
              { id: 'OTC_SALE', label: 'Nota Penjualan' },
              { id: 'CORRECTION_MANUAL', label: 'Koreksi Stok' },
            ].map((item) => (
              <Button
                key={item.id}
                variant={typeFilter === item.id ? 'secondary' : 'ghost'}
                size="sm"
                onClick={() => setTypeFilter(item.id)}
                className="h-7 px-2.5 rounded-[6px] text-xs font-medium"
              >
                {item.label}
              </Button>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Ledger Table */}
      <Card className="rounded-[14px] border-border/80 overflow-hidden shadow-xs">
        {isHistoriesLoading ? (
          <div className="py-12 text-center text-xs text-muted-foreground">
            Memuat riwayat mutasi stok...
          </div>
        ) : historiesList.length === 0 ? (
          <div className="py-12 text-center text-xs text-muted-foreground">
            Belum ada catatan mutasi stok yang sesuai filter.
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-36">Waktu</TableHead>
                <TableHead>Suku Cadang</TableHead>
                <TableHead className="w-36">Jenis Mutasi</TableHead>
                <TableHead className="text-center w-28">Perubahan</TableHead>
                <TableHead className="text-center w-28">Saldo Akhir</TableHead>
                <TableHead>Catatan</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {historiesList.map((hist) => {
                const delta = Number(hist.quantity_delta ?? hist.quantityDelta ?? 0);
                const balance = Number(hist.balance_after ?? hist.balanceAfter ?? 0);
                const isPositive = delta > 0;
                const part = hist.spare_part || hist.sparePart;
                const createdAt = hist.created_at || hist.createdAt;
                const refNote = hist.reference_note || hist.referenceNote || '-';
                const uom = part?.unit_of_measure || part?.unitOfMeasure || 'PCS';

                return (
                  <TableRow key={hist.id}>
                    <TableCell className="font-mono text-muted-foreground">
                      {createdAt
                        ? new Date(createdAt).toLocaleString('id-ID', {
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })
                        : '-'}
                    </TableCell>
                    <TableCell>
                      <div className="font-semibold text-foreground text-xs">
                        {part?.name || `Part #${hist.spare_part_id || hist.sparePartId}`}
                      </div>
                      <div className="text-[10px] font-mono text-muted-foreground">
                        {part?.part_number || part?.partNumber || '-'}
                      </div>
                    </TableCell>
                    <TableCell>{getMutationBadge(hist.type)}</TableCell>
                    <TableCell className="font-mono text-center font-bold">
                      <span className={isPositive ? 'text-emerald-600' : 'text-rose-600'}>
                        {isPositive ? `+${delta}` : delta} {uom}
                      </span>
                    </TableCell>
                    <TableCell className="font-mono text-center font-bold text-foreground">
                      {balance} {uom}
                    </TableCell>
                    <TableCell className="text-muted-foreground">{refNote}</TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </Card>

      {/* Modal Catat Barang Masuk */}
      <Dialog open={isRestockOpen} onOpenChange={setIsRestockOpen}>
        <DialogContent className="max-w-md max-h-[82vh] overflow-y-auto rounded-[14px] p-5 font-sans">
          <DialogHeader className="pb-2 border-b border-border/70 text-left">
            <DialogTitle className="text-base font-bold tracking-tight text-foreground">
              Catat Barang Masuk (Supplier)
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground mt-0.5">
              Tambahkan stok masuk dari pengiriman pemasok ke gudang.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 py-1 text-xs">
            <div>
              <Label className="text-xs font-semibold text-foreground block mb-1">
                Pilih Suku Cadang *
              </Label>
              <Select value={restockPartId} onValueChange={setRestockPartId}>
                <SelectTrigger className="h-8 rounded-[8px] text-xs">
                  <SelectValue placeholder="-- Pilih Suku Cadang --" />
                </SelectTrigger>
                <SelectContent>
                  {partsList.map((p) => {
                    const pNum = p.part_number || p.partNumber;
                    const qty = p.stock_quantity ?? p.stockQuantity ?? 0;
                    return (
                      <SelectItem key={p.id} value={String(p.id)}>
                        {p.name} ({pNum}) — Stok: {qty}
                      </SelectItem>
                    );
                  })}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label className="text-xs font-semibold text-foreground block mb-1">
                Jumlah Masuk *
              </Label>
              <Input
                type="number"
                min={1}
                value={restockQty}
                onChange={(e) => setRestockQty(Math.max(1, Number(e.target.value)))}
                className="rounded-[8px] font-mono h-8 text-xs font-bold"
              />
            </div>

            <div>
              <Label className="text-xs font-semibold text-foreground block mb-1">
                Nomor Surat Jalan / Catatan Supplier
              </Label>
              <Input
                placeholder="Contoh: DO-2026-8812 / PT Astra Otoparts"
                value={restockNote}
                onChange={(e) => setRestockNote(e.target.value)}
                className="rounded-[8px] h-8 text-xs"
              />
            </div>
          </div>

          <DialogFooter className="pt-2 border-t border-border/70 flex justify-end gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsRestockOpen(false)}
              className="rounded-[8px] text-xs h-8"
            >
              Batal
            </Button>
            <Button
              size="sm"
              disabled={!restockPartId || restockMutation.isPending}
              onClick={handleRestockSubmit}
              className="rounded-[8px] text-xs h-8 font-semibold bg-emerald-600 hover:bg-emerald-700 text-white"
            >
              {restockMutation.isPending ? 'Mencatat...' : 'Simpan Barang Masuk'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default StockMovementsPage;
