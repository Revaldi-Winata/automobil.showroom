import React from 'react';
import { CheckCircle2, History, RotateCcw, Wallet } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';

export interface CashierLogsSummary {
  totalCount: number;
  verifiedAmount: number;
  refundedAmount: number;
  netAmount: number;
}

interface CashierLogsKpiCardsProps {
  summary: CashierLogsSummary;
}

const formatRupiah = (val: number) => `Rp ${(Number(val) || 0).toLocaleString('id-ID')}`;

export const CashierLogsKpiCards: React.FC<CashierLogsKpiCardsProps> = ({ summary }) => {
  const cards = [
    {
      title: 'Total Transaksi',
      value: summary.totalCount.toLocaleString('id-ID'),
      subtext: 'Sesuai filter aktif',
      icon: History,
    },
    {
      title: 'Total Terverifikasi',
      value: formatRupiah(summary.verifiedAmount),
      subtext: 'Mutasi kas masuk lunas',
      icon: CheckCircle2,
    },
    {
      title: 'Total Direfund',
      value: formatRupiah(summary.refundedAmount),
      subtext: 'Pengembalian dana diproses',
      icon: RotateCcw,
    },
    {
      title: 'Netto Kas Masuk',
      value: formatRupiah(summary.netAmount),
      subtext: 'Terverifikasi dikurangi refund',
      icon: Wallet,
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
              <div className="text-2xl font-semibold font-mono tabular-nums text-foreground truncate">
                {card.value}
              </div>
              <p className="mt-1 text-xs text-muted-foreground">{card.subtext}</p>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
};
