import React, { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, Loader2, Package, Plus, ShoppingCart, Trash2 } from 'lucide-react';
import { sparePartsApi } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { DirectSalePayload, SparePartItem } from '../../types/workshop';
import { Button } from '../ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { NumericInput } from '../ui/numeric-input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../ui/table';
import { Textarea } from '../ui/textarea';
import { SparePartSearchSelect } from './SparePartSearchSelect';

interface CartItem {
  part: SparePartItem;
  price: number;
  stock: number;
  uom: string;
  quantity: number;
}

const formatRupiah = (val: number) => `Rp ${(Number(val) || 0).toLocaleString('id-ID')}`;

export const WorkshopOtcPanel: React.FC = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [buyerName, setBuyerName] = useState('');
  const [buyerPhone, setBuyerPhone] = useState('');
  const [notes, setNotes] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'CASH' | 'QRIS' | 'BANK_TRANSFER'>('CASH');
  const [paidAmountStr, setPaidAmountStr] = useState('');
  const [referenceProof, setReferenceProof] = useState('');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [selectedPartId, setSelectedPartId] = useState('');
  const [itemQtyStr, setItemQtyStr] = useState('1');
  const [qtyError, setQtyError] = useState('');
  const [refError, setRefError] = useState('');

  const { data: partsRes, isLoading: isLoadingParts } = useQuery({
    queryKey: ['spare-parts-cashier-catalog'],
    queryFn: () => sparePartsApi.getSpareParts({ perPage: 200 }),
  });

  const partsList: SparePartItem[] = Array.isArray(partsRes?.data) ? partsRes.data : [];

  const cartTotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const numericPaid = paidAmountStr === '' ? 0 : Number(paidAmountStr);
  const changeAmount = Math.max(0, numericPaid - cartTotal);
  const isPaidInsufficient = cart.length > 0 && numericPaid < cartTotal;
  const requiresRef = paymentMethod === 'BANK_TRANSFER' || paymentMethod === 'QRIS';
  const isRefInvalid = requiresRef && referenceProof.trim().length < 4;

  useEffect(() => {
    if (paymentMethod !== 'CASH' && cartTotal > 0) {
      setPaidAmountStr(String(Math.round(cartTotal)));
    }
  }, [paymentMethod, cartTotal]);

  const resetForm = () => {
    setBuyerName('');
    setBuyerPhone('');
    setNotes('');
    setPaymentMethod('CASH');
    setPaidAmountStr('');
    setReferenceProof('');
    setCart([]);
    setSelectedPartId('');
    setItemQtyStr('1');
    setQtyError('');
    setRefError('');
  };

  const directSaleMutation = useMutation({
    mutationFn: (payload: DirectSalePayload) => sparePartsApi.directSale(payload),
    onSuccess: (res: any) => {
      queryClient.invalidateQueries({ queryKey: ['spare-parts-cashier-catalog'] });
      queryClient.invalidateQueries({ queryKey: ['spare-parts-inventory'] });
      queryClient.invalidateQueries({ queryKey: ['spare-parts-analytics'] });
      queryClient.invalidateQueries({ queryKey: ['stock-movements-list'] });
      queryClient.invalidateQueries({ queryKey: ['cashier-logs-list'] });
      queryClient.invalidateQueries({ queryKey: ['payments-list'] });
      queryClient.invalidateQueries({ queryKey: ['financial-summary'] });
      queryClient.invalidateQueries({ queryKey: ['cashier-daily-analytics'] });

      toast.success(
        res?.message || 'Nota sparepart OTC lunas & stok gudang diperbarui.',
        'Transaksi Berhasil'
      );

      if (res?.data?.paymentId) {
        window.open(`/dashboard/finance/payments/${res.data.paymentId}/receipt`, '_blank');
      }
      resetForm();
    },
    onError: (err: any) => {
      toast.error(
        err?.response?.data?.message || 'Gagal memproses nota sparepart OTC.',
        'Transaksi Gagal'
      );
    },
  });

  const handleAddToCart = () => {
    setQtyError('');
    if (!selectedPartId) return;

    const part = partsList.find((p) => p.id === Number(selectedPartId));
    if (!part) return;

    const itemQty = Math.max(1, Number(itemQtyStr) || 0);
    if (itemQty < 1) {
      setQtyError('Kuantitas minimal 1.');
      return;
    }

    const stock = Number(part.stock_quantity ?? part.stockQuantity ?? 0);
    const price = Number(part.unit_price ?? part.unitPrice ?? 0);
    const uom = part.unit_of_measure || part.unitOfMeasure || 'PCS';

    const existingIndex = cart.findIndex((c) => c.part.id === part.id);
    const currentInCart = existingIndex >= 0 ? cart[existingIndex].quantity : 0;
    const totalRequested = currentInCart + itemQty;

    if (totalRequested > stock) {
      setQtyError(`Stok tidak mencukupi. Tersedia: ${stock} ${uom}.`);
      toast.error(`Stok suku cadang '${part.name}' tidak mencukupi. Diminta: ${totalRequested}, Tersedia: ${stock}.`);
      return;
    }

    if (existingIndex >= 0) {
      const updated = [...cart];
      updated[existingIndex].quantity = totalRequested;
      setCart(updated);
    } else {
      setCart([...cart, { part, price, stock, uom, quantity: itemQty }]);
    }

    setSelectedPartId('');
    setItemQtyStr('1');
  };

  const handleRemoveItem = (partId: number) => {
    setCart((prev) => prev.filter((c) => c.part.id !== partId));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (cart.length === 0 || isPaidInsufficient) return;

    if (isRefInvalid) {
      setRefError('Nomor referensi transaksi wajib diisi minimal 4 karakter untuk QRIS/Transfer Bank.');
      return;
    }
    setRefError('');

    directSaleMutation.mutate({
      buyerName: buyerName.trim() || 'Pelanggan Umum',
      buyerPhone: buyerPhone.trim() || undefined,
      paymentMethod,
      paidAmount: numericPaid,
      referenceProof: referenceProof.trim() || undefined,
      items: cart.map((c) => ({
        sparePartId: c.part.id,
        quantity: c.quantity,
      })),
      notes: notes.trim() || undefined,
    });
  };

  const isSubmitDisabled =
    cart.length === 0 ||
    isPaidInsufficient ||
    isRefInvalid ||
    directSaleMutation.isPending;

  return (
    <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
      {/* Kolom Kiri: Data Pembeli & Keranjang Nota Kasir-Front */}
      <div className="lg:col-span-7 space-y-4">
        <Card className="rounded-xl bg-card border border-border">
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-semibold tracking-tight flex items-center gap-2">
              <ShoppingCart className="w-4 h-4 text-flush-orange-600" strokeWidth={1.75} />
              <span>Input Nota Sparepart OTC (Kasir-Front)</span>
            </CardTitle>
            <CardDescription className="text-xs text-muted-foreground">
              Masukkan daftar suku cadang sesuai nota fisik dari Kasir-Front. Stok berkurang atomik saat verifikasi lunas.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-foreground">Nama Pembeli</Label>
                <Input
                  value={buyerName}
                  onChange={(e) => setBuyerName(e.target.value)}
                  placeholder="Pelanggan Umum"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-foreground">No. Telepon / WA (Opsional)</Label>
                <NumericInput
                  value={buyerPhone}
                  onValueChange={setBuyerPhone}
                  placeholder="081234567890"
                />
              </div>
            </div>

            <div className="pt-3 border-t border-border space-y-2">
              <Label className="text-xs font-medium text-foreground">Pilih Suku Cadang *</Label>
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-start">
                <div className="sm:col-span-7">
                  <SparePartSearchSelect
                    parts={partsList}
                    value={selectedPartId}
                    onChange={(val) => {
                      setSelectedPartId(val);
                      setQtyError('');
                    }}
                    disabled={isLoadingParts}
                  />
                </div>
                <div className="sm:col-span-2">
                  <NumericInput
                    value={itemQtyStr}
                    onValueChange={(val) => {
                      setItemQtyStr(val);
                      setQtyError('');
                    }}
                    placeholder="Qty"
                  />
                </div>
                <div className="sm:col-span-3">
                  <Button
                    type="button"
                    onClick={handleAddToCart}
                    disabled={!selectedPartId}
                    className="w-full"
                  >
                    <Plus className="w-4 h-4 mr-1.5" strokeWidth={1.75} />
                    Tambah ke Nota
                  </Button>
                </div>
              </div>
              {qtyError && <p className="text-xs text-rose-600">{qtyError}</p>}
            </div>

            {/* Tabel Keranjang */}
            {cart.length === 0 ? (
              <div className="rounded-xl border border-dashed border-border bg-stone-50 p-8 text-center space-y-2">
                <div className="h-12 w-12 rounded-full bg-flush-orange-50 border border-flush-orange-200 text-flush-orange-600 flex items-center justify-center mx-auto">
                  <Package className="h-5 w-5" strokeWidth={1.75} />
                </div>
                <p className="text-sm font-semibold text-foreground">Belum ada suku cadang dipilih</p>
                <p className="text-xs text-muted-foreground">
                  Pilih item suku cadang di atas untuk ditambahkan ke nota pembayaran OTC.
                </p>
              </div>
            ) : (
              <div className="rounded-xl border border-border overflow-hidden">
                <Table>
                  <TableHeader>
                    <TableRow className="h-12">
                      <TableHead>Suku Cadang</TableHead>
                      <TableHead className="text-center">Qty</TableHead>
                      <TableHead className="text-right">Subtotal</TableHead>
                      <TableHead className="w-12 text-right">Hapus</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {cart.map((c) => (
                      <TableRow key={c.part.id} className="h-12">
                        <TableCell>
                          <div className="font-medium text-foreground">{c.part.name}</div>
                          <div className="text-xs font-mono text-muted-foreground">
                            {formatRupiah(c.price)} / {c.uom} &bull; {c.part.part_number || c.part.partNumber}
                          </div>
                        </TableCell>
                        <TableCell className="text-center font-mono text-xs tabular-nums">
                          {c.quantity} {c.uom}
                        </TableCell>
                        <TableCell className="text-right font-semibold tabular-nums whitespace-nowrap">
                          {formatRupiah(c.price * c.quantity)}
                        </TableCell>
                        <TableCell className="text-right">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            aria-label="Hapus item"
                            onClick={() => handleRemoveItem(c.part.id)}
                          >
                            <Trash2 className="h-4 w-4 text-rose-600" strokeWidth={1.75} />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Kolom Kanan: Pembayaran & Verifikasi Lunas */}
      <div className="lg:col-span-5">
        <Card className="rounded-xl bg-card border border-border">
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-semibold tracking-tight flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" strokeWidth={1.75} />
              <span>Ringkasan &amp; Pelunasan Kasir</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="p-4 rounded-xl bg-stone-50 border border-border space-y-2">
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>Total Item Nota</span>
                <span className="font-mono tabular-nums text-foreground">{cart.length} item</span>
              </div>
              <div className="flex justify-between items-center pt-2 border-t border-border">
                <span className="text-sm font-semibold text-foreground">Total Tagihan</span>
                <span className="text-2xl font-semibold font-mono tabular-nums text-foreground">
                  {formatRupiah(cartTotal)}
                </span>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-foreground">Metode Pembayaran *</Label>
              <Select
                value={paymentMethod}
                onValueChange={(val) => {
                  setPaymentMethod(val as 'CASH' | 'QRIS' | 'BANK_TRANSFER');
                  setRefError('');
                }}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="CASH">Tunai (Cash)</SelectItem>
                  <SelectItem value="QRIS">QRIS Resmi Showroom</SelectItem>
                  <SelectItem value="BANK_TRANSFER">Transfer Bank (BCA 888-091-2345)</SelectItem>
                </SelectContent>
              </Select>
              {paymentMethod === 'BANK_TRANSFER' && (
                <p className="text-xs text-flush-orange-700 font-mono">
                  Tujuan: BANK BCA 888-091-2345 a/n PT AutoMobil
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-foreground">Nominal Diterima (Rp) *</Label>
              <NumericInput
                value={paidAmountStr}
                onValueChange={setPaidAmountStr}
                placeholder="0"
              />
              {isPaidInsufficient ? (
                <p className="text-xs text-rose-600">Uang diterima kurang dari total tagihan.</p>
              ) : cart.length > 0 ? (
                <p className="text-xs font-mono tabular-nums text-emerald-700">
                  Kembalian: {formatRupiah(changeAmount)}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-foreground">
                No. Referensi / Bukti Bayar {requiresRef ? '*' : '(Opsional)'}
              </Label>
              <Input
                value={referenceProof}
                onChange={(e) => {
                  setReferenceProof(e.target.value);
                  setRefError('');
                }}
                placeholder={requiresRef ? 'Min. 4 karakter (cth: BCA-9912 / QRIS-001)' : 'Opsional untuk tunai'}
              />
              {(refError || (requiresRef && referenceProof.length > 0 && isRefInvalid)) && (
                <p className="text-xs text-rose-600">
                  {refError || 'Nomor referensi transaksi wajib diisi minimal 4 karakter untuk QRIS/Transfer Bank.'}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-foreground">Catatan Kasir (Opsional)</Label>
              <Textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Catatan tambahan nota OTC..."
                className="min-h-[60px]"
              />
            </div>

            <Button type="submit" disabled={isSubmitDisabled} className="w-full">
              {directSaleMutation.isPending ? (
                <>
                  <Loader2 className="h-4 w-4 mr-1.5 animate-spin" strokeWidth={1.75} />
                  Memproses Nota...
                </>
              ) : (
                <>
                  <CheckCircle2 className="h-4 w-4 mr-1.5" strokeWidth={1.75} />
                  Proses &amp; Verifikasi Lunas
                </>
              )}
            </Button>
          </CardContent>
        </Card>
      </div>
    </form>
  );
};
