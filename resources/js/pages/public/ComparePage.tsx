import React, { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Scale } from 'lucide-react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../components/ui/select';
import { catalogVehicles } from './CatalogPage';

export const ComparePage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const initialA = searchParams.get('unit') || catalogVehicles[0].id;
  const [unitAId, setUnitAId] = useState(initialA);
  const [unitBId, setUnitBId] = useState(catalogVehicles[1].id);

  const unitA = useMemo(
    () => catalogVehicles.find((v) => v.id === unitAId) ?? catalogVehicles[0],
    [unitAId]
  );
  const unitB = useMemo(
    () => catalogVehicles.find((v) => v.id === unitBId) ?? catalogVehicles[1],
    [unitBId]
  );

  const rows = [
    { label: 'Harga Cash', a: unitA.priceFormatted, b: unitB.priceFormatted },
    { label: 'Kategori', a: unitA.category, b: unitB.category },
    { label: 'Tahun', a: String(unitA.year), b: String(unitB.year) },
    { label: 'Odometer', a: unitA.mileage, b: unitB.mileage },
    { label: 'Transmisi', a: unitA.transmission, b: unitB.transmission },
    { label: 'Bahan Bakar', a: unitA.fuel, b: unitB.fuel },
    { label: 'Kapasitas Mesin', a: unitA.engineCapacity, b: unitB.engineCapacity },
    { label: 'Kapasitas Kursi', a: `${unitA.seatCapacity} Kursi`, b: `${unitB.seatCapacity} Kursi` },
    { label: 'Legalitas', a: unitA.bpkbStatus, b: unitB.bpkbStatus },
  ];

  return (
    <div className="bg-[#FAFAF9] pb-20">
      <section className="relative h-[50vh] min-h-[420px] pt-28 pb-12 px-4 sm:px-6 flex items-end bg-[#141210] text-white overflow-hidden">
        <img
          src="/images/showroom/hyundai-ioniq5.jpg"
          alt="Komparasi Unit"
          fetchPriority="high"
          decoding="async"
          className="absolute inset-0 h-full w-full object-cover object-center"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#141210] via-[#141210]/70 to-[#141210]/40"
        />
        <div className="relative z-10 mx-auto max-w-6xl w-full space-y-3">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-flush-orange-400">
            Layanan · Komparasi
          </p>
          <h1 className="text-3xl sm:text-5xl font-bold tracking-[-0.03em] text-white leading-[1.08]">
            Bandingkan <span className="text-flush-orange-500">Unit &amp; Harga.</span>
          </h1>
          <p className="text-sm text-stone-300 max-w-xl leading-relaxed">
            Evaluasi spesifikasi, odometer, dan harga antar unit showroom secara berdampingan.
          </p>
        </div>
      </section>

      <div className="relative pt-14 px-4 sm:px-6 overflow-hidden">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
          <div
            className="absolute inset-0 opacity-55"
            style={{
              backgroundImage: 'radial-gradient(#d6d3d1 1.25px, transparent 1.25px)',
              backgroundSize: '24px 24px',
            }}
          />
          <div className="absolute top-16 -right-16 h-64 w-64 rounded-full border-[16px] border-flush-orange-500/15" />
          <div className="absolute bottom-16 -left-16 h-52 w-52 rounded-full bg-flush-orange-400/12" />
        </div>

        <div className="relative z-10 mx-auto max-w-6xl space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {[
              { label: 'Unit Pertama', val: unitAId, set: setUnitAId, unit: unitA },
              { label: 'Unit Pembanding', val: unitBId, set: setUnitBId, unit: unitB },
            ].map((slot) => (
              <div key={slot.label} className="rounded-3xl bg-white border border-stone-200 p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-flush-orange-600">
                    {slot.label}
                  </span>
                  <Scale className="h-4 w-4 text-stone-400" />
                </div>
                <Select value={slot.val} onValueChange={slot.set}>
                  <SelectTrigger className="rounded-xl">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {catalogVehicles.map((v) => (
                      <SelectItem key={v.id} value={v.id}>
                        {v.name} ({v.year})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <div className="aspect-[16/9] rounded-2xl overflow-hidden bg-stone-100">
                  <img src={slot.unit.image} alt={slot.unit.name} className="h-full w-full object-cover" />
                </div>
              </div>
            ))}
          </div>

          <div className="overflow-x-auto bg-white rounded-3xl border border-stone-200 p-6">
            <table className="w-full text-left border-y border-stone-200">
              <thead>
                <tr className="border-b border-stone-200 text-xs font-semibold uppercase tracking-wider text-stone-500">
                  <th className="py-3.5 px-3">Spesifikasi</th>
                  <th className="py-3.5 px-3 text-stone-900">{unitA.name}</th>
                  <th className="py-3.5 px-3 text-stone-900">{unitB.name}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-200 text-sm">
                {rows.map((r) => (
                  <tr key={r.label}>
                    <td className="py-3.5 px-3 text-xs font-medium text-stone-500">{r.label}</td>
                    <td className="py-3.5 px-3 font-semibold text-stone-900 tabular-nums">{r.a}</td>
                    <td className="py-3.5 px-3 font-semibold text-stone-900 tabular-nums">{r.b}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
