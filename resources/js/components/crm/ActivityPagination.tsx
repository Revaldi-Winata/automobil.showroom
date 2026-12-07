import React, { useMemo } from 'react';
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

interface ActivityPaginationProps {
  currentPage: number;
  lastPage: number;
  total: number;
  visibleCount: number;
  onPageChange: (page: number) => void;
}

const getVisiblePages = (current: number, last: number): Array<number | 'ellipsis'> => {
  if (last <= 5) return Array.from({ length: last }, (_, i) => i + 1);
  const start = Math.max(1, Math.min(current - 2, last - 4));
  const end = Math.min(last, start + 4);
  const pages: Array<number | 'ellipsis'> = [];
  if (start > 1) pages.push('ellipsis');
  for (let p = start; p <= end; p++) pages.push(p);
  if (end < last) pages.push('ellipsis');
  return pages;
};

export const ActivityPagination: React.FC<ActivityPaginationProps> = ({
  currentPage, lastPage, total, visibleCount, onPageChange,
}) => {
  const visiblePages = useMemo(() => getVisiblePages(currentPage, lastPage), [currentPage, lastPage]);

  return (
    <div className="flex w-full flex-col sm:flex-row items-center justify-between gap-4">
      <p className="text-xs text-muted-foreground font-mono tabular-nums">
        Menampilkan {visibleCount} dari {total} jadwal (Hal. {currentPage}/{lastPage})
      </p>
      <div className="flex flex-wrap items-center gap-3">
        <PaginationJump currentPage={currentPage} totalPages={lastPage} onJump={onPageChange} />
        <Pagination>
          <PaginationContent>
            <PaginationItem><PaginationFirst disabled={currentPage <= 1} onClick={() => onPageChange(1)} /></PaginationItem>
            <PaginationItem><PaginationPrevious disabled={currentPage <= 1} onClick={() => onPageChange(Math.max(1, currentPage - 1))} /></PaginationItem>
            {visiblePages.map((pageItem, idx) =>
              pageItem === 'ellipsis' ? (
                <PaginationItem key={`el-${idx}`}><PaginationEllipsis /></PaginationItem>
              ) : (
                <PaginationItem key={pageItem}>
                  <PaginationLink isActive={pageItem === currentPage} onClick={() => onPageChange(pageItem)}>
                    {pageItem}
                  </PaginationLink>
                </PaginationItem>
              ),
            )}
            <PaginationItem><PaginationNext disabled={currentPage >= lastPage} onClick={() => onPageChange(Math.min(lastPage, currentPage + 1))} /></PaginationItem>
            <PaginationItem><PaginationLast disabled={currentPage >= lastPage} onClick={() => onPageChange(lastPage)} /></PaginationItem>
          </PaginationContent>
        </Pagination>
      </div>
    </div>
  );
};
