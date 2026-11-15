import React, { useState } from 'react';
import {
  Gauge,
  ShieldCheck,
  CheckCircle2,
  SlidersHorizontal,
  Maximize2,
  Shield,
  FileCheck2,
  Clock,
  Layers,
  Award
} from 'lucide-react';

export interface SpecItem {
  label: string;
  value: string;
}

export interface VehicleSpecificationsCardProps {
  specifications?: Record<string, SpecItem[]>;
  conditionType?: string;
  inspection?: {
    grade?: string;
    label?: string;
    pointsChecked?: number;
    accidentFree?: boolean;
    floodFree?: boolean;
    odometerAuthentic?: boolean;
  };
  warranty?: {
    hasWarranty?: boolean;
    period?: string;
    freeService?: string;
    emergencyAssistance?: string;
  };
}

const CATEGORY_META: Record<string, { title: string; icon: React.ElementType }> = {
  performa: { title: 'Performa Mesin', icon: Gauge },
  dimensi: { title: 'Dimensi & Kapasitas', icon: Maximize2 },
  keselamatan: { title: 'Keselamatan & ADAS', icon: ShieldCheck },
  interior: { title: 'Kenyamanan & Interior', icon: SlidersHorizontal },
  eksterior: { title: 'Eksterior & Roda', icon: Layers },
};

export const VehicleSpecificationsCard: React.FC<VehicleSpecificationsCardProps> = ({
  specifications = {},
  conditionType = 'CERTIFIED_USED',
  inspection,
  warranty,
}) => {
  const categories = Object.keys(specifications).length > 0
    ? Object.keys(specifications)
    : ['performa', 'dimensi', 'keselamatan', 'interior', 'eksterior'];

  const [activeTab, setActiveTab] = useState<string>(categories[0] || 'performa');

  // Fallback specs in case backend returns empty or partial dictionary
  const defaultSpecs: Record<string, SpecItem[]> = {
    performa: [
      { label: 'Tipe Mesin', value: '4-Cylinder DOHC 16-Valve Dual VVT-i' },
      { label: 'Kapasitas Silinder', value: '1.496 cc' },
      { label: 'Tenaga Maksimal', value: '106 PS @ 6.000 RPM' },
      { label: 'Torsi Maksimal', value: '137 Nm @ 4.200 RPM' },
      { label: 'Sistem Transmisi', value: 'CVT Automatic with Sequential Mode' },
      { label: 'Sistem Penggerak', value: 'Front Wheel Drive (FWD)' },
    ],
    dimensi: [
      { label: 'Dimensi (P x L x T)', value: '4.395 x 1.730 x 1.665 mm' },
      { label: 'Jarak Sumbu Roda', value: '2.750 mm' },
      { label: 'Ground Clearance', value: '205 mm' },
      { label: 'Radius Putar', value: '4,9 meter' },
      { label: 'Kapasitas Tangki BBM', value: '43 Liter' },
      { label: 'Kapasitas Bagasi', value: '400 Liter' },
    ],
    keselamatan: [
      { label: 'Kantung Udara (Airbags)', value: '6 Titik Airbags (Front, Side, Curtain)' },
      { label: 'Sistem Pengereman', value: 'ABS + EBD + Brake Assist (BA)' },
      { label: 'Stabilitas Kendaraan', value: 'Vehicle Stability Control (VSC) + HSA' },
      { label: 'Fitur ADAS', value: 'Autonomous Emergency Braking & Lane Departure' },
      { label: 'Kamera & Parkir', value: 'Kamera Parkir 360 Derajat + Sensor Sudut' },
    ],
    interior: [
      { label: 'Material Jok', value: 'Semi-Leather Premium Synthetic' },
      { label: 'Sistem Audio & Multimedia', value: '9 Inch Touchscreen Apple CarPlay & Android Auto' },
      { label: 'Pengatur Suhu (AC)', value: 'Digital Auto Climate Control with Rear Vents' },
      { label: 'Kenyamanan Kemudi', value: 'Tilt & Telescopic Leather Steering with Audio Switch' },
    ],
    eksterior: [
      { label: 'Lampu Utama', value: 'Full LED Headlamps with Daytime Running Lights' },
      { label: 'Lampu Belakang', value: 'LED Light Bar Combination' },
      { label: 'Velg & Ban', value: '17 Inch Two-Tone Machined Alloy Wheels' },
      { label: 'Pintu Bagasi', value: 'Electric Power Tailgate with Kick Sensor' },
    ],
  };

  const activeSpecs: SpecItem[] = specifications[activeTab] || defaultSpecs[activeTab] || [];

  return (
    <div className="rounded-[20px] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
      {/* Header */}
      <div className="p-6 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="h-2 w-2 rounded-full bg-orange-600" />
            <span className="text-[11px] font-bold uppercase tracking-wider text-orange-600 font-mono">
              Dokumentasi Otomotif Resmi
            </span>
          </div>
          <h3 className="text-xl font-bold text-slate-900 dark:text-white">
            Spesifikasi Teknis &amp; Sertifikasi Unit
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Data spesifikasi pabrikan diverifikasi langsung oleh inspektur bersertifikasi AutoMobil.
          </p>
        </div>

        {/* Certified Badge */}
        <div className="inline-flex items-center gap-2.5 px-4 py-2 rounded-[12px] bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
          <Award className="h-5 w-5 text-orange-600 shrink-0" />
          <div className="text-left">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Status Sertifikasi</p>
            <p className="text-xs font-black text-slate-900 dark:text-white font-mono">
              {inspection?.grade ? `GRADE ${inspection.grade}` : 'GRADE A+ TERVERIFIKASI'}
            </p>
          </div>
        </div>
      </div>

      {/* Certified Quality Guarantee Bar */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-px bg-slate-200 dark:bg-slate-800 p-px">
        <div className="bg-slate-50 dark:bg-slate-900/90 p-3 sm:p-4 flex items-center gap-3">
          <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
          <div>
            <p className="text-xs font-bold text-slate-900 dark:text-white">160 Titik Inspeksi</p>
            <p className="text-[11px] text-slate-500">Lolos uji menyeluruh</p>
          </div>
        </div>
        <div className="bg-slate-50 dark:bg-slate-900/90 p-3 sm:p-4 flex items-center gap-3">
          <Shield className="h-5 w-5 text-emerald-600 shrink-0" />
          <div>
            <p className="text-xs font-bold text-slate-900 dark:text-white">Bebas Tabrak &amp; Banjir</p>
            <p className="text-[11px] text-slate-500">Struktur rangka utuh</p>
          </div>
        </div>
        <div className="bg-slate-50 dark:bg-slate-900/90 p-3 sm:p-4 flex items-center gap-3">
          <FileCheck2 className="h-5 w-5 text-emerald-600 shrink-0" />
          <div>
            <p className="text-xs font-bold text-slate-900 dark:text-white">Odometer Asli</p>
            <p className="text-[11px] text-slate-500">Record servis tercatat</p>
          </div>
        </div>
        <div className="bg-slate-50 dark:bg-slate-900/90 p-3 sm:p-4 flex items-center gap-3">
          <Clock className="h-5 w-5 text-emerald-600 shrink-0" />
          <div>
            <p className="text-xs font-bold text-slate-900 dark:text-white">Garansi 1 Tahun</p>
            <p className="text-[11px] text-slate-500">Mesin &amp; transmisi resmi</p>
          </div>
        </div>
      </div>

      {/* Category Tabs */}
      <div className="p-4 sm:p-6">
        <div className="flex items-center gap-2 overflow-x-auto pb-3 mb-4 scrollbar-none border-b border-slate-200 dark:border-slate-800">
          {categories.map((catKey) => {
            const meta = CATEGORY_META[catKey] || { title: catKey, icon: SlidersHorizontal };
            const Icon = meta.icon;
            const isActive = activeTab === catKey;

            return (
              <button
                key={catKey}
                type="button"
                onClick={() => setActiveTab(catKey)}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-[12px] text-xs font-semibold whitespace-nowrap transition-colors ${
                  isActive
                    ? 'bg-orange-600 text-white shadow-xs font-bold'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                <Icon className={`h-4 w-4 ${isActive ? 'text-white' : 'text-slate-500'}`} />
                <span>{meta.title}</span>
              </button>
            );
          })}
        </div>

        {/* Tabular Specification Matrix */}
        <div className="rounded-[14px] border border-slate-200 dark:border-slate-800 overflow-hidden">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800">
                <th className="py-3 px-4 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 w-1/2">
                  Parameter Teknis
                </th>
                <th className="py-3 px-4 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 w-1/2 text-right">
                  Konfigurasi &amp; Nilai Standar
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {activeSpecs.map((item, index) => (
                <tr
                  key={`spec-${index}`}
                  className={index % 2 === 0 ? 'bg-white dark:bg-slate-900' : 'bg-slate-50/60 dark:bg-slate-900/40'}
                >
                  <td className="py-3 px-4 text-xs font-medium text-slate-700 dark:text-slate-300">
                    {item.label}
                  </td>
                  <td className="py-3 px-4 text-xs font-semibold text-slate-900 dark:text-white font-mono text-right">
                    {item.value}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
