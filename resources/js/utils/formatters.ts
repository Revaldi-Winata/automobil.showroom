export function formatCurrency(val: number | string, language = 'id'): string {
  return new Intl.NumberFormat(language === 'id' ? 'id-ID' : 'en-US', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(Number(val) || 0);
}

export function formatDate(isoString?: string | null, language = 'id'): string {
  if (!isoString) return '-';
  try {
    return new Date(isoString).toLocaleDateString(
      language === 'id' ? 'id-ID' : 'en-US',
      { dateStyle: 'medium' }
    );
  } catch {
    return isoString;
  }
}

export function formatVehicleLabel(vehicle?: {
  brand?: string | { name?: string } | null;
  model?: string | { name?: string } | null;
  variant?: string | { name?: string } | null;
} | null): string {
  if (!vehicle) return 'Unit Kendaraan';
  const brand = typeof vehicle.brand === 'object' ? vehicle.brand?.name : vehicle.brand;
  const model = typeof vehicle.model === 'object' ? vehicle.model?.name : vehicle.model;
  const variant = typeof vehicle.variant === 'object' ? vehicle.variant?.name : vehicle.variant;
  const label = [brand, model, variant].filter(Boolean).join(' ').trim();
  return label || 'Unit Kendaraan';
}
