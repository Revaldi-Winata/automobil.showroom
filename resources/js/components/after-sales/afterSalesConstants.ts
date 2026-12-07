export type ChecklistKey =
  | 'cleanliness'
  | 'toolKit'
  | 'registrationDoc'
  | 'duplicateKeys'
  | 'manualBook'
  | 'firstAidKit'
  | 'fuelQuarter'
  | 'featureDemo'
  | 'physicalInspection'
  | 'signCustomer';

export interface VehicleSummaryDTO {
  id: number;
  vin: string;
  color: string;
  plateNumber?: string | null;
  variant?: {
    name: string;
    model?: { name: string; brand?: { name: string } | null } | null;
  } | null;
}

export interface VehicleHandoverDTO {
  id: number;
  salesOrderId: number;
  vehicleId: number;
  scheduledDate: string;
  actualHandoverDate: string | null;
  status: 'SCHEDULED' | 'RESCHEDULED' | 'COMPLETED';
  checklistDocument: string | null;
  customerSignUrl: string | null;
  notes: string | null;
  salesOrder?: {
    id: number;
    orderNumber: string;
    status: string;
    customer?: { id: number; fullName: string; phone: string | null } | null;
  } | null;
  vehicle?: VehicleSummaryDTO | null;
}

export interface WarrantyDTO {
  id: number;
  vehicleId: number;
  warrantyCode: string;
  durationMonths: number;
  maxMileage: number;
  startDate: string;
  endDate: string;
  status: 'ACTIVE' | 'EXPIRED' | 'VOID';
  terms: string;
  vehicle?: VehicleSummaryDTO | null;
}

export interface ServiceReminderDTO {
  id: number;
  customerId: number;
  reminderDate: string;
  serviceMileage: number;
  reminderNotes: string;
  isSent: boolean;
  customer?: { id: number; fullName: string; phone: string | null } | null;
}

export interface AfterSalesSummaryDTO {
  totalCompleted: number;
  totalScheduled: number;
  scheduledHandovers: number;
  activeWarranties: number;
  pendingReminders: number;
}

export const PAGE_SIZE = 10;

export const HANDOVER_CHECKLIST_ITEMS: ReadonlyArray<{
  key: ChecklistKey;
  docLabel: string;
  inspectionLabel: string;
}> = [
  { key: 'cleanliness', docLabel: 'Kebersihan Interior & Eksterior (Poles)', inspectionLabel: 'Kebersihan interior & poles eksterior unit kendaraan sempurna' },
  { key: 'toolKit', docLabel: 'Tool Kit & Dongkrak Darurat Lengkap', inspectionLabel: 'Perlengkapan darurat (Tool kit, dongkrak, segitiga pengaman) lengkap' },
  { key: 'registrationDoc', docLabel: 'Faktur, STNK / Surat Jalan Sementara', inspectionLabel: 'Dokumen legalitas fisik (Faktur asli, STNK / Surat Jalan) terverifikasi' },
  { key: 'duplicateKeys', docLabel: 'Kunci Cadangan Asli (2 Set)', inspectionLabel: 'Kunci kontak cadangan (2 unit remote/smart key) diserahkan lengkap' },
  { key: 'manualBook', docLabel: 'Buku Manual & Buku Servis Resmi', inspectionLabel: 'Buku manual kepemilikan dan buku riwayat servis resmi dealer' },
  { key: 'firstAidKit', docLabel: 'Kotak P3K & Segitiga Pengaman', inspectionLabel: 'Kotak P3K standar keselamatan kendaraan bermotor' },
  { key: 'fuelQuarter', docLabel: 'Bahan Bakar Minimal Seperempat Tangki', inspectionLabel: 'Bahan bakar unit minimal terisi 1/4 tangki sebelum serah terima' },
  { key: 'featureDemo', docLabel: 'Demonstrasi Fitur & Edukasi Konsumen', inspectionLabel: 'Edukasi dan demonstrasi seluruh fitur kemudi & infotainment kepada pemilik' },
  { key: 'physicalInspection', docLabel: 'Inspeksi Fisik Bodi & Cat Bebas Baret', inspectionLabel: 'Pemeriksaan fisik bersama bodi bebas baret & interior bebas cacat' },
  { key: 'signCustomer', docLabel: 'Tanda Tangan Tanda Terima Konsumen', inspectionLabel: 'Verifikasi identitas dan tanda tangan penerimaan unit oleh pemilik' },
];

export const INITIAL_CHECKLIST: Record<ChecklistKey, boolean> = {
  cleanliness: false, toolKit: false, registrationDoc: false, duplicateKeys: false, manualBook: false,
  firstAidKit: false, fuelQuarter: false, featureDemo: false, physicalInspection: false, signCustomer: false,
};

export function getHandoverStatusBadge(status: VehicleHandoverDTO['status']): {
  variant: 'success' | 'warning' | 'info';
  label: string;
} {
  if (status === 'COMPLETED') return { variant: 'success', label: 'Selesai' };
  if (status === 'RESCHEDULED') return { variant: 'warning', label: 'Dijadwalkan Ulang' };
  return { variant: 'info', label: 'Dijadwalkan' };
}

export function getWarrantyStatusBadge(status: WarrantyDTO['status']): {
  variant: 'success' | 'warning' | 'destructive';
  label: string;
} {
  if (status === 'ACTIVE') return { variant: 'success', label: 'Aktif' };
  if (status === 'EXPIRED') return { variant: 'warning', label: 'Kedaluwarsa' };
  return { variant: 'destructive', label: 'Dibatalkan' };
}

export function getVisiblePages(current: number, total: number): number[] {
  if (total <= 5) return Array.from({ length: total }, (_, i) => i + 1);
  const start = Math.max(1, Math.min(current - 2, total - 4));
  return Array.from({ length: 5 }, (_, i) => start + i);
}

export const HANDOVER_MUTATION_ROLES = ['ADMIN', 'MANAGEMENT', 'SALES_MANAGER', 'SALES', 'INVENTORY_STAFF'];
export const REMINDER_MUTATION_ROLES = ['ADMIN', 'MANAGEMENT', 'SALES_MANAGER', 'SALES', 'WORKSHOP_STAFF'];

export function extractAfterSalesError(err: any, fallback: string): string {
  const status = err?.response?.status;
  if (status === 403) return 'Anda tidak memiliki izin untuk melakukan aksi ini.';
  if (status === 404) return 'Data tidak ditemukan.';
  if (status === 429) return 'Terlalu banyak permintaan. Tunggu beberapa saat lalu coba lagi.';
  return err?.response?.data?.message || err?.message || fallback;
}
