import React from 'react';
import { AlertTriangle, BarChart3, Loader2 } from 'lucide-react';
import { Card, CardContent } from '../ui/card';
import { Button } from '../ui/button';

interface CrmAnalyticsStateViewProps {
  mode: 'loading' | 'error' | 'empty';
  errorMessage?: string;
  isFiltered?: boolean;
  onRetry?: () => void;
  onResetFilters?: () => void;
}

export const CrmAnalyticsStateView: React.FC<CrmAnalyticsStateViewProps> = ({
  mode,
  errorMessage,
  isFiltered = false,
  onRetry,
  onResetFilters,
}) => {
  if (mode === 'loading') {
    return (
      <Card>
        <CardContent className="py-10 space-y-4">
          <div className="flex items-center justify-center gap-2 text-xs text-muted-foreground">
            <Loader2
              className="h-4 w-4 animate-spin text-flush-orange-600"
              strokeWidth={1.75}
            />
            <span>Memuat data rekap &amp; analisis CRM...</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {Array.from({ length: 5 }).map((_, i) => (
              <div
                key={i}
                className="h-24 w-full rounded-lg bg-stone-100 animate-pulse"
              />
            ))}
          </div>
          <div className="space-y-2.5">
            <div className="h-10 w-full rounded-lg bg-stone-100 animate-pulse" />
            <div className="h-10 w-full rounded-lg bg-stone-100 animate-pulse" />
            <div className="h-10 w-full rounded-lg bg-stone-100 animate-pulse" />
          </div>
        </CardContent>
      </Card>
    );
  }

  if (mode === 'error') {
    return (
      <Card>
        <CardContent className="py-12 flex flex-col items-center justify-center text-center gap-3">
          <div className="h-12 w-12 rounded-full bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center">
            <AlertTriangle className="h-5 w-5" strokeWidth={1.75} />
          </div>
          <div className="space-y-1">
            <p className="text-sm font-semibold text-foreground">
              Gagal memuat data rekap &amp; analisis CRM
            </p>
            <p className="text-xs text-rose-600">
              {errorMessage ?? 'Gagal memuat data rekap & analisis CRM.'}
            </p>
          </div>
          {onRetry && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onRetry}
            >
              Coba Lagi
            </Button>
          )}
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardContent className="py-12 flex flex-col items-center justify-center text-center gap-3">
        <div className="h-12 w-12 rounded-full bg-flush-orange-50 border border-flush-orange-200 text-flush-orange-600 flex items-center justify-center">
          <BarChart3 className="h-5 w-5" strokeWidth={1.75} />
        </div>
        <div className="space-y-1">
          <p className="text-sm font-semibold text-foreground">
            Belum ada data CRM pada periode ini
          </p>
          <p className="text-xs text-muted-foreground">
            Ubah rentang periode atau filter sales untuk melihat data lainnya.
          </p>
        </div>
        {isFiltered && onResetFilters && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onResetFilters}
          >
            Reset Filter
          </Button>
        )}
      </CardContent>
    </Card>
  );
};
