export type CustomerBadgeVariant = 'default' | 'secondary' | 'destructive' | 'outline' | 'success' | 'warning' | 'info';

export interface StatusDisplay {
  label: string;
  variant: CustomerBadgeVariant;
}

const STATUS_MAP: Record<string, StatusDisplay> = {
  // General & Bookings
  PENDING: { label: 'Menunggu', variant: 'warning' },
  REQUESTED: { label: 'Menunggu', variant: 'warning' },
  ACTIVE: { label: 'Aktif', variant: 'info' },
  CONFIRMED: { label: 'Dikonfirmasi', variant: 'info' },
  IN_PROGRESS: { label: 'Berlangsung', variant: 'info' },
  COMPLETED: { label: 'Selesai', variant: 'success' },
  CANCELLED: { label: 'Dibatalkan', variant: 'destructive' },
  EXPIRED: { label: 'Kedaluwarsa', variant: 'secondary' },

  // Quotations & Sales Orders
  DRAFT: { label: 'Draf', variant: 'secondary' },
  SENT: { label: 'Terkirim', variant: 'info' },
  APPROVED: { label: 'Disetujui', variant: 'success' },
  REJECTED: { label: 'Ditolak', variant: 'destructive' },
  PENDING_PAYMENT: { label: 'Menunggu Pembayaran', variant: 'warning' },
  PAYMENT_VERIFIED: { label: 'Pembayaran Terverifikasi', variant: 'info' },
  FINANCING_APPROVED: { label: 'Kredit Disetujui', variant: 'info' },
  VEHICLE_ALLOCATED: { label: 'Unit Dialokasikan', variant: 'info' },
  INSPECTION_PENDING: { label: 'Inspeksi PDI', variant: 'warning' },
  READY_FOR_DELIVERY: { label: 'Siap Serah Terima', variant: 'info' },
  PAID: { label: 'Lunas', variant: 'success' },
  DELIVERED: { label: 'Selesai', variant: 'success' },
  REFUNDED: { label: 'Dikembalikan', variant: 'secondary' },

  // Financing
  SUBMITTED: { label: 'Diajukan', variant: 'warning' },
  SURVEY_IN_PROGRESS: { label: 'Proses Survei', variant: 'info' },
  UNDER_REVIEW: { label: 'Dalam Tinjauan', variant: 'info' },
  DISBURSED: { label: 'Cair', variant: 'success' },

  // Handover
  SCHEDULED: { label: 'Terjadwal', variant: 'info' },
  RESCHEDULED: { label: 'Dijadwalkan Ulang', variant: 'warning' },

  // Trade-In
  PENDING_INSPECTION: { label: 'Menunggu Inspeksi', variant: 'warning' },
  APPRAISING: { label: 'Sedang Dinilai', variant: 'info' },
  APPRAISED: { label: 'Sudah Dinilai', variant: 'info' },
  ACCEPTED: { label: 'Disetujui', variant: 'success' },

  // Workshop WorkOrder
  TICKET_REGISTERED: { label: 'Antrean', variant: 'warning' },
  REGISTERED: { label: 'Antrean', variant: 'warning' },
  VEHICLE_IN_PIT: { label: 'Masuk Pit', variant: 'info' },
  INSPECTION_DIAGNOSING: { label: 'Diagnosa', variant: 'info' },
  ESTIMATION_APPROVED: { label: 'Estimasi Disetujui', variant: 'info' },
  WAITING_PAYMENT_APPROVAL: { label: 'Menunggu Pembayaran', variant: 'warning' },
  PAID_READY_TO_EXECUTE: { label: 'Siap Dikerjakan', variant: 'info' },
  CLOSED: { label: 'Selesai', variant: 'success' },
  CHECKED_IN: { label: 'Check-In Bengkel', variant: 'info' },

  // Payments
  PENDING_VERIFICATION: { label: 'Menunggu Verifikasi', variant: 'warning' },
  VERIFIED: { label: 'Terverifikasi', variant: 'success' },
};

export function mapCustomerStatus(status?: string | null): StatusDisplay {
  const key = (status || '').toUpperCase().trim();
  return STATUS_MAP[key] || { label: key || 'Menunggu', variant: 'outline' };
}

export function formatCustomerRupiah(val?: number | string | null): string {
  return `Rp ${(Number(val) || 0).toLocaleString('id-ID')}`;
}

export function formatCustomerDate(iso?: string | null, withTime = false): string {
  if (!iso) return '-';
  try {
    return new Date(iso).toLocaleString('id-ID', {
      dateStyle: 'medium',
      ...(withTime ? { timeStyle: 'short' } : {}),
    });
  } catch {
    return iso;
  }
}

export function getCustomerVehicleTitle(v: any): string {
  if (!v) return 'Unit Kendaraan';
  const brand = v.variant?.model?.brand?.name || (typeof v.brand === 'string' ? v.brand : v.brand?.name) || '';
  const model = v.variant?.model?.name || (typeof v.model === 'string' ? v.model : v.model?.name) || '';
  const variant = v.variant?.name || (typeof v.variant === 'string' ? v.variant : '') || '';
  const year = v.manufacture_year || v.year || '';
  return `${brand} ${model} ${variant} ${year}`.trim() || 'Unit Kendaraan';
}
