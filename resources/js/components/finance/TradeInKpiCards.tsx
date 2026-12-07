import React from 'react';
import { Car, CheckCircle2, ClipboardCheck, Clock } from 'lucide-react';

interface TradeInKpiCardsProps {
  total: number;
  pendingInspection: number;
  appraised: number;
  accepted: number;
}

export const TradeInKpiCards: React.FC<TradeInKpiCardsProps> = ({
  total,
  pendingInspection,
  appraised,
  accepted,
}) => {
  const cards = [
    {
      label: 'Total Taksiran',
      value: `${total} Unit`,
      hint: 'Seluruh berkas tukar tambah',
      icon: Car,
      iconBg: 'bg-stone-100 text-stone-700 border border-stone-200',
      valueClass: 'text-foreground',
    },
    {
      label: 'Menunggu Inspeksi',
      value: String(pendingInspection),
      hint: 'Antrean cek fisik lapangan',
      icon: Clock,
      iconBg: 'bg-amber-50 text-amber-700 border border-amber-200',
      valueClass: 'text-flush-orange-700',
    },
    {
      label: 'Menunggu Persetujuan',
      value: String(appraised),
      hint: 'Nilai taksiran sudah diajukan',
      icon: ClipboardCheck,
      iconBg: 'bg-blue-50 text-blue-700 border border-blue-200',
      valueClass: 'text-foreground',
    },
    {
      label: 'Disetujui Masuk',
      value: String(accepted),
      hint: 'Potong SPK & masuk Modul 01',
      icon: CheckCircle2,
      iconBg: 'bg-emerald-50 text-emerald-700 border border-emerald-200',
      valueClass: 'text-emerald-700',
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div key={card.label} className="p-4 rounded-xl bg-card border border-border">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-muted-foreground">{card.label}</span>
              <div className={`h-8 w-8 rounded-lg flex items-center justify-center shrink-0 ${card.iconBg}`}>
                <Icon className="h-4 w-4" strokeWidth={1.75} />
              </div>
            </div>
            <div className={`text-2xl font-semibold font-mono tabular-nums mt-2 select-text ${card.valueClass}`}>
              {card.value}
            </div>
            <p className="text-xs text-muted-foreground mt-1">{card.hint}</p>
          </div>
        );
      })}
    </div>
  );
};
