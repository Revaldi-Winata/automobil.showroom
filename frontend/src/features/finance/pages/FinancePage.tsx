import React from 'react';
import { Wallet, CheckCircle2, FileText, ArrowDownLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { formatRupiah } from '@/lib/utils';

export const FinancePage: React.FC = () => {
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
            Finance & Verifikasi Pembayaran
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Validasi mutasi bank booking fee, uang muka DP, pelunasan leasing, dan pengajuan trade-in balance.
          </p>
        </div>
      </div>

      <Card className="border-slate-200">
        <CardHeader className="pb-3 border-b border-slate-100">
          <CardTitle className="text-base">Antrean Pembayaran Masuk</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
              <tr>
                <th className="py-3 px-4 font-semibold">Nomor Pembayaran</th>
                <th className="py-3 px-4 font-semibold">Tipe Pembayaran</th>
                <th className="py-3 px-4 font-semibold">Metode Transfer</th>
                <th className="py-3 px-4 font-semibold">Nominal</th>
                <th className="py-3 px-4 font-semibold">Status Validasi</th>
                <th className="py-3 px-4 font-semibold text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              <tr className="hover:bg-slate-50">
                <td className="py-3 px-4 font-mono font-bold text-slate-900">PAY-2024-001</td>
                <td className="py-3 px-4">BOOKING_FEE</td>
                <td className="py-3 px-4">BANK_TRANSFER (BCA)</td>
                <td className="py-3 px-4 font-bold text-blue-600">{formatRupiah(5000000)}</td>
                <td className="py-3 px-4">
                  <Badge variant="success" className="text-[10px]">VERIFIED</Badge>
                </td>
                <td className="py-3 px-4 text-right">
                  <Button variant="outline" size="sm" className="h-7 text-xs">Bukti Bayar</Button>
                </td>
              </tr>
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  );
};
