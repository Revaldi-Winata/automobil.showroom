import React from 'react';
import { CheckCircle2, Clock, DollarSign, Receipt } from 'lucide-react';

interface ShowroomCashierKpiCardsProps {
  salesReceived: number;
  salesOutstanding: number;
  salesPendingCount: number;
  totalCommissionAccrued: number;
}

const formatRupiah = (val: number) => `Rp ${(Number(val) || 0).toLocaleString('id-ID')}`;

export const ShowroomCashierKpiCards: React.FC<ShowroomCashierKpiCardsProps> = ({
  salesReceived,
  salesOutstanding,
  salesPendingCount,
  totalCommissionAccrued,
}) => {
  const cards = [
    {
      label: 'Kas Masuk Showroom',
      value: formatRupiah(salesReceived),
      hint: 'Dana kliring transfer giro',
      icon: CheckCircle2,
      iconBg: 'bg-emerald-50 text-emerald-700 border border-emerald-200',
      valueClass: 'text-foreground',
    },
    {
      label: 'Piutang SPK Berjalan',
      value: formatRupiah(salesOutstanding),
      hint: 'Menunggu pelunasan customer',
      icon: Receipt,
      iconBg: 'bg-flush-orange-50 text-flush-orange-600 border border-flush-orange-200',
      valueClass: 'text-flush-orange-700',
    },
    {
      label: 'Antrean Verifikasi Mutasi',
      value: String(salesPendingCount),
      hint: 'Transaksi butuh rekonsiliasi',
      icon: Clock,
      iconBg: 'bg-amber-50 text-amber-700 border border-amber-200',
      valueClass: 'text-foreground',
    },
    {
      label: 'Komisi Siap Dicairkan',
      value: formatRupiah(totalCommissionAccrued),
      hint: 'Dari berkas SPK lunas',
      icon: DollarSign,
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
