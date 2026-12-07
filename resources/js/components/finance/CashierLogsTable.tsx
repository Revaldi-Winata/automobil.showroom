import React from 'react';
import { Eye, FileText, MoreHorizontal, Printer } from 'lucide-react';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { Card, CardFooter } from '../ui/card';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '../ui/dropdown-menu';
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationFirst,
  PaginationItem,
  PaginationJump,
  PaginationLast,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from '../ui/pagination';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../ui/table';

interface CashierLogsTableProps {
  items: any[];
  currentPage: number;
  lastPage: number;
  totalItems: number;
  onPageChange: (page: number) => void;
  onSelectDetail: (payment: any) => void;
}

const formatRupiah = (val?: number | string | null) => `Rp ${(Number(val) || 0).toLocaleString('id-ID')}`;

const formatDate = (dateStr?: string | null) => {
  if (!dateStr) return '-';
  try {
    return new Intl.DateTimeFormat('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(dateStr));
  } catch {
    return dateStr;
  }
};

export const canPrintReceipt = (p: any): boolean => {
  const isActive = p.is_active !== false;
  const cat = p.transaction_category || 'SALES';
  return isActive && (p.status === 'VERIFIED' || ((cat === 'WORKSHOP' || cat === 'SPARE_PARTS') && p.status !== 'REJECTED' && p.status !== 'REFUNDED'));
};

export const canPrintWorkshopInvoice = (p: any): boolean => {
  const cat = p.transaction_category || 'SALES';
  const wo = p.work_order || p.workOrder;
  return cat === 'WORKSHOP' && Boolean(wo?.id);
};

const renderStatusBadge = (status?: string) => {
  switch (status) {
    case 'VERIFIED': return <Badge variant="success">Terverifikasi</Badge>;
    case 'REFUNDED': return <Badge variant="warning">Direfund</Badge>;
    case 'REJECTED': return <Badge variant="destructive">Ditolak</Badge>;
    default: return <Badge variant="info">Menunggu</Badge>;
  }
};

const renderCustomerCell = (p: any) => {
  const so = p.sales_order || p.salesOrder;
  const wo = p.work_order || p.workOrder;
  const sp = p.spare_part_sale || p.sparePartSale;
  if (so) {
    return (
      <>
        <div className="font-medium text-foreground truncate">{so.customer?.full_name || so.customer?.fullName || '-'}</div>
        <div className="text-xs font-mono text-muted-foreground truncate">{so.order_number}</div>
      </>
    );
  }
  if (wo) {
    return (
      <>
        <div className="font-medium text-foreground truncate">{wo.customer?.full_name || wo.customer?.fullName || 'Pelanggan Umum'}</div>
        <div className="text-xs font-mono text-muted-foreground truncate">{wo.invoice_number || wo.order_number}</div>
      </>
    );
  }
  if (sp) {
    return (
      <>
        <div className="font-medium text-foreground truncate">{sp.buyer_name}</div>
        <div className="text-xs font-mono text-muted-foreground truncate">{sp.receipt_number}</div>
      </>
    );
  }
  return <span className="text-muted-foreground">-</span>;
};

export const CashierLogsTable: React.FC<CashierLogsTableProps> = ({
  items, currentPage, lastPage, totalItems, onPageChange, onSelectDetail,
}) => {
  const pageNumbers: number[] = [];
  for (let i = 1; i <= lastPage; i += 1) {
    if (i === 1 || i === lastPage || (i >= currentPage - 1 && i <= currentPage + 1)) pageNumbers.push(i);
  }

  return (
    <Card className="rounded-xl bg-card border border-border overflow-hidden">
      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow className="h-12">
              <TableHead>Waktu</TableHead>
              <TableHead>No. Transaksi</TableHead>
              <TableHead>Kategori Loket</TableHead>
              <TableHead>Pelanggan &amp; Referensi</TableHead>
              <TableHead>Metode</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Nominal</TableHead>
              <TableHead className="text-right">Aksi</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((p) => {
              const so = p.sales_order || p.salesOrder;
              const wo = p.work_order || p.workOrder;
              const sp = p.spare_part_sale || p.sparePartSale;
              const cat = p.transaction_category || (wo ? 'WORKSHOP' : sp ? 'SPARE_PARTS' : 'SALES');
              const hasTradeIn = Boolean(so?.trade_in_record || so?.tradeInRecord);

              return (
                <TableRow key={p.id} className="h-12">
                  <TableCell className="text-xs text-muted-foreground whitespace-nowrap">{formatDate(p.paid_at || p.created_at)}</TableCell>
                  <TableCell className="font-mono text-xs tabular-nums whitespace-nowrap font-medium text-foreground">{p.payment_number}</TableCell>
                  <TableCell>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {cat === 'WORKSHOP' ? <Badge variant="info">Servis Bengkel</Badge> : cat === 'SPARE_PARTS' ? <Badge variant="warning">Sparepart OTC</Badge> : <Badge variant="success">Showroom</Badge>}
                      {cat === 'SALES' && hasTradeIn && <Badge variant="outline">Trade-In</Badge>}
                    </div>
                  </TableCell>
                  <TableCell className="max-w-[220px]">{renderCustomerCell(p)}</TableCell>
                  <TableCell className="font-mono text-xs whitespace-nowrap text-foreground">{p.payment_method}</TableCell>
                  <TableCell>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {renderStatusBadge(p.status)}
                      {p.is_active === false && <Badge variant="outline">Nonaktif</Badge>}
                    </div>
                  </TableCell>
                  <TableCell className="text-right font-semibold tabular-nums whitespace-nowrap text-foreground">{formatRupiah(p.amount)}</TableCell>
                  <TableCell className="text-right">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" aria-label="Menu aksi">
                          <MoreHorizontal className="h-4 w-4" strokeWidth={1.75} />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem className="flex items-center justify-between gap-4" onClick={() => onSelectDetail(p)}>
                          <span>Detail Transaksi</span>
                          <Eye className="h-3.5 w-3.5 text-muted-foreground" strokeWidth={1.75} />
                        </DropdownMenuItem>
                        {canPrintReceipt(p) && (
                          <DropdownMenuItem className="flex items-center justify-between gap-4" onClick={() => window.open(`/dashboard/finance/payments/${p.id}/receipt`, '_blank', 'noopener,noreferrer')}>
                            <span>Cetak Kuitansi</span>
                            <FileText className="h-3.5 w-3.5 text-muted-foreground" strokeWidth={1.75} />
                          </DropdownMenuItem>
                        )}
                        {canPrintWorkshopInvoice(p) && (
                          <DropdownMenuItem className="flex items-center justify-between gap-4" onClick={() => window.open(`/dashboard/workshop/invoices/${wo.id}`, '_blank', 'noopener,noreferrer')}>
                            <span>Cetak Invoice</span>
                            <Printer className="h-3.5 w-3.5 text-muted-foreground" strokeWidth={1.75} />
                          </DropdownMenuItem>
                        )}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>

      <CardFooter className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 px-4 py-3 border-t border-border">
        <span className="text-xs text-muted-foreground tabular-nums">
          Menampilkan <span className="font-medium text-foreground">{items.length}</span> dari <span className="font-medium text-foreground">{totalItems}</span> transaksi (Halaman {currentPage}/{lastPage})
        </span>
        <div className="flex flex-wrap items-center gap-3">
          <PaginationJump currentPage={currentPage} totalPages={lastPage} onJump={onPageChange} />
          <Pagination className="w-auto mx-0 justify-end">
            <PaginationContent>
              <PaginationItem><PaginationFirst onClick={() => onPageChange(1)} disabled={currentPage <= 1} /></PaginationItem>
              <PaginationItem><PaginationPrevious onClick={() => onPageChange(Math.max(1, currentPage - 1))} disabled={currentPage <= 1} /></PaginationItem>
              {pageNumbers.map((page, idx) => {
                const prev = pageNumbers[idx - 1];
                return (
                  <React.Fragment key={page}>
                    {prev && page - prev > 1 && <PaginationItem><PaginationEllipsis /></PaginationItem>}
                    <PaginationItem><PaginationLink isActive={page === currentPage} onClick={() => onPageChange(page)}>{page}</PaginationLink></PaginationItem>
                  </React.Fragment>
                );
              })}
              <PaginationItem><PaginationNext onClick={() => onPageChange(Math.min(lastPage, currentPage + 1))} disabled={currentPage >= lastPage} /></PaginationItem>
              <PaginationItem><PaginationLast onClick={() => onPageChange(lastPage)} disabled={currentPage >= lastPage} /></PaginationItem>
            </PaginationContent>
          </Pagination>
        </div>
      </CardFooter>
    </Card>
  );
};
