import React from 'react';
import { AlertTriangle, CalendarCheck, CheckCircle2, Clock } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import type { ActivitiesSummary } from '../../types/crm';

interface ActivityStatsCardsProps {
  summary: ActivitiesSummary;
}

export const ActivityStatsCards: React.FC<ActivityStatsCardsProps> = ({ summary }) => {
  const cards = [
    {
      title: 'Total Agenda',
      value: summary.totalCount,
      subtitle: 'Seluruh jadwal kontak terdaftar',
      icon: CalendarCheck,
    },
    {
      title: 'Janji Hari Ini',
      value: summary.todayCount,
      subtitle: 'Agenda aktif jatuh tempo hari ini',
      icon: Clock,
    },
    {
      title: 'Perlu Respon',
      value: summary.overdueCount,
      subtitle: 'Melewati batas waktu terjadwal',
      icon: AlertTriangle,
    },
    {
      title: 'Telah Terlaksana',
      value: summary.completedCount,
      subtitle: 'Tindak lanjut selesai dicatat',
      icon: CheckCircle2,
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <Card key={card.title}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-xs font-medium text-muted-foreground">
                {card.title}
              </CardTitle>
              <Icon className="h-4 w-4 text-flush-orange-600" strokeWidth={1.75} />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-semibold font-mono tabular-nums text-foreground">
                {card.value}
              </div>
              <p className="text-xs text-muted-foreground mt-1">{card.subtitle}</p>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
};
