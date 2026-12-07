import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { paymentsApi } from '../../../services/api';
import { Card, CardContent } from '../../../components/ui/card';
import { Button } from '../../../components/ui/button';
import { Badge } from '../../../components/ui/badge';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '../../../components/ui/dropdown-menu';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../../../components/ui/table';
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationJump,
  PaginationNext,
  PaginationPrevious,
} from '../../../components/ui/pagination';
import { CustomerDataViewState } from '../../../components/customer/CustomerDataViewState';
import {
  formatCustomerDate,
  formatCustomerRupiah,
  mapCustomerStatus,
} from '../../../components/customer/customerStatusMapper';
import { CreditCard, FileText, MoreHorizontal } from 'lucide-react';

export const CustomerPaymentsPage: React.FC = () => {
  const [page, setPage] = useState(1);

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['customer-payments', page],
    queryFn: () => paymentsApi.getPayments({ page, perPage: 15 }),
  });

  const payload = data?.data;
  const items = Array.isArray(payload?.items) ? payload.items : [];
  const meta = payload?.meta ?? { currentPage: 1, lastPage: 1, perPage: 15, total: items.length };
  const summary = payload?.summary ?? { totalCount: items.length, verifiedAmount: 0 };

  const pendingVerificationCount = items.filter(
    (p: any) => p.status === 'PENDING' || p.status === 'PENDING_VERIFICATION'
  ).length;

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">Pembayaran</h1>
        <p className="text-sm text-muted-foreground">
          Daftar tagihan, riwayat setoran showroom &amp; bengkel, serta akses cetak kuitansi resmi.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="rounded-xl border border-border bg-card">
          <CardContent className="p-5 space-y-1">
            <p className="text-xs font-medium text-muted-foreground">Total Dibayar (Terverifikasi)</p>
            <p className="text-xl font-semibold tabular-nums text-foreground">
              {formatCustomerRupiah(summary.verifiedAmount)}
            </p>
          </CardContent>
        </Card>
        <Card className="rounded-xl border border-border bg-card">
          <CardContent className="p-5 space-y-1">
            <p className="text-xs font-medium text-muted-foreground">Menunggu Verifikasi</p>
            <p className="text-xl font-semibold tabular-nums text-foreground">{pendingVerificationCount}</p>
          </CardContent>
        </Card>
        <Card className="rounded-xl border border-border bg-card">
          <CardContent className="p-5 space-y-1">
            <p className="text-xs font-medium text-muted-foreground">Jumlah Transaksi</p>
            <p className="text-xl font-semibold tabular-nums text-foreground">{summary.totalCount}</p>
          </CardContent>
        </Card>
      </div>

      <CustomerDataViewState
        isLoading={isLoading}
        isError={isError}
        error={error}
        isEmpty={items.length === 0}
        onRetry={() => refetch()}
        emptyIcon={<CreditCard className="h-5 w-5" strokeWidth={1.75} />}
        emptyTitle="Belum Ada Transaksi Pembayaran"
        emptyDescription="Riwayat pembayaran unit showroom maupun servis bengkel Anda akan tampil di sini."
      >
        <Card className="rounded-xl border border-border bg-card overflow-hidden">
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow className="h-12 bg-stone-50/70">
                  <TableHead>No. Pembayaran</TableHead>
                  <TableHead>Kategori &amp; Referensi</TableHead>
                  <TableHead>Metode</TableHead>
                  <TableHead className="text-right">Nominal</TableHead>
                  <TableHead>Tanggal</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.map((p: any) => {
                  const statusInfo = mapCustomerStatus(p.status);
                  const refCode =
                    p.sales_order?.order_number ||
                    p.work_order?.invoice_number ||
                    p.work_order?.order_number ||
                    '-';
                  return (
                    <TableRow key={p.id} className="h-12">
                      <TableCell className="font-mono text-xs tabular-nums">{p.payment_number}</TableCell>
                      <TableCell className="text-xs">
                        <div className="font-medium text-foreground">
                          {p.transaction_category === 'WORKSHOP' ? 'Servis Bengkel' : 'Showroom'}
                        </div>
                        <div className="font-mono text-muted-foreground tabular-nums">{refCode}</div>
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">{p.payment_method}</TableCell>
                      <TableCell className="text-right font-semibold tabular-nums">
                        {formatCustomerRupiah(p.amount)}
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground tabular-nums">
                        {formatCustomerDate(p.paid_at || p.created_at)}
                      </TableCell>
                      <TableCell>
                        <Badge variant={statusInfo.variant}>{statusInfo.label}</Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" aria-label="Aksi pembayaran">
                              <MoreHorizontal className="h-4 w-4" strokeWidth={1.75} />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem asChild>
                              <Link
                                to={`/dashboard/finance/payments/${p.id}/receipt`}
                                className="flex items-center justify-between gap-4"
                              >
                                <span>Lihat Kuitansi</span>
                                <FileText className="h-4 w-4" strokeWidth={1.75} />
                              </Link>
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>

            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-t border-border px-4 py-3">
              <PaginationJump
                currentPage={meta.currentPage}
                totalPages={meta.lastPage}
                onJump={setPage}
              />
              <Pagination>
                <PaginationContent>
                  <PaginationItem>
                    <PaginationPrevious
                      disabled={meta.currentPage <= 1}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                    />
                  </PaginationItem>
                  <PaginationItem>
                    <PaginationNext
                      disabled={meta.currentPage >= meta.lastPage}
                      onClick={() => setPage((p) => Math.min(meta.lastPage, p + 1))}
                    />
                  </PaginationItem>
                </PaginationContent>
              </Pagination>
            </div>
          </CardContent>
        </Card>
      </CustomerDataViewState>
    </div>
  );
};

export default CustomerPaymentsPage;
