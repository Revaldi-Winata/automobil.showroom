import React from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../../context/AuthContext';
import { vehicleApi, userApi } from '../../services/api';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Badge } from '../../components/ui/badge';
import {
  Boxes,
  Users,
  CheckCircle2,
  Clock,
  Activity,
  ExternalLink,
  Coins,
  Settings,
} from 'lucide-react';

export const DashboardOverviewPage: React.FC = () => {
  const { user, role } = useAuth();

  const { data: vehiclesData } = useQuery({
    queryKey: ['dashboard-vehicles-summary'],
    queryFn: () => vehicleApi.getVehicles({ limit: 100 }),
  });

  const { data: usersData } = useQuery({
    queryKey: ['dashboard-users-count'],
    queryFn: () => userApi.getUsers({ limit: 1 }),
    enabled: role === 'ADMIN',
  });

  const vehicles = vehiclesData?.data?.items || [];
  const totalVehicles = vehiclesData?.data?.meta?.total || 0;
  const availableVehicles = vehicles.filter((v) => v.status === 'AVAILABLE').length;
  const reservedVehicles = vehicles.filter((v) => v.status === 'RESERVED').length;
  
  // Hitung total estimasi nilai valuasi inventaris showroom (dalam Rupiah)
  const totalAssetValue = vehicles.reduce((sum, v) => sum + Number(v.price || 0), 0);
  const formattedAssetValue =
    totalAssetValue >= 1_000_000_000
      ? `Rp ${(totalAssetValue / 1_000_000_000).toFixed(2)} M`
      : `Rp ${(totalAssetValue / 1_000_000).toFixed(0)} Jt`;

  const totalUsers = usersData?.data?.meta?.total;

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="p-6 sm:p-8 rounded-[24px] border border-border bg-card shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-1.5">
          <Badge variant="outline" className="font-mono text-[10px] uppercase tracking-wider px-2 py-0.5">
            Dealership OS Workspace
          </Badge>
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Selamat Datang, {user?.fullName}
          </h2>
          <p className="text-xs sm:text-sm text-muted-foreground">
            Sesi operasional aktif dengan hak akses peran{' '}
            <span className="font-mono font-bold text-foreground">[{role}]</span>.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0 flex-wrap">
          <Button asChild variant="outline" size="sm" className="rounded-[12px] text-xs min-h-[44px] px-4 font-semibold">
            <Link to="/vehicles">
              <ExternalLink className="h-4 w-4 mr-1.5 text-muted-foreground" />
              Public Catalog
            </Link>
          </Button>
          {(role === 'ADMIN' || role === 'INVENTORY_STAFF') && (
            <Button asChild size="sm" className="rounded-[12px] text-xs min-h-[44px] px-4 font-semibold">
              <Link to="/dashboard/inventory">
                <Boxes className="h-4 w-4 mr-1.5" />
                Manage Inventory
              </Link>
            </Button>
          )}
          <Button asChild variant="ghost" size="sm" className="rounded-[12px] text-xs min-h-[44px] px-3 font-semibold border border-border/50">
            <Link to="/dashboard/settings">
              <Settings className="h-4 w-4 mr-1.5 text-muted-foreground" />
              Settings
            </Link>
          </Button>
        </div>
      </div>

      {/* KPI Telemetry Bento Cards (4-Column Grid) - Hybrid Format */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* Card 1: Total Vehicle Inventory */}
        <Card className="rounded-[20px] border border-border bg-card hover:shadow-md transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-mono font-semibold uppercase text-muted-foreground tracking-wider">
              Total Vehicle Inventory
            </CardTitle>
            <div className="h-8 w-8 rounded-[10px] bg-muted flex items-center justify-center">
              <Boxes className="h-4 w-4 text-muted-foreground" />
            </div>
          </CardHeader>
          <CardContent className="pt-2">
            <div className="text-3xl font-extrabold font-mono tracking-tight">{totalVehicles}</div>
            <p className="text-[11px] text-muted-foreground mt-1">Total armada fisik terdaftar di showroom</p>
          </CardContent>
        </Card>

        {/* Card 2: Showroom Ready (Available) */}
        <Card className="rounded-[20px] border border-emerald-500/20 bg-card hover:shadow-md transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-mono font-semibold uppercase text-emerald-600 dark:text-emerald-400 tracking-wider">
              Showroom Ready Units
            </CardTitle>
            <div className="h-8 w-8 rounded-[10px] bg-emerald-500/10 flex items-center justify-center">
              <CheckCircle2 className="h-4 w-4 text-emerald-500" />
            </div>
          </CardHeader>
          <CardContent className="pt-2">
            <div className="text-3xl font-extrabold font-mono tracking-tight text-emerald-600 dark:text-emerald-400">
              {availableVehicles}
            </div>
            <p className="text-[11px] text-muted-foreground mt-1">Status ketersediaan AVAILABLE</p>
          </CardContent>
        </Card>

        {/* Card 3: Reserved Units (Hold) */}
        <Card className="rounded-[20px] border border-amber-500/20 bg-card hover:shadow-md transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-mono font-semibold uppercase text-amber-600 dark:text-amber-400 tracking-wider">
              Reserved Units (Hold)
            </CardTitle>
            <div className="h-8 w-8 rounded-[10px] bg-amber-500/10 flex items-center justify-center">
              <Clock className="h-4 w-4 text-amber-500" />
            </div>
          </CardHeader>
          <CardContent className="pt-2">
            <div className="text-3xl font-extrabold font-mono tracking-tight text-amber-600 dark:text-amber-400">
              {reservedVehicles}
            </div>
            <p className="text-[11px] text-muted-foreground mt-1">Terkunci dalam transaksi Booking</p>
          </CardContent>
        </Card>

        {/* Card 4: Inventory Valuation / System Users */}
        {role === 'ADMIN' && totalUsers !== undefined ? (
          <Card className="rounded-[20px] border border-border bg-card hover:shadow-md transition-shadow">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-xs font-mono font-semibold uppercase text-muted-foreground tracking-wider">
                System Staff Accounts
              </CardTitle>
              <div className="h-8 w-8 rounded-[10px] bg-muted flex items-center justify-center">
                <Users className="h-4 w-4 text-muted-foreground" />
              </div>
            </CardHeader>
            <CardContent className="pt-2">
              <div className="text-3xl font-extrabold font-mono tracking-tight">{totalUsers}</div>
              <p className="text-[11px] text-muted-foreground mt-1">Akun terdaftar dalam sistem IAM</p>
            </CardContent>
          </Card>
        ) : (
          <Card className="rounded-[20px] border border-border bg-card hover:shadow-md transition-shadow">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-xs font-mono font-semibold uppercase text-muted-foreground tracking-wider">
                Total Inventory Valuation
              </CardTitle>
              <div className="h-8 w-8 rounded-[10px] bg-muted flex items-center justify-center">
                <Coins className="h-4 w-4 text-muted-foreground" />
              </div>
            </CardHeader>
            <CardContent className="pt-2">
              <div className="text-3xl font-extrabold font-mono tracking-tight">{formattedAssetValue}</div>
              <p className="text-[11px] text-muted-foreground mt-1">Estimasi akumulasi nilai aset OTR</p>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Operational System Health Status (Executive Telemetry) */}
      <div className="p-6 sm:p-8 rounded-[24px] border border-border bg-card space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold tracking-tight flex items-center gap-2">
            <Activity className="h-4 w-4 text-muted-foreground" />
            Status Kesiapan Operasional Dealership OS
          </h3>
          <span className="text-[11px] font-mono text-emerald-500 font-semibold flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-emerald-500 inline-block animate-pulse"></span>
            Semua Layanan Aktif
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs font-mono">
          <div className="p-4 rounded-[16px] bg-muted/40 border border-border/70 flex items-center justify-between">
            <div>
              <span className="text-[10px] text-muted-foreground uppercase block font-semibold">
                Relational Database
              </span>
              <span className="font-bold text-sm">MariaDB &bull; Transaksi ACID</span>
            </div>
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-500 inline-block"></span>
          </div>

          <div className="p-4 rounded-[16px] bg-muted/40 border border-border/70 flex items-center justify-between">
            <div>
              <span className="text-[10px] text-muted-foreground uppercase block font-semibold">
                Core REST API Engine
              </span>
              <span className="font-bold text-sm">NestJS &bull; Prisma ORM</span>
            </div>
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-500 inline-block"></span>
          </div>

          <div className="p-4 rounded-[16px] bg-muted/40 border border-border/70 flex items-center justify-between">
            <div>
              <span className="text-[10px] text-muted-foreground uppercase block font-semibold">
                Web Interface Client
              </span>
              <span className="font-bold text-sm">React 19 &bull; Vite SPA</span>
            </div>
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-500 inline-block"></span>
          </div>
        </div>
      </div>
    </div>
  );
};
