import React, { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { userApi } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { User, UserRole } from '../../types/auth';
import { Button } from '../../components/ui/button';
import { UserStatsCards } from '../../components/users/UserStatsCards';
import { UserFilterToolbar } from '../../components/users/UserFilterToolbar';
import { UsersTable } from '../../components/users/UsersTable';
import { UserFormDialog } from '../../components/users/UserFormDialog';
import { UserResetPasswordDialog, UserStatusConfirmDialog } from '../../components/users/UserActionDialogs';
import { Plus } from 'lucide-react';

export const UsersManagementPage: React.FC = () => {
  const { user: currentUser } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [page, setPage] = useState(1);

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [resetPwUser, setResetPwUser] = useState<User | null>(null);
  const [statusUser, setStatusUser] = useState<User | null>(null);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['users', page, search, roleFilter],
    queryFn: () =>
      userApi.getUsers({
        page,
        limit: 10,
        search: search.trim() || undefined,
        role: roleFilter !== 'ALL' ? roleFilter : undefined,
      }),
  });

  const items: User[] = data?.data?.items || [];
  const meta = data?.data?.meta || { total: 0, page: 1, limit: 10, totalPages: 1 };

  const stats = useMemo(() => {
    const activeCount = items.filter((u) => u.isActive ?? true).length;
    const inactiveCount = items.length - activeCount;
    const adminCount = items.filter((u) => u.role === 'ADMIN').length;
    return { total: meta.total, activeCount, inactiveCount, adminCount };
  }, [items, meta.total]);

  const createMutation = useMutation({
    mutationFn: userApi.createUser,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      setIsFormOpen(false);
      toast.success('Akun staf baru berhasil dibuat.', 'Staf Ditambahkan');
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || 'Terjadi kesalahan.', 'Gagal Menambah Staf');
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: Parameters<typeof userApi.updateUser>[1] }) =>
      userApi.updateUser(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      setIsFormOpen(false);
      setEditingUser(null);
      setResetPwUser(null);
      setStatusUser(null);
      toast.success('Perubahan akun pengguna berhasil disimpan.', 'Data Diperbarui');
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || 'Terjadi kesalahan.', 'Gagal Memperbarui');
    },
  });

  const handleFormSubmit = (payload: { fullName: string; email?: string; password?: string; phone?: string; role: UserRole }) => {
    if (editingUser) {
      updateMutation.mutate({
        id: editingUser.id,
        payload: { fullName: payload.fullName, phone: payload.phone, role: payload.role },
      });
    } else if (payload.email && payload.password) {
      createMutation.mutate({
        fullName: payload.fullName,
        email: payload.email,
        password: payload.password,
        phone: payload.phone,
        role: payload.role,
      });
    }
  };

  const handleResetFilter = () => {
    setSearch('');
    setRoleFilter('ALL');
    setPage(1);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">Manajemen Staf & Akses</h1>
          <p className="text-sm text-muted-foreground">Kelola akun staf, peran operasional, dan status akses sistem.</p>
        </div>
        <Button
          type="button"
          onClick={() => {
            setEditingUser(null);
            setIsFormOpen(true);
          }}
        >
          <Plus className="h-4 w-4 mr-1.5" strokeWidth={1.75} />
          Tambah Staf
        </Button>
      </div>

      <UserStatsCards
        total={stats.total}
        activeCount={stats.activeCount}
        inactiveCount={stats.inactiveCount}
        adminCount={stats.adminCount}
      />

      <UserFilterToolbar
        search={search}
        onSearchChange={(v) => {
          setSearch(v);
          setPage(1);
        }}
        roleFilter={roleFilter}
        onRoleFilterChange={(v) => {
          setRoleFilter(v);
          setPage(1);
        }}
        onReset={handleResetFilter}
      />

      <UsersTable
        items={items}
        isLoading={isLoading}
        isError={isError}
        hasActiveFilter={search.trim().length > 0 || roleFilter !== 'ALL'}
        currentUserId={currentUser?.id}
        page={meta.page}
        totalPages={meta.totalPages}
        total={meta.total}
        onPageChange={setPage}
        onRefetch={refetch}
        onResetFilter={handleResetFilter}
        onEdit={(u) => {
          setEditingUser(u);
          setIsFormOpen(true);
        }}
        onResetPassword={setResetPwUser}
        onToggleStatus={setStatusUser}
      />

      <UserFormDialog
        open={isFormOpen}
        onOpenChange={(open) => {
          setIsFormOpen(open);
          if (!open) setEditingUser(null);
        }}
        editingUser={editingUser}
        currentUserId={currentUser?.id}
        isSubmitting={createMutation.isPending || updateMutation.isPending}
        onSubmit={handleFormSubmit}
      />

      <UserResetPasswordDialog
        user={resetPwUser}
        onOpenChange={(open) => !open && setResetPwUser(null)}
        isSubmitting={updateMutation.isPending}
        onConfirm={(id, password) => updateMutation.mutate({ id, payload: { password } })}
      />

      <UserStatusConfirmDialog
        user={statusUser}
        onOpenChange={(open) => !open && setStatusUser(null)}
        isSubmitting={updateMutation.isPending}
        onConfirm={(u) => updateMutation.mutate({ id: u.id, payload: { isActive: !(u.isActive ?? true) } })}
      />
    </div>
  );
};

export default UsersManagementPage;
