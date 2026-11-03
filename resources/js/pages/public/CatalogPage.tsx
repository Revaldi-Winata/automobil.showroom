import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useLanguage } from '../../context/LanguageContext';
import { vehicleApi } from '../../services/api';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Badge } from '../../components/ui/badge';
import { Card, CardContent } from '../../components/ui/card';
import { Separator } from '../../components/ui/separator';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../components/ui/select';
import {
  Car,
  Search,
  Fuel,
  Gauge,
  RotateCcw,
} from 'lucide-react';
import { TransmissionType, FuelType, VehicleStatus } from '../../types/vehicle';

export const CatalogPage: React.FC = () => {
  const { t } = useLanguage();

  const [search, setSearch] = useState('');
  const [selectedBrand, setSelectedBrand] = useState<number | undefined>(undefined);
  const [selectedTransmission, setSelectedTransmission] = useState<TransmissionType | undefined>(undefined);
  const [selectedFuel, setSelectedFuel] = useState<FuelType | undefined>(undefined);
  const [minPrice, setMinPrice] = useState<string>('');
  const [maxPrice, setMaxPrice] = useState<string>('');

  // Fetch brands for filter buttons
  const { data: brandsData } = useQuery({
    queryKey: ['brands'],
    queryFn: () => vehicleApi.getBrands(),
  });

  // Fetch vehicles with filters
  const { data: vehiclesData, isLoading } = useQuery({
    queryKey: ['catalog-vehicles', search, selectedBrand, selectedTransmission, selectedFuel, minPrice, maxPrice],
    queryFn: () =>
      vehicleApi.getVehicles({
        search: search || undefined,
        brandId: selectedBrand,
        transmission: selectedTransmission,
        fuelType: selectedFuel,
        minPrice: minPrice ? Number(minPrice) : undefined,
        maxPrice: maxPrice ? Number(maxPrice) : undefined,
        limit: 24,
      }),
  });

  const brands = brandsData?.data || [];
  const vehicles = vehiclesData?.data?.items || [];
  const total = vehiclesData?.data?.meta?.total || 0;

  const resetFilters = () => {
    setSearch('');
    setSelectedBrand(undefined);
    setSelectedTransmission(undefined);
    setSelectedFuel(undefined);
    setMinPrice('');
    setMaxPrice('');
  };

  const getStatusBadgeClass = (status: VehicleStatus) => {
    switch (status) {
      case 'AVAILABLE':
        return 'bg-emerald-600/90 text-[#FAFAFA] border-emerald-400/40 shadow-sm';
      case 'RESERVED':
        return 'bg-amber-600/90 text-[#FAFAFA] border-amber-400/40 shadow-sm';
      case 'SOLD':
        return 'bg-zinc-600/90 text-[#FAFAFA] border-zinc-500/40 shadow-sm';
      case 'INACTIVE':
        return 'bg-rose-600/90 text-[#FAFAFA] border-rose-400/40 shadow-sm';
      default:
        return 'bg-muted text-muted-foreground border-border';
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Catalog Header */}
      <div className="space-y-2 border-b pb-6">
        <Badge variant="outline" className="font-mono text-[10px] uppercase">
          {t('catalog.officialBadge')}
        </Badge>
        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
          {t('catalog.title')}
        </h1>
        <p className="text-sm text-muted-foreground max-w-2xl">
          {t('catalog.subtitle')}
        </p>
      </div>

      {/* Filter and Search Bar */}
      <div className="p-6 rounded-[24px] bg-card border border-border shadow-sm space-y-5">
        {/* Search Input Row */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-3 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder={t('catalog.searchPlaceholder')}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-10 h-10 rounded-[12px] text-xs"
            />
          </div>

          {(selectedBrand || selectedTransmission || selectedFuel || minPrice || maxPrice || search) && (
            <Button
              variant="outline"
              size="sm"
              onClick={resetFilters}
              className="rounded-[12px] h-10 text-xs font-semibold gap-1.5"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              {t('common.reset')}
            </Button>
          )}
        </div>

        {/* Filter Selects & Inputs Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 pt-3 border-t">
          {/* Brand Select */}
          <div className="space-y-1.5">
            <label className="text-[11px] font-mono text-muted-foreground uppercase font-bold">
              {t('catalog.brand')}
            </label>
            <Select
              value={selectedBrand !== undefined ? String(selectedBrand) : 'ALL'}
              onValueChange={(val) => setSelectedBrand(val === 'ALL' ? undefined : Number(val))}
            >
              <SelectTrigger className="h-9 rounded-[12px] text-xs">
                <SelectValue placeholder={t('common.all')} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL" className="text-xs">{t('common.all')}</SelectItem>
                {brands.map((b) => (
                  <SelectItem key={b.id} value={String(b.id)} className="text-xs">
                    {b.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Transmission Select */}
          <div className="space-y-1.5">
            <label className="text-[11px] font-mono text-muted-foreground uppercase font-bold">
              {t('catalog.transmission')}
            </label>
            <Select
              value={selectedTransmission || 'ALL'}
              onValueChange={(val) => setSelectedTransmission(val === 'ALL' ? undefined : (val as TransmissionType))}
            >
              <SelectTrigger className="h-9 rounded-[12px] text-xs">
                <SelectValue placeholder={t('common.all')} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL" className="text-xs">{t('common.all')}</SelectItem>
                {(['MANUAL', 'AUTOMATIC', 'CVT', 'DUAL_CLUTCH'] as TransmissionType[]).map((tr) => (
                  <SelectItem key={tr} value={tr} className="text-xs">
                    {tr}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Fuel Type Select */}
          <div className="space-y-1.5">
            <label className="text-[11px] font-mono text-muted-foreground uppercase font-bold">
              {t('catalog.fuelType')}
            </label>
            <Select
              value={selectedFuel || 'ALL'}
              onValueChange={(val) => setSelectedFuel(val === 'ALL' ? undefined : (val as FuelType))}
            >
              <SelectTrigger className="h-9 rounded-[12px] text-xs">
                <SelectValue placeholder={t('common.all')} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL" className="text-xs">{t('common.all')}</SelectItem>
                {(['PETROL', 'DIESEL', 'HYBRID', 'ELECTRIC'] as FuelType[]).map((f) => (
                  <SelectItem key={f} value={f} className="text-xs">
                    {f}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Price Range */}
          <div className="space-y-1.5">
            <label className="text-[11px] font-mono text-muted-foreground uppercase font-bold">
              {t('catalog.priceRange')}
            </label>
            <div className="flex items-center gap-2">
              <Input
                type="number"
                placeholder="Min"
                value={minPrice}
                onChange={(e) => setMinPrice(e.target.value)}
                className="rounded-[12px] h-9 text-xs font-mono"
              />
              <span className="text-xs text-muted-foreground">-</span>
              <Input
                type="number"
                placeholder="Maks"
                value={maxPrice}
                onChange={(e) => setMaxPrice(e.target.value)}
                className="rounded-[12px] h-9 text-xs font-mono"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Result Meta Bar */}
      <div className="flex items-center justify-between text-xs text-muted-foreground font-mono">
        <span>{t('catalog.showingUnits')}: {vehicles.length} / {total}</span>
      </div>

      {/* Vehicles Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-96 rounded-[24px] bg-muted/60 animate-pulse border border-border" />
          ))}
        </div>
      ) : vehicles.length === 0 ? (
        <div className="text-center py-20 rounded-[28px] border border-dashed border-border p-8 space-y-3">
          <Car className="h-12 w-12 mx-auto text-muted-foreground/40" />
          <h3 className="text-lg font-bold">{t('catalog.noVehicles')}</h3>
          <p className="text-xs text-muted-foreground max-w-sm mx-auto">
            {t('catalog.noVehiclesDesc')}
          </p>
          <Button variant="outline" size="sm" onClick={resetFilters} className="rounded-[10px] text-xs">
            {t('common.reset')}
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {vehicles.map((car) => (
            <Card
              key={car.id}
              className="overflow-hidden rounded-[24px] border border-border hover:shadow-xl transition-all duration-300 flex flex-col justify-between group bg-card"
            >
              <div className="relative aspect-[16/10] bg-muted overflow-hidden">
                {car.primaryPhoto ? (
                  <img
                    src={car.primaryPhoto}
                    alt={car.model}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                    <Car className="h-12 w-12 opacity-30" />
                  </div>
                )}
                <div className="absolute top-3 left-3">
                  <span
                    className={`inline-flex items-center px-2.5 py-1 rounded-[8px] text-[10px] font-bold font-mono tracking-wider backdrop-blur-md border ${getStatusBadgeClass(
                      car.status
                    )}`}
                  >
                    {car.status}
                  </span>
                </div>
                <div className="absolute top-3 right-3">
                  <Badge variant="secondary" className="backdrop-blur-md bg-card/80 text-[10px] font-mono">
                    {car.manufactureYear}
                  </Badge>
                </div>
              </div>

              <CardContent className="p-5 space-y-4">
                <div>
                  <span className="text-[10px] font-mono font-bold tracking-widest text-muted-foreground uppercase block">
                    {car.brand} &bull; {car.category}
                  </span>
                  <h3 className="font-bold text-lg tracking-tight truncate group-hover:underline">
                    {car.model}
                  </h3>
                  <p className="text-xs text-muted-foreground truncate">{car.variant}</p>
                </div>

                <Separator className="my-2" />
                <div className="grid grid-cols-3 gap-2 py-1 text-[11px] font-mono text-muted-foreground">
                  <div className="flex items-center gap-1.5">
                    <Fuel className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">{car.fuelType}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Car className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">{car.transmission}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Gauge className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">{car.odometer} km</span>
                  </div>
                </div>
                <Separator className="my-2" />

                <div className="flex items-center justify-between pt-1">
                  <div>
                    <span className="text-[10px] text-muted-foreground block font-mono">{t('catalog.otrPrice')}</span>
                    <span className="text-lg font-extrabold tracking-tight font-mono">
                      Rp {car.price.toLocaleString('id-ID')}
                    </span>
                  </div>
                  <Button asChild size="sm" className="rounded-[14px] text-xs h-9 px-4 font-semibold">
                    <Link to={`/vehicles/${car.id}`}>{t('catalog.specifications')}</Link>
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};
