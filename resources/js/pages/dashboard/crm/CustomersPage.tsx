import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { crmApi } from '../../../services/api';
import { CrmCustomer } from '../../../types/crm';
import { Badge } from '../../../components/ui/badge';
import { Button } from '../../../components/ui/button';
import { Input } from '../../../components/ui/input';
import {
  Table,
  TableHeader,
  TableRow,
  TableHead,
  TableBody,
  TableCell,
} from '../../../components/ui/table';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../../components/ui/select';
import {
  Search,
  UserPlus,
  Phone,
  Mail,
  MapPin,
  ChevronRight,
  ShieldCheck,
  Users,
  Award,
  Building,
  X,
  Filter,
} from 'lucide-react';

export const formatClassification = (cls?: string | null): string => {
  switch (cls) {
    case 'INDIVIDUAL_REGULAR':
      return 'Pelanggan Reguler';
    case 'INDIVIDUAL_VIP':
      return 'Pelanggan VIP';
    case 'CORPORATE':
      return 'Entitas Korporasi';
    default:
      return cls ? cls.replace(/_/g, ' ') : 'Pelanggan Reguler';
  }
};

export const CustomersPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedClassification, setSelectedClassification] = useState<string>('ALL');

  // 1. Fetch Customers List
  const { data: customersData, isLoading, refetch } = useQuery({
    queryKey: ['crm-customers', searchTerm, selectedClassification],
    queryFn: () =>
      crmApi.getCustomers({
        search: searchTerm.trim() || undefined,
        classification: selectedClassification !== 'ALL' ? (selectedClassification as any) : undefined,
        limit: 100,
      }),
  });

  const customers: CrmCustomer[] = customersData?.data?.items || [];

  // Metrics
  const totalCustomers = customersData?.data?.meta?.total || customers.length;
  const vipCount = customers.filter((c) => c.classification === 'INDIVIDUAL_VIP').length;
  const corpCount = customers.filter((c) => c.classification === 'CORPORATE').length;

  return (
    <div className="space-y-5">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-foreground">
            Data Pelanggan
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Pusat direktori profil 360° konsumen, verifikasi data legalitas, dan kriteria mobil idaman.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Button
            type="button"
            size="sm"
            onClick={() => navigate('/dashboard/crm/customers/new')}
            className="h-9 px-3.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 shadow-xs bg-primary hover:bg-primary/90 text-primary-foreground"
          >
            <UserPlus className="h-3.5 w-3.5" />
            <span>Pelanggan Baru</span>
          </Button>
        </div>
      </div>

      {/* Sleek Horizontal Metric Strip */}
      <div className="flex items-center gap-3 bg-card px-4 py-2.5 rounded-[10px] border border-border/80 overflow-x-auto text-xs shadow-xs">
        <div className="flex items-center gap-2 pr-3 border-r border-border/50 shrink-0">
          <span className="text-muted-foreground">Total Pelanggan:</span>
          <span className="font-mono font-bold text-foreground text-sm select-text">{totalCustomers}</span>
        </div>
        <div className="flex items-center gap-2 pr-3 border-r border-border/50 shrink-0">
          <span className="text-muted-foreground">Pelanggan VIP:</span>
          <span className="font-mono font-bold text-amber-600 text-sm select-text">{vipCount}</span>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <span className="text-muted-foreground">Entitas Korporasi:</span>
          <span className="font-mono font-bold text-blue-600 text-sm select-text">{corpCount}</span>
        </div>
      </div>

      {/* Search & Filter Toolbar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-card p-3 rounded-[10px] border border-border/80 shadow-xs">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
          <Input
            placeholder="Cari nama, nomor HP, email, atau kota..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-9 h-9 rounded-lg text-xs"
          />
          {searchTerm && (
            <button
              type="button"
              onClick={() => setSearchTerm('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          <Select value={selectedClassification} onValueChange={setSelectedClassification}>
            <SelectTrigger className="h-9 w-52 rounded-lg text-xs bg-background">
              <div className="flex items-center gap-1.5 truncate">
                <Filter className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                <SelectValue placeholder="Semua Klasifikasi" />
              </div>
            </SelectTrigger>
            <SelectContent className="rounded-[10px]">
              <SelectItem value="ALL" className="text-xs">Semua Klasifikasi</SelectItem>
              <SelectItem value="INDIVIDUAL_REGULAR" className="text-xs">Individual Reguler</SelectItem>
              <SelectItem value="INDIVIDUAL_VIP" className="text-xs">Individual VIP</SelectItem>
              <SelectItem value="CORPORATE" className="text-xs">Entitas Korporasi</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Main Customers Table */}
      <div className="rounded-[14px] bg-card border border-border/80 overflow-hidden shadow-xs">
        <Table>
          <TableHeader className="bg-muted/30">
            <TableRow>
              <TableHead className="text-[11px] font-bold">Nama Konsumen</TableHead>
              <TableHead className="text-[11px] font-bold">Nomor Kontak</TableHead>
              <TableHead className="text-[11px] font-bold">Kota / Domisili</TableHead>
              <TableHead className="text-[11px] font-bold">Klasifikasi</TableHead>
              <TableHead className="text-[11px] font-bold">Verifikasi Legalitas</TableHead>
              <TableHead className="text-[11px] font-bold text-right">Aksi</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-12 text-xs text-muted-foreground font-mono">
                  Memuat data pelanggan...
                </TableCell>
              </TableRow>
            ) : customers.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-12 space-y-2 text-xs text-muted-foreground">
                  <Users className="h-8 w-8 mx-auto text-muted-foreground/30 mb-1" />
                  <p className="font-semibold text-foreground">Belum ada data pelanggan</p>
                  <p>Mulai tambahkan pelanggan baru untuk pencatatan profil 360°.</p>
                </TableCell>
              </TableRow>
            ) : (
              customers.map((c) => (
                <TableRow
                  key={c.id}
                  onClick={() => navigate(`/dashboard/crm/customers/${c.id}`)}
                  className="cursor-pointer hover:bg-muted/40 transition-colors"
                >
                  <TableCell>
                    <div className="font-semibold text-xs text-foreground">
                      {c.fullName || (c as any).full_name || 'Pelanggan Showroom'}
                    </div>
                    {c.email && (
                      <span className="text-[10px] text-muted-foreground font-mono block">
                        {c.email}
                      </span>
                    )}
                  </TableCell>
                  <TableCell>
                    <span className="font-mono text-xs text-foreground flex items-center gap-1">
                      <Phone className="h-3 w-3 text-muted-foreground" /> {c.phone}
                    </span>
                  </TableCell>
                  <TableCell>
                    <span className="text-xs text-muted-foreground flex items-center gap-1">
                      <MapPin className="h-3 w-3 text-muted-foreground/70" /> {c.city || '-'}
                    </span>
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className="text-[11px] font-semibold bg-zinc-100 text-zinc-800 border-zinc-200 rounded-md select-text">
                      {formatClassification(c.classification)}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    {c.identityNumber ? (
                      <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200 text-[10px] font-mono flex items-center gap-1 w-fit rounded-md select-text font-medium">
                        <ShieldCheck className="h-3 w-3" /> NIK Terverifikasi
                      </Badge>
                    ) : (
                      <span className="text-[10px] text-muted-foreground italic select-text">Belum Ada KTP</span>
                    )}
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={(e) => {
                        e.stopPropagation();
                        navigate(`/dashboard/crm/customers/${c.id}`);
                      }}
                      className="h-7 w-7 p-0 rounded-[8px]"
                    >
                      <ChevronRight className="h-4 w-4 text-muted-foreground" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
};
