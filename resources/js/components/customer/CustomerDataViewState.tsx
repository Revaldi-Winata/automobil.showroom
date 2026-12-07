import React from 'react';
import { AxiosError } from 'axios';
import { Navigate } from 'react-router-dom';
import { AlertTriangle, Loader2 } from 'lucide-react';
import { Button } from '../ui/button';
import { UnauthorizedView } from '../../layouts/components/UnauthorizedView';

interface CustomerDataViewStateProps {
  isLoading: boolean;
  isError: boolean;
  error?: unknown;
  isEmpty: boolean;
  onRetry: () => void;
  emptyIcon: React.ReactNode;
  emptyTitle: string;
  emptyDescription: string;
  emptyAction?: React.ReactNode;
  children: React.ReactNode;
}

/**
 * Shared state wrapper for Customer Portal data views (loading, auth error, network error, empty, populated).
 */
export const CustomerDataViewState: React.FC<CustomerDataViewStateProps> = ({
  isLoading,
  isError,
  error,
  isEmpty,
  onRetry,
  emptyIcon,
  emptyTitle,
  emptyDescription,
  emptyAction,
  children,
}) => {
  const status = (error as AxiosError | null)?.response?.status;

  if (isError && status === 401) {
    return <Navigate to="/login" replace />;
  }

  if (isError && status === 403) {
    return <UnauthorizedView />;
  }

  if (isLoading) {
    return (
      <div className="rounded-xl border border-border bg-card p-6 space-y-3">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin text-flush-orange-600" strokeWidth={1.75} />
          <span>Memuat data...</span>
        </div>
        <div className="space-y-2">
          <div className="h-10 w-full rounded-lg bg-stone-100 animate-pulse" />
          <div className="h-10 w-full rounded-lg bg-stone-100 animate-pulse" />
          <div className="h-10 w-full rounded-lg bg-stone-100 animate-pulse" />
        </div>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="rounded-xl border border-border bg-card p-8 text-center space-y-3">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-rose-50 border border-rose-200 text-rose-600">
          <AlertTriangle className="h-5 w-5" strokeWidth={1.75} />
        </div>
        <div className="space-y-1">
          <p className="text-sm font-semibold text-foreground">Gagal Memuat Data</p>
          <p className="text-xs text-rose-600">
            {(error as AxiosError<{ message?: string }> | null)?.response?.data?.message ||
              'Terjadi gangguan koneksi saat mengambil data dari server.'}
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={onRetry}>
          Coba Lagi
        </Button>
      </div>
    );
  }

  if (isEmpty) {
    return (
      <div className="rounded-xl border border-border bg-card p-10 text-center space-y-3">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-flush-orange-50 border border-flush-orange-200 text-flush-orange-600">
          {emptyIcon}
        </div>
        <div className="max-w-md mx-auto space-y-1">
          <p className="text-sm font-semibold text-foreground">{emptyTitle}</p>
          <p className="text-xs text-muted-foreground">{emptyDescription}</p>
        </div>
        {emptyAction && <div className="pt-1">{emptyAction}</div>}
      </div>
    );
  }

  return <>{children}</>;
};
