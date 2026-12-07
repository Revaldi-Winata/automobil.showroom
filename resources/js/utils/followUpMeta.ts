import { Calendar, CalendarCheck, Car, Mail, MessageSquare, Phone, type LucideIcon } from 'lucide-react';
import type { FollowUpMethod } from '../types/crm';

export const FOLLOW_UP_METHOD_OPTIONS: Array<{ value: FollowUpMethod; label: string }> = [
  { value: 'WHATSAPP_CHAT', label: 'WhatsApp' },
  { value: 'PHONE_CALL', label: 'Telepon' },
  { value: 'SHOWROOM_VISIT', label: 'Temu Showroom' },
  { value: 'TEST_DRIVE_SESSION', label: 'Test Drive' },
  { value: 'EMAIL_OFFER', label: 'Penawaran Email' },
];

export const getFollowUpMethodMeta = (
  method?: string,
): { label: string; variant: 'success' | 'info' | 'secondary' | 'warning' | 'outline'; icon: LucideIcon } => {
  switch (method) {
    case 'WHATSAPP_CHAT':
      return { label: 'WhatsApp', variant: 'success', icon: MessageSquare };
    case 'PHONE_CALL':
      return { label: 'Telepon', variant: 'info', icon: Phone };
    case 'SHOWROOM_VISIT':
      return { label: 'Temu Showroom', variant: 'secondary', icon: Car };
    case 'TEST_DRIVE_SESSION':
      return { label: 'Test Drive', variant: 'warning', icon: Calendar };
    case 'EMAIL_OFFER':
      return { label: 'Penawaran Email', variant: 'outline', icon: Mail };
    default:
      return { label: 'Tindak Lanjut', variant: 'outline', icon: CalendarCheck };
  }
};

export const getFollowUpDueStatus = (
  scheduledDateStr: string,
  isCompleted?: boolean,
): { label: string; variant: 'success' | 'destructive' | 'warning' | 'secondary' } => {
  if (isCompleted) return { label: 'Selesai', variant: 'success' };

  const now = new Date();
  const scheduled = new Date(scheduledDateStr);
  if (scheduled < now) return { label: 'Terlambat', variant: 'destructive' };

  const isToday =
    scheduled.getDate() === now.getDate() &&
    scheduled.getMonth() === now.getMonth() &&
    scheduled.getFullYear() === now.getFullYear();

  return isToday
    ? { label: 'Hari Ini', variant: 'warning' }
    : { label: 'Mendatang', variant: 'secondary' };
};

export const formatActivityDateTime = (dateStr: string, language = 'id'): string =>
  new Date(dateStr).toLocaleDateString(language === 'id' ? 'id-ID' : 'en-US', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
