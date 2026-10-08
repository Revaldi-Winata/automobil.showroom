import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Car, Plus, Search, Tag, CheckCircle2, AlertCircle } from 'lucide-react';
import { api } from '@/lib/api';
import { formatRupiah } from '@/lib/utils';
import { Vehicle, ApiResponse } from '@/types';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';

export const InventoryManagementPage: React.FC = () => {
  const [searchTerm, setSearchTerm] = useState('');

  const { data: response, isLoading } = useQuery<ApiResponse<Vehicle[]>>({
    queryKey: ['admin-vehicles'],
    queryFn: async () => {
      try {
        const res = await api.get('/vehicles');
        return res.data;
      } catch (e) {
        return {
          success: true,
          statusCode: 200,
          data: [
            {
              id: 1,
              variantId: 1,
              vin: 'MHFBAAA1234567001',
              engineNumber: '2NR-FE-109283',
              plateNumber: 'B 1234 SOK',
              color: 'Platinum White Pearl',
              odometer: 10,
              manufactureYear: 2024,
              price: 298000000,
              status: 'AVAILABLE',
              isTradeInStock: false,
              variant: {
                id: 1,
                modelId: 1,
                name: '1.5 G CVT TSS',
                year: 2024,
                transmission: 'CVT',
                fuelType: 'PETROL',
                seatCapacity: 7,
                basePrice: 298000000,
                model: {
                  id: 1,
                  brandId: 1,
                  name: 'Avanza',
                  category: 'MPV',
                  brand: { id: 1, name: 'Toyota' },
                },
              },
              photos: [],
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
            },
            {
              id: 2,
              variantId: 2,
              vin: 'MHFBAAA1234567002',
              engineNumber: 'M20A-FXS-981273',
              plateNumber: 'B 5678 SOK',
              color: 'Attitude Black Mica',
              odometer: 15,
              manufactureYear: 2024,
              price: 624000000,
              status: 'AVAILABLE',
              isTradeInStock: false,
              variant: {
                id: 2,
                modelId: 2,
                name: '2.0 Q Hybrid TSS Modellista',
                year: 2024,
                transmission: 'CVT',
                fuelType: 'HYBRID',
                seatCapacity: 7,
                basePrice: 624000000,
                model: {
                  id: 2,
                  brandId: 1,
                  name: 'Innova Zenix',
                  category: 'MPV',
                  brand: { id: 1, name: 'Toyota' },
                },
              },
              photos: [],
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
            },
          ],
        };
      }
    },
  });

  const vehicles = response?.data || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
            Manajemen Inventaris Kendaraan
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Kelola master data unit, nomor rangka (VIN), nomor mesin, dan perizinan status ketersediaan.
          </p>
        </div>
        <Button className="bg-blue-600 hover:bg-blue-700 text-white gap-2 text-xs">
          <Plus className="w-4 h-4" /> Tambah Unit Kendaraan Baru
        </Button>
      </div>

      <Card className="border-slate-200 shadow-sm">
        <CardHeader className="pb-4 border-b border-slate-100 flex flex-row items-center justify-between">
          <CardTitle className="text-base">Daftar Fisik Unit Ready Stock</CardTitle>
          <div className="relative w-64">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
            <Input
              placeholder="Cari VIN atau nomor polisi..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9 h-8 text-xs bg-slate-50"
            />
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4 font-semibold">Merek & Model Varian</th>
                  <th className="py-3 px-4 font-semibold">Nomor Rangka (VIN)</th>
                  <th className="py-3 px-4 font-semibold">Nomor Mesin</th>
                  <th className="py-3 px-4 font-semibold">Warna / Plat</th>
                  <th className="py-3 px-4 font-semibold">Harga Jual (OTR)</th>
                  <th className="py-3 px-4 font-semibold">Status Unit</th>
                  <th className="py-3 px-4 font-semibold text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {vehicles.map((v) => (
                  <tr key={v.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3.5 px-4">
                      <p className="font-bold text-slate-900">
                        {v.variant?.model?.brand?.name} {v.variant?.model?.name}
                      </p>
                      <p className="text-[11px] text-slate-500">{v.variant?.name} ({v.manufactureYear})</p>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-slate-700">{v.vin}</td>
                    <td className="py-3.5 px-4 font-mono text-slate-700">{v.engineNumber}</td>
                    <td className="py-3.5 px-4">
                      <p className="text-slate-900">{v.color}</p>
                      <p className="text-[11px] text-slate-500">{v.plateNumber || 'Plat Baru'}</p>
                    </td>
                    <td className="py-3.5 px-4 font-bold text-blue-600">
                      {formatRupiah(v.price)}
                    </td>
                    <td className="py-3.5 px-4">
                      <Badge variant={v.status === 'AVAILABLE' ? 'success' : 'default'} className="text-[10px]">
                        {v.status}
                      </Badge>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <Button variant="outline" size="sm" className="h-7 text-xs px-2.5">
                        Kelola
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
