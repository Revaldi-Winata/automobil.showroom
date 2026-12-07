import React from 'react';
import { CheckCircle2, Clock, Package, Wrench } from 'lucide-react';

interface WorkshopCashierKpiCardsProps {
  workshopReceived: number;
  sparePartsReceived: number;
  pendingCount: number;
  pendingAmount: number;
  totalQueueCount: number;
}

const formatRupiah = (val: number) => `Rp ${(Number(val) || 0).toLocaleString('id-ID')}`;

export const WorkshopCashierKpiCards: React.FC<WorkshopCashierKpiCardsProps> = ({
  workshopReceived,
  sparePartsReceived,
  pendingCount,
  pendingAmount,
  totalQueueCount,
}) => {
  const cards = [
    {
      label: 'Pemasukan Servis Lunas',
      value: formatRupiah(workshopReceived),
      hint: 'Total tagihan servis terverifikasi',
      icon: CheckCircle2,
      iconBg: 'bg-emerald-50 text-emerald-700 border border-emerald-200',
      valueClass: 'text-foreground',
    },
    {
      label: 'Pemasukan Sparepart Lunas',
      value: formatRupiah(sparePartsReceived),
      hint: 'Total penjualan nota OTC lunas',
      icon: Package,
      iconBg: 'bg-flush-orange-50 text-flush-orange-600 border border-flush-orange-200',
      valueClass: 'text-flush-orange-700',
    },
    {
      label: 'Tagihan Servis Menunggu',
      value: `${pendingCount} SPK`,
      hint: `Tertunda: ${formatRupiah(pendingAmount)}`,
      icon: Clock,
      iconBg: 'bg-amber-50 text-amber-700 border border-amber-200',
      valueClass: 'text-foreground',
    },
    {
      label: 'Total Antrean Loket',
      value: String(totalQueueCount),
      hint: 'Tagihan aktif siap proses',
      icon: Wrench,
      iconBg: 'bg-stone-100 text-stone-700 border border-stone-200',
      valueClass: 'text-foreground',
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
