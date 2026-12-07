import React from 'react';
import { CardFooter } from '../ui/card';
import {
  Pagination, PaginationContent, PaginationFirst, PaginationItem,
  PaginationJump, PaginationLast, PaginationLink, PaginationNext, PaginationPrevious,
} from '../ui/pagination';
import { PAGE_SIZE, getVisiblePages } from './afterSalesConstants';

interface AfterSalesPaginationFooterProps {
  currentPage: number;
  totalPages: number;
  totalItems: number;
  itemLabel: string;
  onPageChange: (page: number) => void;
}

export const AfterSalesPaginationFooter: React.FC<AfterSalesPaginationFooterProps> = ({
  currentPage, totalPages, totalItems, itemLabel, onPageChange,
}) => (
  <CardFooter className="p-4 border-t border-border/60 flex flex-col sm:flex-row items-center justify-between gap-3">
    <p className="text-xs text-muted-foreground">
      Menampilkan {(currentPage - 1) * PAGE_SIZE + 1}-{Math.min(currentPage * PAGE_SIZE, totalItems)} dari {totalItems} {itemLabel}
    </p>
    <div className="flex items-center gap-3">
      <PaginationJump currentPage={currentPage} totalPages={totalPages} onJump={onPageChange} />
      <Pagination>
        <PaginationContent>
          <PaginationItem><PaginationFirst onClick={() => onPageChange(1)} disabled={currentPage === 1} /></PaginationItem>
          <PaginationItem><PaginationPrevious onClick={() => onPageChange(Math.max(1, currentPage - 1))} disabled={currentPage === 1} /></PaginationItem>
          {getVisiblePages(currentPage, totalPages).map((page) => (
            <PaginationItem key={page}>
              <PaginationLink isActive={page === currentPage} onClick={() => onPageChange(page)}>{page}</PaginationLink>
            </PaginationItem>
          ))}
          <PaginationItem><PaginationNext onClick={() => onPageChange(Math.min(totalPages, currentPage + 1))} disabled={currentPage === totalPages} /></PaginationItem>
          <PaginationItem><PaginationLast onClick={() => onPageChange(totalPages)} disabled={currentPage === totalPages} /></PaginationItem>
        </PaginationContent>
      </Pagination>
    </div>
  </CardFooter>
);
