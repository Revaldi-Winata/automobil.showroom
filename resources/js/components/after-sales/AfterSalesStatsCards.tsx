import React from 'react';
import { Card, CardContent } from '../ui/card';
import { CheckCircle2, Clock, ShieldCheck, Bell } from 'lucide-react';
import { AfterSalesSummaryDTO } from './afterSalesConstants';

interface AfterSalesStatsCardsProps {
  summary?: AfterSalesSummaryDTO;
}

export const AfterSalesStatsCards: React.FC<AfterSalesStatsCardsProps> = ({ summary }) => {
  const cards = [
    {
      label: 'Unit Resmi Diserahkan',
      value: summary?.totalCompleted ?? 0,
      icon: CheckCircle2,
      iconClass: 'text-flush-orange-600 bg-flush-orange-50 border-flush-orange-200',
    },
    {
      label: 'Menunggu BASTK',
      value: summary?.totalScheduled ?? summary?.scheduledHandovers ?? 0,
      icon: Clock,
      iconClass: 'text-amber-600 bg-amber-50 border-amber-200',
    },
    {
      label: 'Sertifikat Garansi Aktif',
      value: summary?.activeWarranties ?? 0,
      icon: ShieldCheck,
      iconClass: 'text-blue-600 bg-blue-50 border-blue-200',
    },
    {
      label: 'Antrean Pengingat Servis',
      value: summary?.pendingReminders ?? 0,
      icon: Bell,
      iconClass: 'text-stone-700 bg-stone-100 border-stone-200',
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <Card key={card.label} className="border-border/80 shadow-xs">
            <CardContent className="p-4 flex items-center justify-between gap-3">
              <div className="space-y-1">
                <p className="text-xs font-medium text-muted-foreground">{card.label}</p>
                <p className="text-2xl font-semibold font-mono tabular-nums text-foreground">
                  {card.value}
                </p>
              </div>
              <div className={`h-10 w-10 rounded-lg border flex items-center justify-center shrink-0 ${card.iconClass}`}>
                <Icon className="h-5 w-5" strokeWidth={1.75} />
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
};
