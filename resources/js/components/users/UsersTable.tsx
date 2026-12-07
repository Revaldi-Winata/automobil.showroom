import React from 'react';
import { User, UserRole } from '../../types/auth';
import { Card, CardContent, CardFooter } from '../ui/card';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { Avatar, AvatarFallback } from '../ui/avatar';
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from '../ui/table';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '../ui/dropdown-menu';
import {
  Pagination,
  PaginationContent,
  PaginationFirst,
  PaginationPrevious,
  PaginationLink,
  PaginationNext,
  PaginationLast,
  PaginationJump,
} from '../ui/pagination';
import { Loader2, AlertTriangle, Users, MoreHorizontal, Edit2, KeyRound, UserCheck, UserX } from 'lucide-react';
import { ROLE_CONFIG } from './userConstants';

interface UsersTableProps {
  items: User[];
  isLoading: boolean;
  isError: boolean;
  hasActiveFilter: boolean;
  currentUserId?: number;
  page: number;
  totalPages: number;
  total: number;
  onPageChange: (page: number) => void;
  onRefetch: () => void;
  onResetFilter: () => void;
  onEdit: (user: User) => void;
  onResetPassword: (user: User) => void;
  onToggleStatus: (user: User) => void;
}

export const UsersTable: React.FC<UsersTableProps> = ({
  items,
  isLoading,
  isError,
  hasActiveFilter,
  currentUserId,
  page,
  totalPages,
  total,
  onPageChange,
  onRefetch,
  onResetFilter,
  onEdit,
  onResetPassword,
  onToggleStatus,
}) => {
  if (isLoading) {
    return (
      <Card className="rounded-xl border-border bg-card">
        <CardContent className="p-6 space-y-3">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin text-flush-orange-600" strokeWidth={1.75} />
            Memuat data pengguna...
          </div>
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="h-10 w-full rounded-lg bg-stone-100 animate-pulse" />
          ))}
        </CardContent>
      </Card>
    );
  }

  if (isError) {
    return (
      <Card className="rounded-xl border-border bg-card">
        <CardContent className="p-10 flex flex-col items-center justify-center text-center gap-3">
          <AlertTriangle className="h-6 w-6 text-rose-600" strokeWidth={1.75} />
          <p className="text-xs text-rose-600">Gagal memuat daftar pengguna. Silakan coba lagi.</p>
          <Button type="button" variant="outline" size="sm" onClick={onRefetch}>
            Coba Lagi
          </Button>
        </CardContent>
      </Card>
    );
  }

  if (items.length === 0) {
    return (
      <Card className="rounded-xl border-border bg-card">
        <CardContent className="p-12 flex flex-col items-center justify-center text-center gap-3">
          <div className="h-12 w-12 rounded-full bg-flush-orange-50 border border-flush-orange-200 text-flush-orange-600 flex items-center justify-center">
            <Users className="h-5 w-5" strokeWidth={1.75} />
          </div>
          <div className="space-y-1">
            <p className="text-sm font-semibold text-foreground">Tidak ada pengguna ditemukan</p>
            <p className="text-xs text-muted-foreground">
              {hasActiveFilter ? 'Coba ubah kata kunci pencarian atau filter peran.' : 'Belum ada akun pengguna yang terdaftar.'}
            </p>
          </div>
          {hasActiveFilter && (
            <Button type="button" variant="outline" size="sm" onClick={onResetFilter}>
              Reset Filter
            </Button>
          )}
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="rounded-xl border-border bg-card overflow-hidden">
      <Table>
        <TableHeader>
          <TableRow className="h-12">
            <TableHead>Pengguna</TableHead>
            <TableHead>Telepon</TableHead>
            <TableHead>Peran</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="text-right w-16">Aksi</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {items.map((u) => {
            const name = u.fullName || 'Pengguna';
            const initials = name
              .split(' ')
              .map((n: string) => n[0])
              .join('')
              .slice(0, 2)
              .toUpperCase();
            const roleMeta = ROLE_CONFIG[(u.role as UserRole) || 'CUSTOMER'] || ROLE_CONFIG.CUSTOMER;
            const isSelf = currentUserId === u.id;
            const isActive = u.isActive ?? true;

            return (
              <TableRow key={u.id} className="h-12">
                <TableCell>
                  <div className="flex items-center gap-3">
                    <Avatar className="h-8 w-8">
                      <AvatarFallback className="bg-flush-orange-50 text-flush-orange-700 text-xs font-semibold">
                        {initials}
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0">
                      <p className="font-medium text-foreground truncate">
                        {name} {isSelf && <span className="text-xs text-muted-foreground">(Anda)</span>}
                      </p>
                      <p className="text-xs text-muted-foreground truncate">{u.email}</p>
                    </div>
                  </div>
                </TableCell>
                <TableCell className="font-mono text-xs tabular-nums whitespace-nowrap">
                  {u.phone || '—'}
                </TableCell>
                <TableCell>
                  <Badge variant={roleMeta.badgeVariant}>{roleMeta.label}</Badge>
                </TableCell>
                <TableCell>
                  <Badge variant={isActive ? 'success' : 'destructive'}>
                    {isActive ? 'Aktif' : 'Nonaktif'}
                  </Badge>
                </TableCell>
                <TableCell className="text-right">
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" aria-label="Menu aksi">
                        <MoreHorizontal className="h-4 w-4" strokeWidth={1.75} />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem className="flex items-center justify-between gap-4" onClick={() => onEdit(u)}>
                        <span>Ubah Data & Peran</span>
                        <Edit2 className="h-4 w-4 text-muted-foreground" strokeWidth={1.75} />
                      </DropdownMenuItem>
                      <DropdownMenuItem className="flex items-center justify-between gap-4" onClick={() => onResetPassword(u)}>
                        <span>Reset Kata Sandi</span>
                        <KeyRound className="h-4 w-4 text-muted-foreground" strokeWidth={1.75} />
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem
                        disabled={isSelf}
                        className="flex items-center justify-between gap-4"
                        onClick={() => onToggleStatus(u)}
                      >
                        <span>{isActive ? 'Nonaktifkan Akun' : 'Aktifkan Akun'}</span>
                        {isActive ? (
                          <UserX className="h-4 w-4 text-destructive" strokeWidth={1.75} />
                        ) : (
                          <UserCheck className="h-4 w-4 text-emerald-600" strokeWidth={1.75} />
                        )}
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>

      <CardFooter className="border-t border-border py-3 px-4 flex flex-col sm:flex-row items-center justify-between gap-3">
        <p className="text-xs text-muted-foreground tabular-nums">
          Total <span className="font-semibold text-foreground">{total}</span> pengguna
        </p>
        <div className="flex items-center gap-3">
          <PaginationJump currentPage={page} totalPages={Math.max(1, totalPages)} onJump={onPageChange} />
          <Pagination className="w-auto mx-0 justify-end">
            <PaginationContent>
              <PaginationFirst onClick={() => onPageChange(1)} disabled={page <= 1} />
              <PaginationPrevious onClick={() => onPageChange(page - 1)} disabled={page <= 1} />
              <PaginationLink isActive>{page}</PaginationLink>
              <PaginationNext onClick={() => onPageChange(page + 1)} disabled={page >= totalPages} />
              <PaginationLast onClick={() => onPageChange(totalPages)} disabled={page >= totalPages} />
            </PaginationContent>
          </Pagination>
        </div>
      </CardFooter>
    </Card>
  );
};
