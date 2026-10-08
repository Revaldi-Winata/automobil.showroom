import React from 'react';
import { Wrench, Plus, CheckCircle2, Clock, User } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { formatRupiah } from '@/lib/utils';

export const WorkshopPage: React.FC = () => {
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
            Bengkel & Surat Perintah Kerja (WO)
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Penjadwalan servis berkala, diagnosis mekanik, penugasan teknisi, dan pencatatan suku cadang yang digunakan.
          </p>
        </div>
        <Button className="bg-blue-600 hover:bg-blue-700 text-white gap-2 text-xs">
          <Plus className="w-4 h-4" /> Buat Work Order Baru
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card className="border-slate-200">
          <CardHeader className="pb-3 border-b border-slate-100 flex flex-row items-center justify-between">
            <div>
              <p className="font-mono font-bold text-xs text-blue-600">WO-2024-001</p>
              <CardTitle className="text-sm mt-0.5">Toyota Avanza (B 1234 SOK)</CardTitle>
            </div>
            <Badge variant="warning" className="text-[10px]">IN_PROGRESS</Badge>
          </CardHeader>
          <CardContent className="pt-3 space-y-2 text-xs">
            <div className="flex justify-between text-slate-600">
              <span>Pelanggan:</span>
              <span className="font-semibold text-slate-800">Budi Hartono</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>Mekanik Bertugas:</span>
              <span className="font-semibold text-slate-800">Agus Santoso</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>Keluhan Masuk:</span>
              <span className="text-slate-700 italic">Servis berkala 10.000 KM & ganti oli mesin</span>
            </div>
            <div className="p-2.5 bg-slate-50 rounded-lg space-y-1">
              <p className="font-bold text-slate-700">Sparepart Terpakai:</p>
              <p className="text-[11px] text-slate-500">• 1x Oil Filter Element Toyota (Rp 85.000)</p>
              <p className="text-[11px] text-slate-500">• 1x Toyota Motor Oil 0W-20 4L (Rp 435.000)</p>
            </div>
            <div className="flex justify-between font-bold text-slate-900 pt-1 border-t border-slate-100">
              <span>Total Estimasi Biaya:</span>
              <span className="text-blue-600">{formatRupiah(720000)}</span>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
