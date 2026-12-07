import { useQuery } from '@tanstack/react-query';
import axios from 'axios';
import { catalogVehicles, type CatalogVehicle } from '../pages/public/CatalogPage';

const fuelMap: Record<string, CatalogVehicle['fuel']> = {
  PETROL: 'Bensin',
  DIESEL: 'Diesel',
  HYBRID: 'Hybrid',
  ELECTRIC: 'Listrik',
};

const formatRupiah = (val: number) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(val);

function mapApiVehicle(v: any): CatalogVehicle {
  const brandName = v?.variant?.model?.brand?.name ?? v?.brand ?? 'AutoMobil';
  const modelName = v?.variant?.model?.name ?? '';
  const variantName = v?.variant?.name ?? '';
  const fullName = [brandName, modelName, variantName].filter(Boolean).join(' ').trim() || v?.name || 'Unit Showroom';
  const price = Number(v?.price ?? v?.selling_price ?? v?.sellingPrice ?? v?.variant?.base_price ?? 0) || 350000000;
  const rawFuel = String(v?.variant?.fuel_type ?? v?.variant?.fuelType ?? 'PETROL').toUpperCase();
  const rawCat = String(v?.variant?.model?.category ?? 'SUV').toUpperCase();
  const category: CatalogVehicle['category'] =
    rawCat.includes('MPV') ? 'MPV' : rawCat.includes('EV') || rawFuel === 'ELECTRIC' ? 'EV' : rawCat.includes('CITY') || rawCat.includes('HATCH') ? 'City Car' : 'SUV';

  const primaryPhoto =
    v?.photos?.find((p: any) => p.is_primary || p.isPrimary)?.photo_url ??
    v?.photos?.[0]?.photo_url ??
    v?.primary_photo_url ??
    '/images/showroom/hyundai-ioniq5.jpg';

  return {
    id: String(v.id),
    name: fullName,
    brand: brandName,
    category,
    year: Number(v?.manufacture_year ?? v?.year ?? v?.variant?.year ?? 2023),
    price,
    priceFormatted: formatRupiah(price),
    mileage: `${Number(v?.odometer ?? v?.mileage ?? 10000).toLocaleString('id-ID')} km`,
    transmission: String(v?.variant?.transmission ?? 'Automatic'),
    fuel: fuelMap[rawFuel] ?? 'Bensin',
    engineCapacity: v?.variant?.engine_capacity ? `${v.variant.engine_capacity} cc` : '1.500 cc',
    seatCapacity: Number(v?.variant?.seat_capacity ?? 5),
    color: v?.color ?? 'Putih',
    bpkbStatus: v?.bpkb_status === 'IN_HAND' ? 'BPKB Ready (In Hand)' : 'BPKB Terverifikasi',
    stnkStatus: v?.stnk_status === 'EXPIRED' ? 'STNK Perlu Perpanjang' : 'STNK Aktif',
    badge: v?.condition_type === 'BRAND_NEW' ? 'Baru' : 'Certified',
    image: primaryPhoto,
    features: ['Inspeksi 150+ Titik', 'Riwayat Servis Resmi', 'Garansi Mesin 1 Tahun'],
  };
}

export function usePublicVehicles() {
  return useQuery<CatalogVehicle[]>({
    queryKey: ['public-vehicles'],
    queryFn: async () => {
      const res = await axios.get('/api/vehicles', { params: { status: 'AVAILABLE' } });
      const items = Array.isArray(res.data?.data) ? res.data.data : Array.isArray(res.data) ? res.data : [];
      if (items.length === 0) return catalogVehicles;
      return items.map(mapApiVehicle);
    },
    initialData: catalogVehicles,
    staleTime: 1000 * 60 * 2,
  });
}
