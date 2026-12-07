import React from 'react';
import { Card, CardContent } from '../ui/card';
import { Users, UserCheck, UserX, ShieldCheck } from 'lucide-react';

interface UserStatsCardsProps {
  total: number;
  activeCount: number;
  inactiveCount: number;
  adminCount: number;
}

export const UserStatsCards: React.FC<UserStatsCardsProps> = ({
  total,
  activeCount,
  inactiveCount,
  adminCount,
}) => {
  const items = [
    { label: 'Total Pengguna', value: total, sub: 'Terdaftar di sistem', icon: Users, tone: 'text-flush-orange-600 bg-flush-orange-50 border-flush-orange-200' },
    { label: 'Akun Aktif', value: activeCount, sub: 'Dapat mengakses sistem', icon: UserCheck, tone: 'text-emerald-600 bg-emerald-50 border-emerald-200' },
    { label: 'Akun Nonaktif', value: inactiveCount, sub: 'Akses ditangguhkan', icon: UserX, tone: 'text-rose-600 bg-rose-50 border-rose-200' },
    { label: 'Administrator', value: adminCount, sub: 'Hak akses penuh', icon: ShieldCheck, tone: 'text-stone-700 bg-stone-100 border-stone-200' },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <Card key={item.label} className="rounded-xl border-border bg-card">
            <CardContent className="p-5 flex items-start justify-between gap-3">
              <div className="space-y-1">
                <p className="text-xs font-medium text-muted-foreground">{item.label}</p>
                <p className="text-2xl font-semibold font-mono tabular-nums text-foreground">{item.value}</p>
                <p className="text-xs text-muted-foreground">{item.sub}</p>
              </div>
              <div className={`h-9 w-9 rounded-lg border flex items-center justify-center shrink-0 ${item.tone}`}>
                <Icon className="h-4 w-4" strokeWidth={1.75} />
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
};
