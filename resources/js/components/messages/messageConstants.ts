import { NotificationCategory } from '../../context/NotificationContext';
import { Banknote, Calendar, Car, Wrench, TrendingUp, Bell } from 'lucide-react';

export type BadgeVariant = 'default' | 'secondary' | 'outline' | 'destructive' | 'success' | 'warning' | 'danger' | 'info';

export const CATEGORY_CONFIG: Record<
  string,
  { label: string; variant: BadgeVariant; icon: typeof Bell }
> = {
  PAYMENT: { label: 'Pembayaran', variant: 'success', icon: Banknote },
  TEST_DRIVE: { label: 'Test Drive', variant: 'info', icon: Calendar },
  VEHICLE: { label: 'Unit Mobil', variant: 'warning', icon: Car },
  SERVICE: { label: 'Servis Bengkel', variant: 'secondary', icon: Wrench },
  SALES: { label: 'Penjualan', variant: 'default', icon: TrendingUp },
  SYSTEM: { label: 'Sistem', variant: 'outline', icon: Bell },
};
