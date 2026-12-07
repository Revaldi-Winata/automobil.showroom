import React from 'react';
import { AlertTriangle, Loader2 } from 'lucide-react';
import { Button } from '../ui/button';
import { Card, CardContent } from '../ui/card';

export const DashboardLoadingSkeleton: React.FC = () => (
  <div className="space-y-6">
    <div className="flex items-center gap-2 text-xs text-muted-foreground">
      <Loader2
        className="h-4 w-4 animate-spin text-flush-orange-600"
        strokeWidth={1.75}
      />
      <span>Memuat ringkasan operasional...</span>
    </div>
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {[1, 2, 3, 4].map((idx) => (
        <div
          key={idx}
          className="h-28 rounded-xl bg-stone-100 animate-pulse"
        />
      ))}
    </div>
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      {[1, 2].map((idx) => (
        <div
          key={idx}
          className="h-48 rounded-xl bg-stone-100 animate-pulse"
        />
      ))}
    </div>
  </div>
);

interface DashboardErrorStateProps {
  statusCode?: number;
  onRetry: () => void;
}

export const DashboardErrorState: React.FC<DashboardErrorStateProps> = ({
  statusCode,
  onRetry,
}) => {
  const message =
    statusCode === 429
      ? 'Terlalu banyak permintaan. Coba beberapa saat lagi.'
      : statusCode === 500
      ? 'Terjadi kesalahan pada server.'
      : 'Gagal memuat ringkasan dashboard.';

  return (
    <Card className="rounded-xl border border-border bg-card">
      <CardContent className="py-10 flex flex-col items-center text-center gap-3">
        <AlertTriangle className="h-5 w-5 text-rose-600" strokeWidth={1.75} />
        <p className="text-xs text-rose-600">{message}</p>
        <Button variant="outline" size="sm" onClick={onRetry}>
          Coba Lagi
        </Button>
      </CardContent>
    </Card>
  );
};
