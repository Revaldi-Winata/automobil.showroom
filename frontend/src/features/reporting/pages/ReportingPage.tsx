import React from 'react';
import { BarChart3, TrendingUp, DollarSign, Calendar } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { formatRupiah } from '@/lib/utils';

export const ReportingPage: React.FC = () => {
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
            Executive Analytics & Laporan Keuangan
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Agregasi omzet penjualan unit, pendapatan jasa bengkel, dan analisis konversi tim sales.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="border-slate-200">
          <CardHeader className="pb-2">
            <CardDescription className="text-xs">Total Pendapatan Unit Mobil</CardDescription>
            <CardTitle className="text-2xl font-black text-blue-600">
              {formatRupiah(2244000000)}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-slate-500">Berdasarkan 4 unit yang lunas dan terjual</p>
          </CardContent>
        </Card>

        <Card className="border-slate-200">
          <CardHeader className="pb-2">
            <CardDescription className="text-xs">Pendapatan Servis & Sparepart</CardDescription>
            <CardTitle className="text-2xl font-black text-emerald-600">
              {formatRupiah(14200000)}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-slate-500">12 Work Orders selesai bulan ini</p>
          </CardContent>
        </Card>

        <Card className="border-slate-200">
          <CardHeader className="pb-2">
            <CardDescription className="text-xs">Rasio Konversi Lead-ke-SPK</CardDescription>
            <CardTitle className="text-2xl font-black text-purple-600">
              34.8%
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-slate-500">Performa kuartal berjalan</p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
