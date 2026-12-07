import React from 'react';
import { Building2, CheckCircle2, Clock, Landmark } from 'lucide-react';
import { Card, CardContent } from '../ui/card';

interface FinancingKpiCardsProps {
  total: number;
  inProgress: number;
  approved: number;
  disbursed: number;
}

export const FinancingKpiCards: React.FC<FinancingKpiCardsProps> = ({
  total,
  inProgress,
  approved,
  disbursed,
}) => {
  const cards = [
    {
      label: 'Total Aplikasi',
      value: total,
      hint: 'Seluruh pengajuan kredit',
      icon: Building2,
      iconClass: 'bg-stone-100 text-stone-700 border-stone-200',
      valueClass: 'text-foreground',
    },
    {
      label: 'Tahap Survei',
      value: inProgress,
      hint: 'Analisis & survei lapangan',
      icon: Clock,
      iconClass: 'bg-amber-50 text-amber-700 border-amber-200',
      valueClass: 'text-amber-700',
    },
    {
      label: 'PO Terbit',
      value: approved,
      hint: 'Disetujui lembaga leasing',
      icon: CheckCircle2,
      iconClass: 'bg-blue-50 text-blue-700 border-blue-200',
      valueClass: 'text-blue-700',
    },
    {
      label: 'Dana Cair',
      value: disbursed,
      hint: 'Kliring ke rekening dealer',
      icon: Landmark,
      iconClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      valueClass: 'text-emerald-700',
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <Card key={card.label} className="rounded-xl border border-border bg-card">
            <CardContent className="p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-muted-foreground">{card.label}</span>
                <div
                  className={`h-8 w-8 rounded-lg border flex items-center justify-center shrink-0 ${card.iconClass}`}
                >
                  <Icon className="h-4 w-4" strokeWidth={1.75} />
                </div>
              </div>
              <div
                className={`text-2xl font-semibold font-mono tabular-nums mt-2 select-text ${card.valueClass}`}
              >
                {card.value}
              </div>
              <p className="text-xs text-muted-foreground mt-1">{card.hint}</p>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
};
