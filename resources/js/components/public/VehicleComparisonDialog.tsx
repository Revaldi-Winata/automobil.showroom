import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { aiApi, vehicleApi } from '../../services/api';
import { useLanguage } from '../../context/LanguageContext';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '../ui/dialog';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import {
  Columns,
  Loader2,
  ShieldCheck,
} from 'lucide-react';

interface VehicleComparisonDialogProps {
  currentVehicleId?: number;
  triggerButton?: React.ReactNode;
}

export const VehicleComparisonDialog: React.FC<VehicleComparisonDialogProps> = ({
  currentVehicleId,
  triggerButton,
}) => {
  const { t } = useLanguage();
  const [isOpen, setIsOpen] = useState<boolean>(false);

  // Ambil daftar mobil aktif untuk opsi pilihan komparasi
  const { data: vehiclesData } = useQuery({
    queryKey: ['comparison-available-vehicles'],
    queryFn: () => vehicleApi.getVehicles({ status: 'AVAILABLE', limit: 20 }),
    enabled: isOpen,
  });

  const availableVehicles = vehiclesData?.data?.items || [];

  // ID unit yang dipilih untuk dikomparasi (default dengan currentVehicleId jika ada)
  const [selectedIds, setSelectedIds] = useState<number[]>(() => {
    return currentVehicleId ? [currentVehicleId] : [];
  });

  // Kueri hasil komparasi via backend /api/ai/compare
  const {
    data: comparisonResult,
    isLoading: isComparing,
  } = useQuery({
    queryKey: ['ai-compare-matrix', selectedIds],
    queryFn: () => aiApi.compare({ vehicleIds: selectedIds }),
    enabled: isOpen && selectedIds.length >= 2,
  });

  const toggleSelectVehicle = (id: number) => {
    if (selectedIds.includes(id)) {
      if (selectedIds.length > 2) {
        setSelectedIds(selectedIds.filter((item) => item !== id));
      }
    } else {
      if (selectedIds.length < 4) {
        setSelectedIds([...selectedIds, id]);
      }
    }
  };

  const formatRupiah = (val: number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0,
    }).format(val);
  };

  const comparedVehicles = comparisonResult?.vehicles || [];

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        {triggerButton || (
          <Button variant="outline" size="sm" className="rounded-[12px] text-xs h-10 px-4 font-semibold">
            <Columns className="h-3.5 w-3.5 mr-1.5" />
            {t('ai.compareBtn')}
          </Button>
        )}
      </DialogTrigger>

      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto rounded-[24px] p-6">
        <DialogHeader className="space-y-1.5 pb-4 border-b border-border">
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="font-mono text-[10px] uppercase">
              AI Multi-Unit Comparator
            </Badge>
          </div>
          <DialogTitle className="text-xl sm:text-2xl font-extrabold tracking-tight">
            {t('ai.compareTitle')}
          </DialogTitle>
          <p className="text-xs text-muted-foreground">{t('ai.compareSubtitle')}</p>
        </DialogHeader>

        {/* Pemilihan Unit Mobil (2 sampai 4 unit) */}
        <div className="py-3 space-y-2">
          <p className="text-xs font-semibold text-muted-foreground">
            Pilih 2 hingga 4 unit kendaraan untuk dikomparasi berdampingan:
          </p>
          <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-thin">
            {availableVehicles.map((car: any) => {
              const isSelected = selectedIds.includes(car.id);
              return (
                <button
                  key={car.id}
                  onClick={() => toggleSelectVehicle(car.id)}
                  className={`px-3 py-1.5 rounded-[12px] text-xs font-semibold border whitespace-nowrap transition-all ${
                    isSelected
                      ? 'bg-foreground text-background border-foreground shadow-sm'
                      : 'bg-card text-muted-foreground border-border hover:bg-muted'
                  }`}
                >
                  {car.variant?.model?.brand?.name} {car.variant?.model?.name} {car.variant?.name} ({car.manufactureYear})
                </button>
              );
            })}
          </div>
        </div>

        {/* State Membandingkan */}
        {selectedIds.length < 2 ? (
          <div className="p-8 text-center text-xs text-muted-foreground bg-muted/20 rounded-[16px] border border-dashed border-border">
            Silakan pilih minimal 2 unit mobil di atas untuk menampilkan tabel perbandingan.
          </div>
        ) : isComparing ? (
          <div className="p-8 text-center text-xs text-muted-foreground">
            <Loader2 className="h-5 w-5 animate-pulse mx-auto mb-2 text-orange-600" />
            Menyusun perbandingan teknis dan analisis finansial...
          </div>
        ) : (
          <div className="space-y-6 pt-2">
            {/* AI Summary Recommendation Box */}
            {comparisonResult?.recommendationSummary && (
              <div className="p-4 rounded-[16px] border border-border bg-muted/30 flex items-start gap-3">
                <ShieldCheck className="h-5 w-5 text-emerald-500 shrink-0 mt-0.5" />
                <div className="text-xs space-y-1">
                  <p className="font-semibold text-foreground">Kesimpulan Analisis Cerdas:</p>
                  <p className="text-muted-foreground leading-relaxed">
                    {comparisonResult.recommendationSummary}
                  </p>
                </div>
              </div>
            )}

            {/* Matrix Comparison Table */}
            <div className="overflow-x-auto rounded-[16px] border border-border">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-muted/50 border-b border-border">
                    <th className="p-3.5 font-semibold text-muted-foreground uppercase text-[10px] w-1/4">
                      Parameter Komparasi
                    </th>
                    {comparedVehicles.map((car: any) => (
                      <th key={car.vehicleId} className="p-3.5 font-bold text-foreground text-center">
                        <div className="text-sm font-extrabold">{car.name}</div>
                        <Badge variant="outline" className="font-mono text-[9px] mt-1">
                          VIN: {car.vin.slice(0, 8)}...
                        </Badge>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border font-mono text-[11px]">
                  {/* Row 1: Harga OTR */}
                  <tr>
                    <td className="p-3 font-sans font-semibold text-muted-foreground">Harga Resmi OTR</td>
                    {comparedVehicles.map((car: any) => (
                      <td key={car.vehicleId} className="p-3 text-center font-bold text-emerald-500">
                        {formatRupiah(car.pricing.priceOtr)}
                      </td>
                    ))}
                  </tr>

                  {/* Row 2: Estimasi Uang Muka (DP 20%) */}
                  <tr className="bg-muted/10">
                    <td className="p-3 font-sans font-semibold text-muted-foreground">Estimasi DP (20%)</td>
                    {comparedVehicles.map((car: any) => (
                      <td key={car.vehicleId} className="p-3 text-center">
                        {formatRupiah(car.pricing.estDownPayment20)}
                      </td>
                    ))}
                  </tr>

                  {/* Row 3: Estimasi Cicilan (Tenor 36 Bulan) */}
                  <tr>
                    <td className="p-3 font-sans font-semibold text-muted-foreground">Cicilan Bulanan (3 Thn)</td>
                    {comparedVehicles.map((car: any) => (
                      <td key={car.vehicleId} className="p-3 text-center font-bold">
                        {formatRupiah(car.pricing.estMonthlyInstallment36)} / bln
                      </td>
                    ))}
                  </tr>

                  {/* Row 4: Kapasitas Mesin */}
                  <tr className="bg-muted/10">
                    <td className="p-3 font-sans font-semibold text-muted-foreground">Kapasitas Mesin</td>
                    {comparedVehicles.map((car: any) => (
                      <td key={car.vehicleId} className="p-3 text-center">
                        {car.technicalSpecs.engineCapacityCc} CC
                      </td>
                    ))}
                  </tr>

                  {/* Row 5: Tipe Transmisi */}
                  <tr>
                    <td className="p-3 font-sans font-semibold text-muted-foreground">Transmisi</td>
                    {comparedVehicles.map((car: any) => (
                      <td key={car.vehicleId} className="p-3 text-center">
                        {car.technicalSpecs.transmission}
                      </td>
                    ))}
                  </tr>

                  {/* Row 6: Jenis Bahan Bakar */}
                  <tr className="bg-muted/10">
                    <td className="p-3 font-sans font-semibold text-muted-foreground">Bahan Bakar</td>
                    {comparedVehicles.map((car: any) => (
                      <td key={car.vehicleId} className="p-3 text-center">
                        {car.technicalSpecs.fuelType}
                      </td>
                    ))}
                  </tr>

                  {/* Row 7: Catatan Kesesuaian */}
                  <tr>
                    <td className="p-3 font-sans font-semibold text-muted-foreground">Kesesuaian Penggunaan</td>
                    {comparedVehicles.map((car: any) => (
                      <td key={car.vehicleId} className="p-3 font-sans text-xs text-muted-foreground text-center">
                        {car.suitabilityNotes}
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};
