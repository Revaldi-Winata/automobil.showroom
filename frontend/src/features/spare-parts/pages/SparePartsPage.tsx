import React from 'react';
import { Boxes, Plus, AlertTriangle, ArrowUpDown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { formatRupiah } from '@/lib/utils';

export const SparePartsPage: React.FC = () => {
  const parts = [
    {
      partNumber: '04152-YZZA6',
      name: 'Oil Filter Element Toyota Original',
      category: 'Filter Udara & Oli',
      stock: 45,
      threshold: 10,
      price: 85000,
      uom: 'PCS',
    },
    {
      partNumber: '08880-83389',
      name: 'Toyota Motor Oil 0W-20 Full Synthetic (4 Liter)',
      category: 'Oli & Pelumas Mesin',
      stock: 32,
      threshold: 8,
      price: 435000,
      uom: 'CAN',
    },
    {
      partNumber: '04465-0K360',
      name: 'Brake Pad Front Fortuner / Innova Reborn',
      category: 'Sistem Pengereman',
      stock: 18,
      threshold: 5,
      price: 780000,
      uom: 'SET',
    },
    {
      partNumber: '17801-0M020',
      name: 'Air Filter Avanza / Veloz 2022+',
      category: 'Filter Udara & Oli',
      stock: 28,
      threshold: 5,
      price: 135000,
      uom: 'PCS',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
            Gudang & Inventaris Suku Cadang
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Katalog master suku cadang, pemantauan batas stok minimum (low-stock warning), dan histori mutasi barang.
          </p>
        </div>
        <Button className="bg-blue-600 hover:bg-blue-700 text-white gap-2 text-xs">
          <Plus className="w-4 h-4" /> Tambah Suku Cadang Baru
        </Button>
      </div>

      <Card className="border-slate-200">
        <CardHeader className="pb-3 border-b border-slate-100">
          <CardTitle className="text-base">Katalog Suku Cadang Resmi</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
              <tr>
                <th className="py-3 px-4 font-semibold">Nomor Part</th>
                <th className="py-3 px-4 font-semibold">Nama Suku Cadang</th>
                <th className="py-3 px-4 font-semibold">Kategori</th>
                <th className="py-3 px-4 font-semibold">Stok Saat Ini</th>
                <th className="py-3 px-4 font-semibold">Batas Minimum</th>
                <th className="py-3 px-4 font-semibold">Harga Satuan</th>
                <th className="py-3 px-4 font-semibold text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {parts.map((p, idx) => (
                <tr key={idx} className="hover:bg-slate-50">
                  <td className="py-3 px-4 font-mono font-bold text-slate-900">{p.partNumber}</td>
                  <td className="py-3 px-4 font-medium text-slate-800">{p.name}</td>
                  <td className="py-3 px-4 text-slate-500">{p.category}</td>
                  <td className="py-3 px-4">
                    <span className="font-bold text-slate-900">{p.stock}</span> {p.uom}
                  </td>
                  <td className="py-3 px-4 text-slate-500">{p.threshold} {p.uom}</td>
                  <td className="py-3 px-4 font-semibold text-blue-600">{formatRupiah(p.price)}</td>
                  <td className="py-3 px-4 text-right">
                    <Button variant="outline" size="sm" className="h-7 text-xs">Restock</Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  );
};
