import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { vehicleApi } from '../../../services/api';
import { MasterDataTab } from './MasterDataTab';
import {
  Cpu,
  Car,
} from 'lucide-react';

export const MasterDataPage: React.FC = () => {
  // Fetch Variants
  const { data: variantsData } = useQuery({
    queryKey: ['variants-list'],
    queryFn: () => vehicleApi.getVariants(),
  });

  // Fetch Brands
  const { data: brandsData } = useQuery({
    queryKey: ['brands-list'],
    queryFn: () => vehicleApi.getBrands(),
  });

  // Fetch Models
  const { data: modelsData } = useQuery({
    queryKey: ['models-list'],
    queryFn: () => vehicleApi.getModels(),
  });

  const variants = variantsData?.data || [];
  const brands = brandsData?.data || [];
  const models = modelsData?.data || [];

  // Telemetry Counts
  const totalBrands = brands.length;
  const totalVariants = variants.length;

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-foreground">
            Master Mobil
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Data acuan dasar katalog otomotif: Merek Pabrikan (Brand), Model Seri, dan Varian spesifikasi mesin serta transmisi.
          </p>
        </div>
      </div>

      {/* 2 Focused KPI Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <div className="p-4 rounded-[16px] bg-card border border-border/70 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Merek Pabrikan Terdaftar</span>
            <div className="h-8 w-8 rounded-[8px] bg-primary/10 text-primary flex items-center justify-center">
              <Car className="h-4 w-4" />
            </div>
          </div>
          <div className="text-2xl font-black font-mono text-foreground mt-2">{totalBrands}</div>
          <span className="text-[11px] text-muted-foreground">Toyota, Honda, Mitsubishi, Hyundai, BMW, dll.</span>
        </div>

        <div className="p-4 rounded-[16px] bg-card border border-border/70 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Varian Teknis Terdaftar</span>
            <div className="h-8 w-8 rounded-[8px] bg-emerald-500/10 text-emerald-600 flex items-center justify-center">
              <Cpu className="h-4 w-4" />
            </div>
          </div>
          <div className="text-2xl font-black font-mono text-foreground mt-2">{totalVariants}</div>
          <span className="text-[11px] text-emerald-600 font-medium">Spesifikasi mesin, transmisi, & bahan bakar</span>
        </div>
      </div>

      {/* Master Data Tab Component with explicit ID column */}
      <MasterDataTab variants={variants} brands={brands} models={models} />
    </div>
  );
};
export default MasterDataPage;
