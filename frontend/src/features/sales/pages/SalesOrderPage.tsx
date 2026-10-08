import React from 'react';
import { FileSpreadsheet, Plus, CheckCircle2, Clock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { formatRupiah } from '@/lib/utils';

export const SalesOrderPage: React.FC = () => {
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
            Sales Order (SO) & Quotation
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Pencatatan Surat Pesanan Kendaraan (SPK), verifikasi tanda jadi (Booking Fee), dan status penerbitan faktur.
          </p>
        </div>
        <Button className="bg-blue-600 hover:bg-blue-700 text-white gap-2 text-xs">
          <Plus className="w-4 h-4" /> Buat Sales Order Baru
        </Button>
      </div>

      <Card className="border-slate-200">
        <CardHeader className="pb-3 border-b border-slate-100">
          <CardTitle className="text-base">Daftar Kontrak Penjualan Aktif</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
              <tr>
                <th className="py-3 px-4 font-semibold">Nomor SO</th>
                <th className="py-3 px-4 font-semibold">Nama Pembeli</th>
                <th className="py-3 px-4 font-semibold">Unit Kendaraan</th>
                <th className="py-3 px-4 font-semibold">Total Nilai Kontrak</th>
                <th className="py-3 px-4 font-semibold">Sisa Pelunasan</th>
                <th className="py-3 px-4 font-semibold">Status Transaksi</th>
                <th className="py-3 px-4 font-semibold text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              <tr className="hover:bg-slate-50">
                <td className="py-3 px-4 font-mono font-bold text-slate-900">SO-2024-001</td>
                <td className="py-3 px-4">Budi Hartono</td>
                <td className="py-3 px-4">Toyota Innova Zenix 2.0 Q Hybrid</td>
                <td className="py-3 px-4 font-semibold">{formatRupiah(624000000)}</td>
                <td className="py-3 px-4 text-emerald-600 font-bold">{formatRupiah(0)} (Lunas)</td>
                <td className="py-3 px-4">
                  <Badge variant="success" className="text-[10px]">PAID</Badge>
                </td>
                <td className="py-3 px-4 text-right">
                  <Button variant="outline" size="sm" className="h-7 text-xs">Lihat Kuitansi</Button>
                </td>
              </tr>
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  );
};
