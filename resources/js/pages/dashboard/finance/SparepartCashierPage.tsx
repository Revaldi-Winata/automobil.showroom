import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { sparePartsApi, paymentsApi } from '../../../services/api';
import { useToast } from '../../../context/ToastContext';
import { SparePartItem, DirectSalePayload } from '../../../types/workshop';
import { Button } from '../../../components/ui/button';
import { Input } from '../../../components/ui/input';
import { Label } from '../../../components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../../components/ui/card';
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
  ShoppingCart,
  Plus,
  Trash2,
  CheckCircle2,
  Landmark,
  Banknote,
  Package,
  History,
  DollarSign,
  ArrowRight,
} from 'lucide-react';
import { SparePartSearchSelect } from '../../../components/finance/SparePartSearchSelect';

interface CartItem {
  part: SparePartItem;
  price: number;
  stock: number;
  uom: string;
  quantity: number;
}

export const SparepartCashierPage: React.FC = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [buyerName, setBuyerName] = useState('');
  const [notes, setNotes] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'CASH' | 'QRIS' | 'BANK_TRANSFER' | 'DEBIT_CARD' | 'CREDIT_CARD'>('CASH');
  const [paidAmount, setPaidAmount] = useState<string>('');
  const [referenceProof, setReferenceProof] = useState('');
  const [cart, setCart] = useState<CartItem[]>([]);

  const [selectedPartId, setSelectedPartId] = useState<string>('');
  const [itemQty, setItemQty] = useState<number>(1);

  const { data: summaryRes } = useQuery({
    queryKey: ['financial-summary'],
    queryFn: () => paymentsApi.getFinancialSummary(),
  });

  const { data: partsRes } = useQuery({
    queryKey: ['spare-parts-cashier-catalog'],
    queryFn: () => sparePartsApi.getSpareParts(),
  });

  const partsList: SparePartItem[] = Array.isArray(partsRes?.data) ? partsRes.data : [];

  const sparePartsSummary = summaryRes?.data?.byCategory?.SPARE_PARTS || {
    totalReceived: 0,
    pendingCount: 0,
    outstanding: 0,
  };

  const cartTotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const numericPaid = paidAmount === '' ? 0 : Number(paidAmount);
  const changeAmount = Math.max(0, numericPaid - cartTotal);
  const isPaidInsufficient = cart.length > 0 && numericPaid < cartTotal;

  useEffect(() => {
    if (paymentMethod !== 'CASH' && cartTotal > 0) {
      setPaidAmount(String(cartTotal));
    }
  }, [paymentMethod, cartTotal]);

  const directSaleMutation = useMutation({
    mutationFn: (payload: DirectSalePayload) => sparePartsApi.directSale(payload),
    onSuccess: (res: any) => {
      queryClient.invalidateQueries({ queryKey: ['spare-parts-cashier-catalog'] });
      queryClient.invalidateQueries({ queryKey: ['spare-parts-inventory'] });
      queryClient.invalidateQueries({ queryKey: ['spare-parts-analytics'] });
      queryClient.invalidateQueries({ queryKey: ['stock-movements-list'] });
      queryClient.invalidateQueries({ queryKey: ['spare-parts-transactions'] });
      queryClient.invalidateQueries({ queryKey: ['cashier-logs-list'] });
      queryClient.invalidateQueries({ queryKey: ['payments-list'] });
      queryClient.invalidateQueries({ queryKey: ['financial-summary'] });
      queryClient.invalidateQueries({ queryKey: ['cashier-daily-analytics'] });

      toast.success(
        res?.message || 'Pembelian sparepart lunas & stok gudang otomatis diperbarui.',
        'Transaksi Berhasil'
      );

      if (res?.data?.paymentId) {
        window.open(`/dashboard/finance/payments/${res.data.paymentId}/receipt`, '_blank');
      }
      resetForm();
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Gagal memproses transaksi Kasir Sparepart.', 'Transaksi Gagal');
    },
  });

  const resetForm = () => {
    setBuyerName('');
    setNotes('');
    setPaymentMethod('CASH');
    setPaidAmount('');
    setReferenceProof('');
    setCart([]);
    setSelectedPartId('');
    setItemQty(1);
  };

  const handleAddToCart = () => {
    if (!selectedPartId) return;
    const part = partsList.find((p) => p.id === Number(selectedPartId));
    if (!part) return;

    const stock = Number(part.stock_quantity ?? part.stockQuantity ?? 0);
    const price = Number(part.unit_price ?? part.unitPrice ?? 0);
    const uom = part.unit_of_measure || part.unitOfMeasure || 'PCS';

    if (itemQty > stock) {
      toast.error(`Stok tidak cukup! Tersedia: ${stock} ${uom}`, 'Stok Kurang');
      return;
    }

    const existingIndex = cart.findIndex((c) => c.part.id === part.id);
    if (existingIndex >= 0) {
      const updated = [...cart];
      const newQty = updated[existingIndex].quantity + itemQty;
      if (newQty > stock) {
        toast.error(`Stok tidak cukup! Tersedia: ${stock} ${uom}`, 'Stok Kurang');
        return;
      }
      updated[existingIndex].quantity = newQty;
      setCart(updated);
    } else {
      setCart([...cart, { part, price, stock, uom, quantity: itemQty }]);
    }

    setSelectedPartId('');
    setItemQty(1);
  };

  const handleSaveTransaction = () => {
    if (cart.length === 0) {
      toast.error('Pilih minimal 1 item sparepart untuk dibeli.', 'Keranjang Kosong');
      return;
    }
    if (numericPaid < cartTotal) {
      toast.error('Uang diterima kurang dari total tagihan.', 'Nominal Kurang');
      return;
    }

    directSaleMutation.mutate({
      buyerName: buyerName.trim() || 'Pelanggan Umum',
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

  const formatRupiah = (val: number) =>
    `Rp ${val.toLocaleString('id-ID')}`;

  return (
    <div className="space-y-5">
      {/* 1. Header & Identitas Kasir */}
      <div>
        <h1 className="text-xl md:text-2xl font-heading font-bold tracking-tight text-zinc-900">
          Kasir Sparepart
        </h1>
        <p className="text-xs text-zinc-500 mt-1 max-w-2xl leading-relaxed">
          Penjualan langsung suku cadang & pelunasan kasir loket OTC (Over The Counter). Stok gudang otomatis terpotong saat transaksi lunas.
        </p>
      </div>

      {/* Banner Rekening Resmi Showroom (Terpusat) */}
      <Card className="rounded-[12px] bg-emerald-50/50 border border-emerald-200/80 shadow-xs">
        <CardContent className="p-3.5 flex items-center gap-3 text-xs">
          <div className="h-9 w-9 rounded-lg bg-emerald-100 flex items-center justify-center text-emerald-700 shrink-0">
            <Landmark className="h-4 w-4" />
          </div>
          <div>
            <span className="text-[10px] font-mono font-bold text-emerald-700 uppercase block select-text">
              Rekening Giro Resmi Showroom (Terpusat)
            </span>
            <span className="font-mono font-bold text-zinc-900 select-text">
              BANK BCA 888-091-2345 a/n PT AutoMobil
            </span>
          </div>
        </CardContent>
      </Card>

      {/* 2. Kartu Metrik Kasir Sparepart */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <Card className="rounded-[14px] bg-white border border-zinc-200/80 shadow-xs">
          <CardContent className="p-4">
            <div className="flex items-center justify-between text-zinc-500">
              <span className="text-[11px] font-medium uppercase tracking-wider">Total Kasir Masuk</span>
              <DollarSign className="w-4 h-4 text-emerald-600" />
            </div>
            <div className="text-2xl font-heading font-bold font-mono tracking-tight text-zinc-900 mt-2 select-text">
              {formatRupiah(sparePartsSummary.totalReceived || 0)}
            </div>
            <p className="text-[11px] text-zinc-500 mt-0.5">Penjualan suku cadang lunas</p>
          </CardContent>
        </Card>

        <Card className="rounded-[14px] bg-white border border-zinc-200/80 shadow-xs">
          <CardContent className="p-4">
            <div className="flex items-center justify-between text-zinc-500">
              <span className="text-[11px] font-medium uppercase tracking-wider">Katalog Siap Jual</span>
              <Package className="w-4 h-4 text-blue-600" />
            </div>
            <div className="text-2xl font-heading font-bold font-mono tracking-tight text-zinc-900 mt-2 select-text">
              {partsList.length} Item
            </div>
            <p className="text-[11px] text-zinc-500 mt-0.5">Suku cadang aktif di master data</p>
          </CardContent>
        </Card>

        <Card className="rounded-[14px] bg-white border border-zinc-200/80 shadow-xs">
          <CardContent className="p-4">
            <div className="flex items-center justify-between text-zinc-500">
              <span className="text-[11px] font-medium uppercase tracking-wider">Keranjang Aktif</span>
              <ShoppingCart className="w-4 h-4 text-zinc-700" />
            </div>
            <div className="text-2xl font-heading font-bold font-mono tracking-tight text-zinc-900 mt-2 select-text">
              {cart.length} Item
            </div>
            <p className="text-[11px] text-zinc-500 mt-0.5">Siap diproses di loket kasir</p>
          </CardContent>
        </Card>
      </div>

      {/* 3. Panel Form Pembelian & Panel Kasir Kas */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Kolom Kiri: Pemilih Suku Cadang & Data Pembeli */}
        <div className="lg:col-span-7 space-y-4">
          <Card className="rounded-[14px] bg-white border border-zinc-200/80 shadow-xs">
            <CardHeader className="p-4 pb-2">
              <CardTitle className="text-sm font-heading font-bold text-zinc-900 flex items-center gap-2">
                <ShoppingCart className="w-4 h-4 text-primary" />
                Pilih Suku Cadang & Data Pembeli
              </CardTitle>
              <CardDescription className="text-xs text-zinc-500">
                Cari suku cadang dan tentukan kuantitas. Stok gudang otomatis terpotong saat transaksi terverifikasi lunas.
              </CardDescription>
            </CardHeader>
            <CardContent className="p-4 pt-2 space-y-3.5 text-xs">
              <div>
                <Label className="text-xs font-semibold text-zinc-700 block mb-1">Nama Pembeli</Label>
                <Input
                  value={buyerName}
                  onChange={(e) => setBuyerName(e.target.value)}
                  placeholder="Pelanggan Umum (Walk-in Buyer)"
                  className="h-9 text-xs rounded-lg border-zinc-200/80"
                />
              </div>

              {/* Selector Suku Cadang Searchable */}
              <div className="pt-2 border-t border-zinc-100">
                <Label className="text-xs font-semibold text-zinc-700 block mb-1.5">
                  Pilih Suku Cadang *
                </Label>
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                  <div className="sm:col-span-7">
                    <SparePartSearchSelect
                      parts={partsList}
                      value={selectedPartId}
                      onChange={setSelectedPartId}
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <Input
                      type="number"
                      min={1}
                      value={itemQty}
                      onChange={(e) => setItemQty(Math.max(1, Number(e.target.value)))}
                      className="h-9 text-xs font-mono font-bold rounded-lg border-zinc-200/80 text-center"
                      placeholder="Qty"
                    />
                  </div>
                  <div className="sm:col-span-3">
                    <Button
                      type="button"
                      onClick={handleAddToCart}
                      disabled={!selectedPartId}
                      className="w-full h-9 rounded-lg text-xs font-semibold bg-zinc-900 hover:bg-zinc-800 text-white shadow-xs"
                    >
                      <Plus className="w-3.5 h-3.5 mr-1" />
                      Tambah
                    </Button>
                  </div>
                </div>
              </div>

              {/* Daftar Keranjang Belanja */}
              {cart.length > 0 ? (
                <div className="border border-zinc-200/80 rounded-[10px] overflow-hidden mt-3">
                  <Table>
                    <TableHeader className="bg-zinc-50/75">
                      <TableRow>
                        <TableHead className="text-xs font-semibold text-zinc-600">Item Suku Cadang</TableHead>
                        <TableHead className="text-xs font-semibold text-zinc-600 text-center">Qty</TableHead>
                        <TableHead className="text-xs font-semibold text-zinc-600 text-right">Subtotal</TableHead>
                        <TableHead className="w-10" />
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {cart.map((c, idx) => (
                        <TableRow key={c.part.id} className="hover:bg-zinc-50/50">
                          <TableCell className="text-xs">
                            <div className="font-semibold text-zinc-900">{c.part.name}</div>
                            <div className="text-[10px] text-zinc-500 font-mono select-text">
                              {formatRupiah(c.price)} / {c.uom} &bull; {c.part.part_number || c.part.partNumber}
                            </div>
                          </TableCell>
                          <TableCell className="text-xs text-center font-mono font-bold select-text">
                            {c.quantity} {c.uom}
                          </TableCell>
                          <TableCell className="text-xs text-right font-mono font-bold text-zinc-900 select-text">
                            {formatRupiah(c.price * c.quantity)}
                          </TableCell>
                          <TableCell>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              onClick={() => setCart(cart.filter((_, i) => i !== idx))}
                              className="h-7 w-7 text-rose-600 hover:bg-rose-50 rounded-md"
                              title="Hapus Item"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              ) : (
                <div className="p-4 border border-dashed border-zinc-200 rounded-[10px] text-center text-zinc-400 text-xs">
                  Keranjang masih kosong. Pilih suku cadang di atas untuk menambahkan item.
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Kolom Kanan: Panel Kasir Pembayaran */}
        <div className="lg:col-span-5">
          <Card className="rounded-[14px] bg-white border border-zinc-200/80 shadow-xs">
            <CardHeader className="p-4 pb-2 border-b border-zinc-100">
              <CardTitle className="text-sm font-heading font-bold text-zinc-900 flex items-center gap-2">
                <Banknote className="w-4 h-4 text-emerald-600" />
                Loket Pembayaran Kasir
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4 space-y-3.5 text-xs">
              <div className="p-3.5 rounded-[10px] bg-zinc-50 border border-zinc-200/80 flex justify-between items-center">
                <span className="font-semibold text-zinc-600">Total Tagihan:</span>
                <span className="text-2xl font-bold font-mono text-zinc-900 select-text">
                  {formatRupiah(cartTotal)}
                </span>
              </div>

              <div>
                <Label className="text-xs font-semibold text-zinc-700 block mb-1">Metode Pembayaran *</Label>
                <Select value={paymentMethod} onValueChange={(v: any) => setPaymentMethod(v)}>
                  <SelectTrigger className="h-9 text-xs rounded-lg border-zinc-200/80 bg-white">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="rounded-lg">
                    <SelectItem value="CASH" className="text-xs">Tunai Kasir Showroom</SelectItem>
                    <SelectItem value="BANK_TRANSFER" className="text-xs">Transfer Bank BCA (PT AutoMobil)</SelectItem>
                    <SelectItem value="QRIS" className="text-xs">QRIS Dinamis POS</SelectItem>
                    <SelectItem value="DEBIT_CARD" className="text-xs">Kartu Debit EDC</SelectItem>
                    <SelectItem value="CREDIT_CARD" className="text-xs">Kartu Kredit EDC</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label className="text-xs font-semibold text-zinc-700 block mb-1">
                  Nominal Diterima (Rp) *
                </Label>
                <Input
                  type="number"
                  value={paidAmount}
                  onChange={(e) => setPaidAmount(e.target.value)}
                  placeholder="0"
                  className="h-9 text-xs rounded-lg border-zinc-200/80 font-mono font-bold select-text"
                />
                {paymentMethod === 'CASH' && (
                  <div className="flex justify-between items-center mt-1.5 text-[11px] text-zinc-500 font-mono">
                    <span>Kembalian:</span>
                    <span className="font-bold text-emerald-600 select-text">
                      {formatRupiah(changeAmount)}
                    </span>
                  </div>
                )}
                {isPaidInsufficient && (
                  <p className="text-[11px] text-rose-600 font-medium mt-1">
                    * Uang diterima kurang dari total tagihan!
                  </p>
                )}
              </div>

              {paymentMethod !== 'CASH' && (
                <div>
                  <Label className="text-xs font-semibold text-zinc-700 block mb-1">
                    No. Referensi / ID Transaksi Bank
                  </Label>
                  <Input
                    value={referenceProof}
                    onChange={(e) => setReferenceProof(e.target.value)}
                    placeholder="Contoh: TRF-8891023 atau Approval Code EDC"
                    className="h-9 text-xs rounded-lg border-zinc-200/80 font-mono select-text"
                  />
                </div>
              )}

              <div>
                <Label className="text-xs font-semibold text-zinc-700 block mb-1">Catatan Transaksi</Label>
                <Input
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Keterangan tambahan (opsional)"
                  className="h-9 text-xs rounded-lg border-zinc-200/80"
                />
              </div>

              <Button
                type="button"
                disabled={cart.length === 0 || isPaidInsufficient || directSaleMutation.isPending}
                onClick={handleSaveTransaction}
                className="w-full h-10 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs"
              >
                <CheckCircle2 className="w-4 h-4 mr-1.5" />
                {directSaleMutation.isPending ? 'Memproses Transaksi...' : 'Proses Lunas & Terbitkan Kwitansi'}
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default SparepartCashierPage;
