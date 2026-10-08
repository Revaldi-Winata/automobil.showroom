import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Search, Filter, Fuel, Gauge, Calendar, Tag } from 'lucide-react';
import { api } from '@/lib/api';
import { formatRupiah } from '@/lib/utils';
import { Vehicle, ApiResponse } from '@/types';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';

export const CatalogPage: React.FC = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedBrand, setSelectedBrand] = useState<string>('ALL');

  // Fetch vehicles
  const { data: response, isLoading } = useQuery<ApiResponse<Vehicle[]>>({
    queryKey: ['vehicles', selectedBrand],
    queryFn: async () => {
      try {
        const res = await api.get('/vehicles');
        return res.data;
      } catch (err) {
        // Return dummy preview if API is not yet running
        return {
          success: true,
          statusCode: 200,
          data: [
            {
              id: 1,
              variantId: 1,
              vin: 'MHFK1234567890123',
              engineNumber: '2NR-FE-998811',
              plateNumber: 'B 1234 SOK',
              color: 'Platinum White Pearl',
              odometer: 0,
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
              photos: [
                {
                  id: 1,
                  photoUrl: 'https://images.unsplash.com/photo-1549399542-7e3f8b79c341?auto=format&fit=crop&w=600&q=80',
                  isPrimary: true,
                },
              ],
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
            },
            {
              id: 2,
              variantId: 2,
              vin: 'MHFK9876543210987',
              engineNumber: 'M20A-FXS-33441',
              plateNumber: 'B 4321 SOK',
              color: 'Attitude Black Mica',
              odometer: 0,
              manufactureYear: 2024,
              price: 475000000,
              status: 'AVAILABLE',
              isTradeInStock: false,
              variant: {
                id: 2,
                modelId: 2,
                name: '2.0 G HEV TSS',
                year: 2024,
                transmission: 'CVT',
                fuelType: 'HYBRID',
                seatCapacity: 7,
                basePrice: 475000000,
                model: {
                  id: 2,
                  brandId: 1,
                  name: 'Innova Zenix',
                  category: 'MPV',
                  brand: { id: 1, name: 'Toyota' },
                },
              },
              photos: [
                {
                  id: 2,
                  photoUrl: 'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=600&q=80',
                  isPrimary: true,
                },
              ],
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
            },
            {
              id: 3,
              variantId: 3,
              vin: 'KMHFH123456789000',
              engineNumber: 'EM07-EV-112233',
              plateNumber: 'B 9988 EV',
              color: 'Gravity Gold Matte',
              odometer: 1500,
              manufactureYear: 2024,
              price: 782000000,
              status: 'AVAILABLE',
              isTradeInStock: false,
              variant: {
                id: 3,
                modelId: 3,
                name: 'Long Range Signature',
                year: 2024,
                transmission: 'AUTOMATIC',
                fuelType: 'ELECTRIC',
                seatCapacity: 5,
                basePrice: 782000000,
                model: {
                  id: 3,
                  brandId: 2,
                  name: 'Ioniq 5',
                  category: 'SUV',
                  brand: { id: 2, name: 'Hyundai' },
                },
              },
              photos: [
                {
                  id: 3,
                  photoUrl: 'https://images.unsplash.com/photo-1563720223185-11003d516935?auto=format&fit=crop&w=600&q=80',
                  isPrimary: true,
                },
              ],
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
            },
          ],
        };
      }
    },
  });

  const vehicles = response?.data || [];
  const filteredVehicles = vehicles.filter((v) => {
    const matchSearch =
      v.variant?.model?.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      v.variant?.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      v.variant?.model?.brand?.name?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchBrand =
      selectedBrand === 'ALL' || v.variant?.model?.brand?.name === selectedBrand;
    return matchSearch && matchBrand;
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">Katalog Mobil Resmi</h1>
          <p className="text-sm text-slate-500 mt-1">
            Pilihan unit ready stock dengan penawaran harga terbaik dan sertifikasi multi-inspeksi.
          </p>
        </div>

        {/* Filter / Search Bar */}
        <div className="flex items-center gap-3 w-full md:w-auto">
          <div className="relative flex-1 md:w-72">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
            <Input
              placeholder="Cari model atau varian mobil..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9 bg-white"
            />
          </div>
          <Button variant="outline" className="gap-2">
            <Filter className="w-4 h-4" /> Filter
          </Button>
        </div>
      </div>

      {/* Brand Tabs */}
      <div className="flex gap-2 border-b border-slate-200 pb-2 overflow-x-auto">
        {['ALL', 'Toyota', 'Honda', 'Hyundai', 'Mitsubishi'].map((brand) => (
          <button
            key={brand}
            onClick={() => setSelectedBrand(brand)}
            className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
              selectedBrand === brand
                ? 'bg-blue-600 text-white'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            {brand === 'ALL' ? 'Semua Merek' : brand}
          </button>
        ))}
      </div>

      {/* Vehicle Grid */}
      {isLoading ? (
        <div className="text-center py-20 text-slate-500">Memuat katalog mobil...</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredVehicles.map((vehicle) => {
            const photoUrl =
              vehicle.photos?.find((p) => p.isPrimary)?.photoUrl ||
              vehicle.photos?.[0]?.photoUrl ||
              'https://images.unsplash.com/photo-1549399542-7e3f8b79c341?auto=format&fit=crop&w=600&q=80';

            return (
              <Card key={vehicle.id} className="overflow-hidden hover:shadow-xl transition-all border-slate-200 group">
                <div className="relative h-48 bg-slate-100 overflow-hidden">
                  <img
                    src={photoUrl}
                    alt={vehicle.variant?.model?.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  <div className="absolute top-3 left-3 flex gap-2">
                    <Badge variant="default" className="bg-blue-600 text-[11px]">
                      {vehicle.variant?.model?.brand?.name}
                    </Badge>
                    <Badge variant="outline" className="bg-white/90 text-[11px] backdrop-blur font-medium">
                      {vehicle.variant?.model?.category}
                    </Badge>
                  </div>
                  <div className="absolute top-3 right-3">
                    <Badge variant="success" className="text-[11px]">
                      {vehicle.status}
                    </Badge>
                  </div>
                </div>

                <CardContent className="p-5 space-y-4">
                  <div>
                    <h3 className="font-bold text-lg text-slate-900 group-hover:text-blue-600 transition-colors">
                      {vehicle.variant?.model?.name} {vehicle.variant?.name}
                    </h3>
                    <p className="text-xl font-extrabold text-blue-600 mt-1">
                      {formatRupiah(vehicle.price)}
                    </p>
                  </div>

                  {/* Spec Snippet */}
                  <div className="grid grid-cols-3 gap-2 py-3 border-y border-slate-100 text-xs text-slate-600">
                    <div className="flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-slate-400" />
                      <span>{vehicle.manufactureYear}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Fuel className="w-3.5 h-3.5 text-slate-400" />
                      <span>{vehicle.variant?.fuelType}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Gauge className="w-3.5 h-3.5 text-slate-400" />
                      <span>{vehicle.variant?.transmission}</span>
                    </div>
                  </div>

                  <div className="flex gap-2 pt-1">
                    <Button variant="outline" size="sm" className="flex-1 text-xs">
                      Detail Spesifikasi
                    </Button>
                    <Button size="sm" className="flex-1 bg-blue-600 hover:bg-blue-700 text-xs">
                      Ajukan SPK / Booking
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
};
