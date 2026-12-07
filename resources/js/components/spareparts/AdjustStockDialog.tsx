import React, { useState, useEffect, useRef } from 'react';
import { SparePartItem } from '@/types/workshop';
import { sparePartsApi } from '@/services/api';
import { useToast } from '@/context/ToastContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { NumericInput } from '@/components/ui/numeric-input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { AlertCircle, Camera, FileText, Loader2, Minus, Plus, SlidersHorizontal, Truck, Upload, X } from 'lucide-react';

interface AdjustStockDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  part: SparePartItem | null;
  availableParts?: SparePartItem[];
  defaultType?: 'RESTOCK' | 'CORRECTION_MANUAL';
  onSuccess: () => void;
}

export const AdjustStockDialog: React.FC<AdjustStockDialogProps> = ({
  open,
  onOpenChange,
  part,
  availableParts = [],
  defaultType = 'RESTOCK',
  onSuccess,
}) => {
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedPartId, setSelectedPartId] = useState<string>('');
  const [type, setType] = useState<'RESTOCK' | 'CORRECTION_MANUAL'>('RESTOCK');
  const [direction, setDirection] = useState<'ADD' | 'SUBTRACT'>('ADD');
  const [qtyValue, setQtyValue] = useState<number>(1);
  const [referenceNote, setReferenceNote] = useState('');
  const [photoFiles, setPhotoFiles] = useState<File[]>([]);
  const [docFile, setDocFile] = useState<File | null>(null);
  const photoInputRef = useRef<HTMLInputElement>(null);
  const docInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (part) setSelectedPartId(String(part.id));
    else if (availableParts.length > 0) setSelectedPartId(String(availableParts[0].id));
    setType(defaultType);
    setDirection(defaultType === 'RESTOCK' ? 'ADD' : 'SUBTRACT');
    setQtyValue(1);
    setReferenceNote('');
    setPhotoFiles([]);
    setDocFile(null);
  }, [part, availableParts, defaultType, open]);

  const activePart = part || availableParts.find((p) => String(p.id) === selectedPartId) || null;
  const currentStock = Number(activePart?.stockQuantity ?? activePart?.stock_quantity ?? 0);
  const delta = type === 'RESTOCK' || direction === 'ADD' ? Math.abs(qtyValue || 0) : -Math.abs(qtyValue || 0);
  const newStock = currentStock + delta;
  const isNegativeError = newStock < 0;

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length > 0) setPhotoFiles((prev) => [...prev, ...files]);
    e.target.value = '';
  };

  const handleDocChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.type.startsWith('image/')) {
      toast.error('File gambar tidak diperbolehkan. Unggah dokumen resmi (PDF, Excel, Word, dll).', 'Format Ditolak');
      e.target.value = '';
      return;
    }
    setDocFile(file);
    e.target.value = '';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activePart) return toast.error('Pilih suku cadang terlebih dahulu.', 'Form Belum Lengkap');
    if (qtyValue <= 0) return toast.error('Jumlah kuantitas harus lebih besar dari 0.', 'Input Tidak Valid');
    if (isNegativeError) return toast.error('Koreksi stok tidak dapat membuat saldo menjadi negatif.', 'Gagal');

    setIsSubmitting(true);
    try {
      const baseNote = referenceNote.trim() || (type === 'RESTOCK' ? 'Penerimaan barang dari supplier' : 'Koreksi stok fisik gudang');
      const attachmentNote = type === 'RESTOCK' && docFile
        ? ` [Dokumen: ${docFile.name}]`
        : type === 'CORRECTION_MANUAL' && photoFiles.length > 0
        ? ` [Bukti Foto: ${photoFiles.length} file]`
        : '';

      await sparePartsApi.adjustStock(activePart.id, {
        type,
        quantityDelta: delta,
        referenceNote: `${baseNote}${attachmentNote}`,
      });
      toast.success(type === 'RESTOCK' ? 'Barang masuk berhasil dicatat.' : 'Koreksi stok opname berhasil.', 'Stok Diperbarui');
      onOpenChange(false);
      onSuccess();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Gagal menyesuaikan stok.', 'Gagal');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-base font-bold flex items-center gap-2">
            {type === 'RESTOCK' ? <Truck className="w-4 h-4 text-primary" /> : <SlidersHorizontal className="w-4 h-4 text-primary" />}
            <span>{type === 'RESTOCK' ? 'Penerimaan Barang Masuk (Restock)' : 'Sesuaikan Stok (Stock Opname)'}</span>
          </DialogTitle>
          <DialogDescription className="text-xs">
            {type === 'RESTOCK' ? 'Catat barang masuk supplier untuk menambah saldo.' : 'Sesuaikan saldo sistem dengan jumlah fisik aktual di rak.'}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-3.5 py-1">
          {!part ? (
            <div className="space-y-1">
              <Label className="text-xs">Pilih Suku Cadang *</Label>
              <Select value={selectedPartId} onValueChange={setSelectedPartId} disabled={isSubmitting}>
                <SelectTrigger><SelectValue placeholder="Pilih suku cadang..." /></SelectTrigger>
                <SelectContent className="max-h-60">
                  {availableParts.map((p) => (
                    <SelectItem key={p.id} value={String(p.id)}>
                      {p.partNumber || p.part_number} - {p.name} (Stok: {p.stockQuantity ?? p.stock_quantity ?? 0})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          ) : (
            <div className="p-2.5 rounded-md bg-muted/40 border border-border/80 flex items-center justify-between text-xs">
              <div>
                <span className="font-mono font-bold text-foreground">{activePart?.partNumber || activePart?.part_number}</span>
                <p className="text-muted-foreground">{activePart?.name}</p>
              </div>
              <div className="text-right">
                <span className="text-muted-foreground text-[11px] block">Saldo Saat Ini</span>
                <span className="font-mono font-bold text-sm text-foreground">{currentStock}</span>
              </div>
            </div>
          )}

          {type === 'CORRECTION_MANUAL' && (
            <div className="space-y-1">
              <Label className="text-xs">Arah Koreksi Fisik</Label>
              <div className="grid grid-cols-2 gap-2">
                <Button type="button" variant={direction === 'ADD' ? 'secondary' : 'outline'} size="sm" onClick={() => setDirection('ADD')} className="h-8 text-xs font-semibold">
                  <Plus className="w-3.5 h-3.5 mr-1" /> Penambahan
                </Button>
                <Button type="button" variant={direction === 'SUBTRACT' ? 'secondary' : 'outline'} size="sm" onClick={() => setDirection('SUBTRACT')} className="h-8 text-xs font-semibold">
                  <Minus className="w-3.5 h-3.5 mr-1" /> Pengurangan
                </Button>
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3 items-end">
            <div className="space-y-1">
              <Label className="text-xs">Jumlah Unit *</Label>
              <NumericInput
                value={qtyValue}
                onValueChange={(val) => setQtyValue(val === '' ? 0 : Math.max(1, parseInt(val, 10) || 0))}
                disabled={isSubmitting}
                required
              />
            </div>
            <div className="p-2 rounded-lg border border-border/70 bg-card text-center">
              <span className="text-[10px] text-muted-foreground block">Estimasi Saldo Baru</span>
              <span className={`font-mono text-sm font-bold ${isNegativeError ? 'text-destructive' : 'text-foreground'}`}>{newStock}</span>
            </div>
          </div>

          {isNegativeError && (
            <div className="p-2 rounded-md bg-destructive/10 border border-destructive/20 flex items-center gap-2 text-xs text-destructive">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>Koreksi stok tidak dapat membuat saldo menjadi negatif.</span>
            </div>
          )}

          {type === 'RESTOCK' ? (
            <>
              <div className="space-y-1">
                <Label className="text-xs">Nomor Surat Jalan / Faktur / Supplier</Label>
                <Input placeholder="Contoh: SJ-2026-88912 PT Astra" value={referenceNote} onChange={(e) => setReferenceNote(e.target.value)} className="h-8 text-xs" disabled={isSubmitting} />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Dokumen Surat Resmi Elektronik (PDF, Excel, Word)</Label>
                <input ref={docInputRef} type="file" accept=".pdf,.doc,.docx,.xls,.xlsx,.csv,.txt,.odt,.ods" onChange={handleDocChange} className="hidden" />
                <div className="flex items-center gap-2">
                  <Button type="button" variant="outline" size="sm" onClick={() => docInputRef.current?.click()} disabled={isSubmitting}>
                    Pilih Dokumen
                  </Button>
                  {docFile && (
                    <div className="flex items-center gap-1.5 px-2 py-1 rounded-lg bg-muted/50 border border-border text-xs truncate max-w-[220px]">
                      <FileText className="w-3.5 h-3.5 text-primary shrink-0" />
                      <span className="truncate">{docFile.name}</span>
                      <button type="button" onClick={() => setDocFile(null)} className="text-muted-foreground hover:text-destructive"><X className="w-3 h-3" /></button>
                    </div>
                  )}
                </div>
              </div>
            </>
          ) : (
            <>
              <div className="space-y-1">
                <Label className="text-xs">Catatan Alasan Koreksi *</Label>
                <Textarea placeholder="Contoh: Selisih stok fisik rak A-02 saat audit opname" value={referenceNote} onChange={(e) => setReferenceNote(e.target.value)} rows={3} className="text-xs" disabled={isSubmitting} required />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Bukti Foto Kondisi Fisik (Bebas Jumlah & Ukuran)</Label>
                <input ref={photoInputRef} type="file" accept="image/*" multiple onChange={handlePhotoChange} className="hidden" />
                <Button type="button" variant="outline" size="sm" onClick={() => photoInputRef.current?.click()} disabled={isSubmitting}>
                  Unggah Bukti Foto ({photoFiles.length})
                </Button>
                {photoFiles.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {photoFiles.map((f, idx) => (
                      <div key={idx} className="flex items-center gap-1 px-2 py-1 rounded-lg bg-muted/50 border border-border text-[11px] max-w-[160px]">
                        <span className="truncate">{f.name}</span>
                        <button type="button" onClick={() => setPhotoFiles((prev) => prev.filter((_, i) => i !== idx))} className="text-muted-foreground hover:text-destructive"><X className="w-3 h-3" /></button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}

          <DialogFooter className="pt-2">
            <Button type="button" variant="outline" size="sm" onClick={() => onOpenChange(false)} disabled={isSubmitting} className="h-8 text-xs">Batal</Button>
            <Button type="submit" size="sm" disabled={isSubmitting || isNegativeError} className="font-semibold">
              {isSubmitting && <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />}
              {type === 'RESTOCK' ? 'Konfirmasi Barang Masuk' : 'Terapkan Koreksi'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
