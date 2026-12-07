import React, { useMemo } from 'react';
import { BookingItem } from '../../types/sales';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Lock, CheckCircle2, XCircle, FileText } from 'lucide-react';

interface BookingStatsCardsProps {
  bookings: BookingItem[];
}

export const BookingStatsCards: React.FC<BookingStatsCardsProps> = ({ bookings }) => {
  const stats = useMemo(() => {
    const total = bookings.length;
    const confirmed = bookings.filter((b) => b.status === 'CONFIRMED').length;
    const converted = bookings.filter((b) => b.status === 'CONVERTED_TO_ORDER').length;
    const cancelled = bookings.filter((b) => b.status === 'CANCELLED' || b.status === 'EXPIRED').length;
    return { total, confirmed, converted, cancelled };
  }, [bookings]);

  const cards = [
    { label: 'Total Booking', value: stats.total, icon: FileText },
    { label: 'Terkunci (RESERVED)', value: stats.confirmed, icon: Lock },
    { label: 'Konversi SPK', value: stats.converted, icon: CheckCircle2 },
    { label: 'Batal / Kedaluwarsa', value: stats.cancelled, icon: XCircle },
  ];

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
      {cards.map(({ label, value, icon: Icon }) => (
        <Card key={label}>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              {label}
            </CardTitle>
            <Icon className="h-4 w-4 text-flush-orange-600" strokeWidth={1.75} />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold font-mono tabular-nums text-foreground">{value}</div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
};
