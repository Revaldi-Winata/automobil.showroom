import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { userApi } from '../../services/api';
import { useLanguage } from '../../context/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import { User, UserRole } from '../../types/auth';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { Badge } from '../../components/ui/badge';
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from '../../components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '../../components/ui/dialog';
import { Plus, Search, ShieldCheck, UserX, UserCheck } from 'lucide-react';

export const UsersManagementPage: React.FC = () => {
  const { t } = useLanguage();
  const { role: currentRole } = useAuth();
  const queryClient = useQueryClient();

  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('ALL');
  const [createModalOpen, setCreateModalOpen] = useState(false);

  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    password: '',
    phone: '',
    role: 'SALES' as UserRole,
  });

  // Fetch users list
  const { data: usersData, isLoading } = useQuery({
    queryKey: ['admin-users', search, roleFilter],
    queryFn: () =>
      userApi.getUsers({
        search: search || undefined,
        role: roleFilter === 'ALL' ? undefined : roleFilter,
        limit: 50,
      }),
  });

  const users: User[] = usersData?.data?.items || [];

  // Mutation: Create Staff
  const createMutation = useMutation({
    mutationFn: () => userApi.createUser(formData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
      setCreateModalOpen(false);
      setFormData({
        fullName: '',
        email: '',
        password: '',
        phone: '',
        role: 'SALES',
      });
    },
    onError: (err: any) => {
      alert(err.response?.data?.message || 'Gagal membuat akun staf.');
    },
  });

  // Mutation: Toggle Active Status (Soft-Deactivation)
  const toggleActiveMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: number; isActive: boolean }) =>
      userApi.updateUser(id, { isActive }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
    },
    onError: (err: any) => {
      alert(err.response?.data?.message || 'Gagal mengubah status aktif staf.');
    },
  });

  if (currentRole !== 'ADMIN') {
    return (
      <div className="p-8 text-center space-y-3">
        <ShieldCheck className="h-10 w-10 mx-auto text-destructive" />
        <h3 className="text-lg font-bold">Akses Dibatasi</h3>
        <p className="text-xs text-muted-foreground">
          Hanya Administrator sistem yang memiliki izin untuk mengelola akun staf.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <Badge variant="outline" className="font-mono text-[10px] uppercase mb-1">
            System Identity & Access Management (IAM)
          </Badge>
          <h2 className="text-2xl font-extrabold tracking-tight">
            {t('users.title')}
          </h2>
          <p className="text-xs text-muted-foreground">
            {t('users.subtitle')}
          </p>
        </div>

        <Button
          onClick={() => setCreateModalOpen(true)}
          size="sm"
          className="rounded-[12px] h-9 text-xs font-semibold gap-1.5 self-start sm:self-auto"
        >
          <Plus className="h-4 w-4" />
          {t('users.addUser')}
        </Button>
      </div>

      {/* Filter and Search Bar */}
      <div className="p-4 rounded-[20px] bg-card border border-border flex flex-col sm:flex-row gap-3 items-center justify-between">
        <div className="relative w-full sm:w-80">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Cari berdasarkan nama, email, telepon..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 h-9 rounded-[12px] text-xs"
          />
        </div>

        <div className="flex items-center gap-1.5 w-full sm:w-auto overflow-x-auto pb-1 sm:pb-0">
          {['ALL', 'ADMIN', 'MANAGEMENT', 'SALES_MANAGER', 'SALES', 'INVENTORY_STAFF', 'FINANCE_STAFF', 'WORKSHOP_STAFF', 'CUSTOMER'].map((r) => (
            <Button
              key={r}
              variant={roleFilter === r ? 'default' : 'outline'}
              size="sm"
              onClick={() => setRoleFilter(r)}
              className="rounded-[8px] h-7 text-[10px] font-mono px-2"
            >
              {r}
            </Button>
          ))}
        </div>
      </div>

      {/* Users Data Table */}
      <div className="bg-card rounded-[20px] border border-border overflow-hidden shadow-sm">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nama Lengkap & Email</TableHead>
              <TableHead>Kontak Telepon</TableHead>
              <TableHead>Peran Sistem (RBAC)</TableHead>
              <TableHead>Status Akun</TableHead>
              <TableHead>Terdaftar Sejak</TableHead>
              <TableHead className="text-right">Aksi</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-12 text-xs text-muted-foreground">
                  Memuat daftar pengguna sistem...
                </TableCell>
              </TableRow>
            ) : users.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-12 text-xs text-muted-foreground">
                  Tidak ada data pengguna yang cocok.
                </TableCell>
              </TableRow>
            ) : (
              users.map((u) => (
                <TableRow key={u.id} className="hover:bg-muted/40 transition-colors">
                  <TableCell>
                    <div className="font-bold text-xs">{u.fullName}</div>
                    <div className="text-[11px] font-mono text-muted-foreground">{u.email}</div>
                  </TableCell>
                  <TableCell>
                    <span className="font-mono text-xs">{u.phone || '-'}</span>
                  </TableCell>
                  <TableCell>
                    <Badge variant="secondary" className="font-mono text-[10px] px-2 py-0.5">
                      {u.role}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    {u.isActive ? (
                      <span className="inline-flex items-center px-2 py-0.5 rounded-[6px] text-[10px] font-mono font-bold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30">
                        Active
                      </span>
                    ) : (
                      <span className="inline-flex items-center px-2 py-0.5 rounded-[6px] text-[10px] font-mono font-bold bg-rose-500/15 text-rose-600 dark:text-rose-400 border border-rose-500/30">
                        Deactivated
                      </span>
                    )}
                  </TableCell>
                  <TableCell>
                    <span className="text-[11px] font-mono text-muted-foreground">
                      {u.createdAt ? new Date(u.createdAt).toLocaleDateString('id-ID') : '-'}
                    </span>
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      variant={u.isActive ? 'outline' : 'secondary'}
                      size="sm"
                      onClick={() =>
                        toggleActiveMutation.mutate({
                          id: u.id,
                          isActive: !u.isActive,
                        })
                      }
                      className="rounded-[8px] text-[11px] h-7 px-2.5"
                    >
                      {u.isActive ? (
                        <>
                          <UserX className="h-3 w-3 mr-1 text-rose-500" />
                          Nonaktifkan
                        </>
                      ) : (
                        <>
                          <UserCheck className="h-3 w-3 mr-1 text-emerald-500" />
                          Aktifkan
                        </>
                      )}
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* Modal Dialog: Provision Staff */}
      <Dialog open={createModalOpen} onOpenChange={setCreateModalOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Buat Akun Staf Dealer Baru</DialogTitle>
            <p className="text-xs text-muted-foreground">
              Tentukan hak akses peran operasional (RBAC) dan kredensial awal.
            </p>
          </DialogHeader>

          <div className="space-y-3 py-2">
            <div className="space-y-1">
              <Label>Nama Lengkap Staf *</Label>
              <Input
                placeholder="Rian Pratama"
                value={formData.fullName}
                onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                className="rounded-[12px] h-8 text-xs"
                required
              />
            </div>

            <div className="space-y-1">
              <Label>Email Korporat / Staf *</Label>
              <Input
                type="email"
                placeholder="rian.sales@automobil.com"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                className="rounded-[12px] h-8 text-xs font-mono"
                required
              />
            </div>

            <div className="space-y-1">
              <Label>Password Awal *</Label>
              <Input
                type="password"
                placeholder="Password123!"
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                className="rounded-[12px] h-8 text-xs font-mono"
                required
              />
            </div>

            <div className="space-y-1">
              <Label>Nomor Kontak / Telepon</Label>
              <Input
                placeholder="+628123456789"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                className="rounded-[12px] h-8 text-xs font-mono"
              />
            </div>

            <div className="space-y-1">
              <Label>Peran Operasional (Role) *</Label>
              <select
                value={formData.role}
                onChange={(e) => setFormData({ ...formData, role: e.target.value as UserRole })}
                className="w-full h-9 rounded-[12px] border border-input bg-card px-3 text-xs"
              >
                <option value="SALES">SALES (Sales Executive)</option>
                <option value="SALES_MANAGER">SALES_MANAGER (Manajer Penjualan)</option>
                <option value="INVENTORY_STAFF">INVENTORY_STAFF (Petugas Gudang Showroom)</option>
                <option value="FINANCE_STAFF">FINANCE_STAFF (Kasir & Finansial)</option>
                <option value="WORKSHOP_STAFF">WORKSHOP_STAFF (Mekanik & Bengkel)</option>
                <option value="MANAGEMENT">MANAGEMENT (Direksi & Eksekutif)</option>
                <option value="ADMIN">ADMIN (System Administrator)</option>
              </select>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" size="sm" onClick={() => setCreateModalOpen(false)} className="rounded-[12px]">
              Batal
            </Button>
            <Button
              size="sm"
              onClick={() => createMutation.mutate()}
              disabled={createMutation.isPending || !formData.fullName || !formData.email || !formData.password}
              className="rounded-[12px]"
            >
              {createMutation.isPending ? 'Menyimpan...' : 'Buat Akun'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};
