import React, { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { userApi } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { User, UserRole } from '../../types/auth';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { Badge } from '../../components/ui/badge';
import { Avatar, AvatarFallback } from '../../components/ui/avatar';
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
  DialogDescription,
  DialogFooter,
} from '../../components/ui/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '../../components/ui/dropdown-menu';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../components/ui/select';
import {
  Users,
  UserCheck,
  UserX,
  Plus,
  Search,
  ShieldCheck,
  MoreHorizontal,
  KeyRound,
  Edit2,
  RotateCcw,
  ShieldAlert,
  Filter,
} from 'lucide-react';

interface RoleConfig {
  label: string;
  badgeClass: string;
  description: string;
}

const ROLE_CONFIG: Record<UserRole, RoleConfig> = {
  ADMIN: {
    label: 'Administrator',
    badgeClass: 'border-zinc-300 bg-zinc-100 text-zinc-900',
    description: 'Akses penuh ke seluruh konfigurasi sistem',
  },
  MANAGEMENT: {
    label: 'Manajemen Eksekutif',
    badgeClass: 'border-purple-200 bg-purple-50 text-purple-700',
    description: 'Akses laporan, analitik, dan persetujuan',
  },
  SALES_MANAGER: {
    label: 'Manajer Penjualan',
    badgeClass: 'border-blue-200 bg-blue-50 text-blue-700',
    description: 'Pengawasan tim penjualan dan persetujuan diskon',
  },
  SALES: {
    label: 'Sales Executive',
    badgeClass: 'border-sky-200 bg-sky-50 text-sky-700',
    description: 'Manajemen prospek dan pemesanan unit kendaraan',
  },
  INVENTORY_STAFF: {
    label: 'Staf Gudang Mobil',
    badgeClass: 'border-amber-200 bg-amber-50 text-amber-700',
    description: 'Manajemen armada dan stok showroom',
  },
  SPARE_PART_STAFF: {
    label: 'Staf Suku Cadang',
    badgeClass: 'border-orange-200 bg-orange-50 text-orange-700',
    description: 'Katalog suku cadang dan kasir penjualan part',
  },
  WORKSHOP_STAFF: {
    label: 'Staf Bengkel & SA',
    badgeClass: 'border-teal-200 bg-teal-50 text-teal-700',
    description: 'Penerimaan servis dan surat perintah kerja',
  },
  FINANCE_STAFF: {
    label: 'Staf Keuangan & Kasir',
    badgeClass: 'border-emerald-200 bg-emerald-50 text-emerald-700',
    description: 'Verifikasi pembayaran dan pembukuan kasir',
  },
  CUSTOMER: {
    label: 'Pelanggan',
    badgeClass: 'border-zinc-200 bg-zinc-50 text-zinc-700',
    description: 'Akun pelanggan showroom dan bengkel',
  },
};

const SELECTABLE_ROLES: UserRole[] = [
  'SALES',
  'SALES_MANAGER',
  'INVENTORY_STAFF',
  'SPARE_PART_STAFF',
  'FINANCE_STAFF',
  'WORKSHOP_STAFF',
  'MANAGEMENT',
  'ADMIN',
];

export const UsersManagementPage: React.FC = () => {
  const { role: currentRole } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Filter & Search states
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');

  // Dialog states
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [editUser, setEditUser] = useState<User | null>(null);
  const [passwordResetUser, setPasswordResetUser] = useState<User | null>(null);
  const [statusConfirmUser, setStatusConfirmUser] = useState<User | null>(null);

  // Form states
  const [createFormData, setCreateFormData] = useState({
    fullName: '',
    email: '',
    password: '',
    phone: '',
    role: 'SALES' as UserRole,
  });

  const [editFormData, setEditFormData] = useState({
    fullName: '',
    phone: '',
    role: 'SALES' as UserRole,
  });

  const [newPassword, setNewPassword] = useState('');

  // Fetch users list
  const { data: usersData, isLoading } = useQuery({
    queryKey: ['admin-users', search, roleFilter],
    queryFn: () =>
      userApi.getUsers({
        search: search || undefined,
        role: roleFilter === 'ALL' ? undefined : roleFilter,
        limit: 100,
      }),
  });

  const rawUsers: User[] = usersData?.data?.items || [];

  // Filter status di sisi client jika filter status dipilih
  const users = useMemo(() => {
    if (statusFilter === 'ALL') return rawUsers;
    const isActiveTarget = statusFilter === 'ACTIVE';
    return rawUsers.filter((u) => u.isActive === isActiveTarget);
  }, [rawUsers, statusFilter]);

  // Statistik KPI ringkas
  const stats = useMemo(() => {
    const total = rawUsers.length;
    const active = rawUsers.filter((u) => u.isActive).length;
    const inactive = total - active;
    const distinctRoles = new Set(rawUsers.map((u) => u.role)).size;
    return { total, active, inactive, distinctRoles };
  }, [rawUsers]);

  // Mutation: Tambah Staf Baru
  const createMutation = useMutation({
    mutationFn: () => userApi.createUser(createFormData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
      setCreateModalOpen(false);
      setCreateFormData({
        fullName: '',
        email: '',
        password: '',
        phone: '',
        role: 'SALES',
      });
      toast.success('Akun staf baru berhasil dibuat dan siap digunakan.', 'Staf Ditambahkan');
    },
    onError: (err: any) => {
      toast.error(
        err.response?.data?.message || 'Gagal membuat akun staf. Periksa kembali kelengkapan data.',
        'Operasi Gagal'
      );
    },
  });

  // Mutation: Ubah Data Staf
  const editMutation = useMutation({
    mutationFn: () => {
      if (!editUser) throw new Error('Data staf tidak ditemukan');
      return userApi.updateUser(editUser.id, editFormData);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
      setEditUser(null);
      toast.success('Data staf dan peran akses berhasil diperbarui.', 'Pembaruan Berhasil');
    },
    onError: (err: any) => {
      toast.error(
        err.response?.data?.message || 'Gagal memperbarui data staf.',
        'Operasi Gagal'
      );
    },
  });

  // Mutation: Reset Kata Sandi
  const resetPasswordMutation = useMutation({
    mutationFn: () => {
      if (!passwordResetUser) throw new Error('Data staf tidak ditemukan');
      return userApi.updateUser(passwordResetUser.id, { password: newPassword });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
      setPasswordResetUser(null);
      setNewPassword('');
      toast.success('Kata sandi staf telah berhasil diatur ulang.', 'Kata Sandi Diperbarui');
    },
    onError: (err: any) => {
      toast.error(
        err.response?.data?.message || 'Gagal mengatur ulang kata sandi.',
        'Operasi Gagal'
      );
    },
  });

  // Mutation: Ubah Status Aktif (Aktif / Nonaktif)
  const toggleActiveMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: number; isActive: boolean }) =>
      userApi.updateUser(id, { isActive }),
    onSuccess: (_, vars) => {
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
      setStatusConfirmUser(null);
      if (vars.isActive) {
        toast.success('Akun staf telah diaktifkan kembali.', 'Akun Aktif');
      } else {
        toast.info('Akun staf telah dinonaktifkan dari sistem.', 'Akun Dinonaktifkan');
      }
    },
    onError: (err: any) => {
      toast.error(
        err.response?.data?.message || 'Gagal mengubah status aktif staf.',
        'Operasi Gagal'
      );
    },
  });

  // Helper buka modal edit
  const handleOpenEdit = (user: User) => {
    setEditUser(user);
    setEditFormData({
      fullName: user.fullName,
      phone: user.phone || '',
      role: user.role,
    });
  };

  // Helper reset filter
  const hasActiveFilters = search !== '' || roleFilter !== 'ALL' || statusFilter !== 'ALL';
  const handleResetFilters = () => {
    setSearch('');
    setRoleFilter('ALL');
    setStatusFilter('ALL');
  };

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map((n) => n[0])
      .filter(Boolean)
      .slice(0, 2)
      .join('')
      .toUpperCase();
  };

  if (currentRole !== 'ADMIN') {
    return (
      <div className="p-8 text-center space-y-3 bg-white border border-zinc-200/80 rounded-[14px] shadow-xs">
        <ShieldAlert className="h-10 w-10 mx-auto text-rose-600" />
        <h3 className="text-base font-bold text-zinc-900">Akses Terbatas</h3>
        <p className="text-xs text-zinc-600 max-w-sm mx-auto">
          Hanya Administrator sistem yang memiliki wewenang untuk mengelola akun dan hak akses staf.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* 1. Header Halaman Ringkas */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-1 border-b border-zinc-200/80">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-zinc-900">
            Manajemen Staf & Akses
          </h1>
          <p className="text-xs text-zinc-600 mt-0.5">
            Kelola akun staf dealer, peran operasional, dan status akses pengguna sistem.
          </p>
        </div>

        <Button
          onClick={() => setCreateModalOpen(true)}
          className="rounded-lg h-9 text-xs font-semibold gap-1.5 self-start sm:self-auto bg-zinc-900 text-white hover:bg-zinc-800 shadow-xs"
        >
          <Plus className="h-4 w-4" />
          Tambah Staf
        </Button>
      </div>

      {/* 2. Strip Metrik KPI Kompak */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="bg-white border border-zinc-200/80 rounded-[14px] p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-zinc-500">Total Akun</span>
            <Users className="h-4 w-4 text-zinc-400" />
          </div>
          <div className="mt-2 text-2xl font-bold font-mono tracking-tight text-zinc-900">
            {stats.total}
          </div>
          <p className="mt-1 text-[11px] text-zinc-500">Seluruh pengguna terdaftar</p>
        </div>

        <div className="bg-white border border-zinc-200/80 rounded-[14px] p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-zinc-500">Staf Aktif</span>
            <UserCheck className="h-4 w-4 text-emerald-600" />
          </div>
          <div className="mt-2 text-2xl font-bold font-mono tracking-tight text-emerald-700">
            {stats.active}
          </div>
          <p className="mt-1 text-[11px] text-zinc-500">Dapat login & beroperasi</p>
        </div>

        <div className="bg-white border border-zinc-200/80 rounded-[14px] p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-zinc-500">Staf Nonaktif</span>
            <UserX className="h-4 w-4 text-zinc-400" />
          </div>
          <div className="mt-2 text-2xl font-bold font-mono tracking-tight text-zinc-600">
            {stats.inactive}
          </div>
          <p className="mt-1 text-[11px] text-zinc-500">Akses sistem ditangguhkan</p>
        </div>

        <div className="bg-white border border-zinc-200/80 rounded-[14px] p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-zinc-500">Peran Terdaftar</span>
            <ShieldCheck className="h-4 w-4 text-blue-600" />
          </div>
          <div className="mt-2 text-2xl font-bold font-mono tracking-tight text-zinc-900">
            {stats.distinctRoles}
          </div>
          <p className="mt-1 text-[11px] text-zinc-500">Kategori wewenang aktif</p>
        </div>
      </div>

      {/* 3. Search & Filter Bar Kompak (Sejajar) */}
      <div className="p-3 rounded-xl bg-white border border-zinc-200/80 shadow-xs flex flex-col md:flex-row items-center gap-2.5">
        <div className="relative flex-1 w-full md:w-auto">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-zinc-400" />
          <Input
            placeholder="Cari nama staf, email, atau telepon..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 h-9 rounded-lg text-xs border-zinc-200 bg-white w-full"
          />
        </div>

        <div className="flex items-center gap-2 w-full md:w-auto shrink-0 justify-end flex-wrap sm:flex-nowrap">
          {/* Dropdown Filter Peran */}
          <Select value={roleFilter} onValueChange={setRoleFilter}>
            <SelectTrigger className="h-9 w-full sm:w-[170px] rounded-lg text-xs border-zinc-200 bg-white">
              <div className="flex items-center gap-1.5 truncate">
                <Filter className="h-3.5 w-3.5 text-zinc-400 shrink-0" />
                <SelectValue placeholder="Semua Peran" />
              </div>
            </SelectTrigger>
            <SelectContent className="rounded-lg">
              <SelectItem value="ALL" className="text-xs rounded-md">
                Semua Peran
              </SelectItem>
              {Object.entries(ROLE_CONFIG).map(([key, config]) => (
                <SelectItem key={key} value={key} className="text-xs rounded-md">
                  {config.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* Dropdown Filter Status */}
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="h-9 w-full sm:w-[140px] rounded-lg text-xs border-zinc-200 bg-white">
              <div className="flex items-center gap-1.5 truncate">
                <Filter className="h-3.5 w-3.5 text-zinc-400 shrink-0" />
                <SelectValue placeholder="Semua Status" />
              </div>
            </SelectTrigger>
            <SelectContent className="rounded-lg">
              <SelectItem value="ALL" className="text-xs rounded-md">
                Semua Status
              </SelectItem>
              <SelectItem value="ACTIVE" className="text-xs rounded-md">
                Aktif
              </SelectItem>
              <SelectItem value="INACTIVE" className="text-xs rounded-md">
                Nonaktif
              </SelectItem>
            </SelectContent>
          </Select>

          {hasActiveFilters && (
            <Button
              variant="outline"
              size="sm"
              onClick={handleResetFilters}
              className="h-9 px-2.5 rounded-lg text-xs text-zinc-600 hover:text-zinc-900 border-zinc-200 shrink-0"
              title="Reset seluruh filter pencarian"
            >
              <RotateCcw className="h-3.5 w-3.5 mr-1" />
              Reset
            </Button>
          )}
        </div>
      </div>

      {/* 4. Tabel Data Staf High-Density */}
      <div className="bg-white rounded-[14px] border border-zinc-200/80 overflow-hidden shadow-xs">
        <Table>
          <TableHeader>
            <TableRow className="bg-zinc-50/75 border-b border-zinc-200 hover:bg-zinc-50/75">
              <TableHead className="text-xs font-semibold text-zinc-700 py-3 pl-4">
                Nama & Akun
              </TableHead>
              <TableHead className="text-xs font-semibold text-zinc-700 py-3">
                Nomor Telepon
              </TableHead>
              <TableHead className="text-xs font-semibold text-zinc-700 py-3">
                Peran Akses
              </TableHead>
              <TableHead className="text-xs font-semibold text-zinc-700 py-3">
                Status
              </TableHead>
              <TableHead className="text-xs font-semibold text-zinc-700 py-3">
                Terdaftar
              </TableHead>
              <TableHead className="text-xs font-semibold text-zinc-700 py-3 pr-4 text-right">
                Tindakan
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-12 text-xs text-zinc-500">
                  Memuat daftar staf dealer...
                </TableCell>
              </TableRow>
            ) : users.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-12 text-xs text-zinc-500">
                  Tidak ada data staf yang sesuai dengan filter pencarian.
                </TableCell>
              </TableRow>
            ) : (
              users.map((u) => {
                const roleConfig = ROLE_CONFIG[u.role] || {
                  label: u.role,
                  badgeClass: 'border-zinc-200 bg-zinc-100 text-zinc-700',
                  description: '',
                };

                return (
                  <TableRow key={u.id} className="hover:bg-zinc-50/50 transition-colors border-b border-zinc-100">
                    {/* Nama & Email dengan Avatar */}
                    <TableCell className="py-3 pl-4">
                      <div className="flex items-center gap-2.5">
                        <Avatar className="h-8 w-8 rounded-full border border-zinc-200 bg-zinc-100">
                          <AvatarFallback className="text-xs font-bold text-zinc-700 bg-zinc-100">
                            {getInitials(u.fullName || 'User')}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <div className="font-semibold text-xs text-zinc-900 leading-tight">
                            {u.fullName}
                          </div>
                          <div className="text-[11px] font-mono text-zinc-500 mt-0.5 select-text">
                            {u.email}
                          </div>
                        </div>
                      </div>
                    </TableCell>

                    {/* Nomor Telepon */}
                    <TableCell className="py-3">
                      <span className="font-mono text-xs text-zinc-700 select-text">
                        {u.phone || '-'}
                      </span>
                    </TableCell>

                    {/* Peran Akses */}
                    <TableCell className="py-3">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-medium border select-text ${roleConfig.badgeClass}`}
                        title={roleConfig.description}
                      >
                        {roleConfig.label}
                      </span>
                    </TableCell>

                    {/* Status Akun (Semantic Tinted Glass Badges) */}
                    <TableCell className="py-3">
                      {u.isActive ? (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-medium border bg-emerald-50 text-emerald-700 border-emerald-200 select-text">
                          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 mr-1.5" />
                          Aktif
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-medium border bg-zinc-100 text-zinc-700 border-zinc-200 select-text">
                          <span className="h-1.5 w-1.5 rounded-full bg-zinc-400 mr-1.5" />
                          Nonaktif
                        </span>
                      )}
                    </TableCell>

                    {/* Terdaftar */}
                    <TableCell className="py-3">
                      <span className="text-[11px] font-mono text-zinc-500">
                        {u.createdAt
                          ? new Date(u.createdAt).toLocaleDateString('id-ID', {
                              day: '2-digit',
                              month: 'short',
                              year: 'numeric',
                            })
                          : '-'}
                      </span>
                    </TableCell>

                    {/* Tindakan (Menu Titik Tiga Kompak) */}
                    <TableCell className="py-3 pr-4 text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant="outline"
                            size="sm"
                            className="h-8 w-8 p-0 rounded-md border-zinc-200 text-zinc-600 hover:text-zinc-900"
                            aria-label={`Opsi untuk ${u.fullName}`}
                          >
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-48 rounded-lg p-1">
                          <DropdownMenuItem
                            onClick={() => handleOpenEdit(u)}
                            className="text-xs rounded-md cursor-pointer"
                          >
                            <Edit2 className="h-3.5 w-3.5 mr-2 text-zinc-500" />
                            Ubah Data & Peran
                          </DropdownMenuItem>

                          <DropdownMenuItem
                            onClick={() => {
                              setPasswordResetUser(u);
                              setNewPassword('');
                            }}
                            className="text-xs rounded-md cursor-pointer"
                          >
                            <KeyRound className="h-3.5 w-3.5 mr-2 text-zinc-500" />
                            Atur Ulang Kata Sandi
                          </DropdownMenuItem>

                          <DropdownMenuSeparator className="my-1" />

                          <DropdownMenuItem
                            onClick={() => setStatusConfirmUser(u)}
                            className={`text-xs rounded-md cursor-pointer ${
                              u.isActive ? 'text-rose-600 focus:text-rose-700' : 'text-emerald-700 focus:text-emerald-800'
                            }`}
                          >
                            {u.isActive ? (
                              <>
                                <UserX className="h-3.5 w-3.5 mr-2 text-rose-500" />
                                Nonaktifkan Akun
                              </>
                            ) : (
                              <>
                                <UserCheck className="h-3.5 w-3.5 mr-2 text-emerald-500" />
                                Aktifkan Akun
                              </>
                            )}
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>

      {/* Modal 1: Tambah Akun Staf Baru */}
      <Dialog open={createModalOpen} onOpenChange={setCreateModalOpen}>
        <DialogContent className="max-w-md rounded-[14px] p-5 max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-zinc-900">
              Tambah Staf Dealer Baru
            </DialogTitle>
            <DialogDescription className="text-xs text-zinc-600">
              Lengkapi identitas staf dan tentukan peran akses operasional yang sesuai.
            </DialogDescription>
          </DialogHeader>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              createMutation.mutate();
            }}
            className="space-y-3.5 py-2"
          >
            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-zinc-700">Nama Lengkap *</Label>
              <Input
                placeholder="Contoh: Rian Pratama"
                value={createFormData.fullName}
                onChange={(e) =>
                  setCreateFormData({ ...createFormData, fullName: e.target.value })
                }
                className="rounded-lg h-9 text-xs"
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-zinc-700">Email Login *</Label>
              <Input
                type="email"
                placeholder="nama@automobil.com"
                value={createFormData.email}
                onChange={(e) =>
                  setCreateFormData({ ...createFormData, email: e.target.value })
                }
                className="rounded-lg h-9 text-xs font-mono"
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-zinc-700">Kata Sandi Awal *</Label>
              <Input
                type="password"
                placeholder="Minimal 6 karakter"
                value={createFormData.password}
                onChange={(e) =>
                  setCreateFormData({ ...createFormData, password: e.target.value })
                }
                className="rounded-lg h-9 text-xs font-mono"
                required
                minLength={6}
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-zinc-700">Nomor Telepon</Label>
              <Input
                placeholder="08xxxxxxxxxx"
                value={createFormData.phone}
                onChange={(e) =>
                  setCreateFormData({
                    ...createFormData,
                    phone: e.target.value.replace(/\D/g, ''),
                  })
                }
                inputMode="numeric"
                className="rounded-lg h-9 text-xs font-mono"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-zinc-700">Peran Akses Operasional *</Label>
              <Select
                value={createFormData.role}
                onValueChange={(val) =>
                  setCreateFormData({ ...createFormData, role: val as UserRole })
                }
              >
                <SelectTrigger className="w-full h-9 rounded-lg text-xs">
                  <SelectValue placeholder="Pilih peran..." />
                </SelectTrigger>
                <SelectContent className="rounded-lg">
                  {SELECTABLE_ROLES.map((roleKey) => (
                    <SelectItem key={roleKey} value={roleKey} className="text-xs rounded-md">
                      <div className="flex flex-col text-left py-0.5">
                        <span className="font-medium">{ROLE_CONFIG[roleKey].label}</span>
                        <span className="text-[10px] text-zinc-500">
                          {ROLE_CONFIG[roleKey].description}
                        </span>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <DialogFooter className="pt-2 gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setCreateModalOpen(false)}
                className="rounded-lg h-9 text-xs"
              >
                Batal
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={
                  createMutation.isPending ||
                  !createFormData.fullName.trim() ||
                  !createFormData.email.trim() ||
                  !createFormData.password.trim()
                }
                className="rounded-lg h-9 text-xs bg-zinc-900 text-white hover:bg-zinc-800"
              >
                {createMutation.isPending ? 'Menyimpan...' : 'Simpan Akun'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Modal 2: Ubah Data & Peran Staf */}
      <Dialog open={!!editUser} onOpenChange={(open) => !open && setEditUser(null)}>
        <DialogContent className="max-w-md rounded-[14px] p-5 max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-zinc-900">
              Ubah Data Staf
            </DialogTitle>
            <DialogDescription className="text-xs text-zinc-600">
              Perbarui identitas, nomor telepon, atau wewenang peran staf.
            </DialogDescription>
          </DialogHeader>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              editMutation.mutate();
            }}
            className="space-y-3.5 py-2"
          >
            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-zinc-700">Email (Tetap)</Label>
              <Input
                value={editUser?.email || ''}
                disabled
                className="rounded-lg h-9 text-xs font-mono bg-zinc-100 text-zinc-500 cursor-not-allowed"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-zinc-700">Nama Lengkap *</Label>
              <Input
                value={editFormData.fullName}
                onChange={(e) =>
                  setEditFormData({ ...editFormData, fullName: e.target.value })
                }
                className="rounded-lg h-9 text-xs"
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-zinc-700">Nomor Telepon</Label>
              <Input
                value={editFormData.phone}
                onChange={(e) =>
                  setEditFormData({
                    ...editFormData,
                    phone: e.target.value.replace(/\D/g, ''),
                  })
                }
                inputMode="numeric"
                className="rounded-lg h-9 text-xs font-mono"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-zinc-700">Peran Akses Operasional *</Label>
              <Select
                value={editFormData.role}
                onValueChange={(val) =>
                  setEditFormData({ ...editFormData, role: val as UserRole })
                }
              >
                <SelectTrigger className="w-full h-9 rounded-lg text-xs">
                  <SelectValue placeholder="Pilih peran..." />
                </SelectTrigger>
                <SelectContent className="rounded-lg">
                  {SELECTABLE_ROLES.map((roleKey) => (
                    <SelectItem key={roleKey} value={roleKey} className="text-xs rounded-md">
                      <div className="flex flex-col text-left py-0.5">
                        <span className="font-medium">{ROLE_CONFIG[roleKey].label}</span>
                        <span className="text-[10px] text-zinc-500">
                          {ROLE_CONFIG[roleKey].description}
                        </span>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <DialogFooter className="pt-2 gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setEditUser(null)}
                className="rounded-lg h-9 text-xs"
              >
                Batal
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={editMutation.isPending || !editFormData.fullName.trim()}
                className="rounded-lg h-9 text-xs bg-zinc-900 text-white hover:bg-zinc-800"
              >
                {editMutation.isPending ? 'Menyimpan...' : 'Simpan Perubahan'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Modal 3: Atur Ulang Kata Sandi */}
      <Dialog
        open={!!passwordResetUser}
        onOpenChange={(open) => !open && setPasswordResetUser(null)}
      >
        <DialogContent className="max-w-sm rounded-[14px] p-5">
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-zinc-900">
              Atur Ulang Kata Sandi
            </DialogTitle>
            <DialogDescription className="text-xs text-zinc-600">
              Masukkan kata sandi baru untuk akun {passwordResetUser?.fullName}.
            </DialogDescription>
          </DialogHeader>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              resetPasswordMutation.mutate();
            }}
            className="space-y-3.5 py-2"
          >
            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-zinc-700">Kata Sandi Baru *</Label>
              <Input
                type="password"
                placeholder="Minimal 6 karakter"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="rounded-lg h-9 text-xs font-mono"
                required
                minLength={6}
                autoFocus
              />
            </div>

            <DialogFooter className="pt-2 gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setPasswordResetUser(null);
                  setNewPassword('');
                }}
                className="rounded-lg h-9 text-xs"
              >
                Batal
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={resetPasswordMutation.isPending || newPassword.length < 6}
                className="rounded-lg h-9 text-xs bg-zinc-900 text-white hover:bg-zinc-800"
              >
                {resetPasswordMutation.isPending ? 'Memproses...' : 'Simpan Kata Sandi'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Modal 4: Konfirmasi Ubah Status (Aktifkan / Nonaktifkan) */}
      <Dialog
        open={!!statusConfirmUser}
        onOpenChange={(open) => !open && setStatusConfirmUser(null)}
      >
        <DialogContent className="max-w-sm rounded-[14px] p-5">
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-zinc-900">
              {statusConfirmUser?.isActive ? 'Nonaktifkan Akun Staf' : 'Aktifkan Akun Staf'}
            </DialogTitle>
            <DialogDescription className="text-xs text-zinc-600 pt-1 leading-relaxed">
              {statusConfirmUser?.isActive ? (
                <>
                  Apakah Anda yakin ingin menonaktifkan akun <strong>{statusConfirmUser?.fullName}</strong>?
                  Staf tidak akan dapat login ke dashboard hingga diaktifkan kembali.
                </>
              ) : (
                <>
                  Aktifkan kembali akses akun untuk <strong>{statusConfirmUser?.fullName}</strong>?
                  Staf akan dapat login kembali dengan peran sebelumnya.
                </>
              )}
            </DialogDescription>
          </DialogHeader>

          <DialogFooter className="pt-3 gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setStatusConfirmUser(null)}
              className="rounded-lg h-9 text-xs"
            >
              Batal
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={() => {
                if (statusConfirmUser) {
                  toggleActiveMutation.mutate({
                    id: statusConfirmUser.id,
                    isActive: !statusConfirmUser.isActive,
                  });
                }
              }}
              disabled={toggleActiveMutation.isPending}
              className={`rounded-lg h-9 text-xs ${
                statusConfirmUser?.isActive
                  ? 'bg-rose-600 hover:bg-rose-700 text-white'
                  : 'bg-emerald-600 hover:bg-emerald-700 text-white'
              }`}
            >
              {toggleActiveMutation.isPending
                ? 'Memproses...'
                : statusConfirmUser?.isActive
                ? 'Ya, Nonaktifkan'
                : 'Ya, Aktifkan'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};
