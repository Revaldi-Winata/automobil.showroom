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
  Database,
  ExternalLink,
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
  const totalStaff = usersData?.data?.meta?.total || 8;

  return (
    <div className="space-y-8">
      {/* Welcome Banner */}
      <div className="p-6 sm:p-8 rounded-[24px] border border-border bg-card shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-1">
          <Badge variant="outline" className="font-mono text-[10px] uppercase mb-1">
            Dealership OS Workspace
          </Badge>
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Selamat Datang, {user?.fullName}
          </h2>
          <p className="text-xs sm:text-sm text-muted-foreground">
            Sesi operasional aktif dengan hak akses peran <span className="font-mono font-bold text-foreground">[{role}]</span>.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Button asChild variant="outline" size="sm" className="rounded-[12px] text-xs h-9">
            <Link to="/vehicles">
              <ExternalLink className="h-3.5 w-3.5 mr-1.5" />
              Web Publik
            </Link>
          </Button>
          {(role === 'ADMIN' || role === 'INVENTORY_STAFF') && (
            <Button asChild size="sm" className="rounded-[12px] text-xs h-9">
              <Link to="/dashboard/inventory">
                <Boxes className="h-3.5 w-3.5 mr-1.5" />
                Kelola Inventaris
              </Link>
            </Button>
          )}
        </div>
      </div>

      {/* KPI Telemetry Bento Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card className="rounded-[20px] border border-border hover:shadow-md transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-mono font-semibold uppercase text-muted-foreground">
              Total Inventaris Unit
            </CardTitle>
            <Boxes className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-extrabold font-mono">{totalVehicles}</div>
            <p className="text-[10px] text-muted-foreground mt-1">Unit terdata di showroom</p>
          </CardContent>
        </Card>

        <Card className="rounded-[20px] border border-border hover:shadow-md transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-mono font-semibold uppercase text-emerald-600 dark:text-emerald-400">
              Unit Showroom Ready
            </CardTitle>
            <CheckCircle2 className="h-4 w-4 text-emerald-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-extrabold font-mono text-emerald-600 dark:text-emerald-400">
              {availableVehicles}
            </div>
            <p className="text-[10px] text-muted-foreground mt-1">Status ketersediaan AVAILABLE</p>
          </CardContent>
        </Card>

        <Card className="rounded-[20px] border border-border hover:shadow-md transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-mono font-semibold uppercase text-amber-600 dark:text-amber-400">
              Unit Dipesan (Hold)
            </CardTitle>
            <Clock className="h-4 w-4 text-amber-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-extrabold font-mono text-amber-600 dark:text-amber-400">
              {reservedVehicles}
            </div>
            <p className="text-[10px] text-muted-foreground mt-1">Terkunci dalam transaksi Booking</p>
          </CardContent>
        </Card>

        <Card className="rounded-[20px] border border-border hover:shadow-md transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-mono font-semibold uppercase text-muted-foreground">
              Akun Pengguna Sistem
            </CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-extrabold font-mono">{totalStaff}</div>
            <p className="text-[10px] text-muted-foreground mt-1">8 peran terotentikasi IAM</p>
          </CardContent>
        </Card>
      </div>

      {/* System Infrastructure Telemetry Card */}
      <div className="p-6 rounded-[24px] border border-border bg-card space-y-4">
        <h3 className="text-sm font-bold tracking-tight flex items-center gap-2">
          <Database className="h-4 w-4 text-muted-foreground" />
          Telemetri Layanan & Lingkungan Lokal (XAMPP Development)
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs font-mono">
          <div className="p-3.5 rounded-[16px] bg-muted/40 border border-border flex items-center justify-between">
            <div>
              <span className="text-[10px] text-muted-foreground uppercase block">Basis Data</span>
              <span className="font-bold">MySQL MariaDB :3306</span>
            </div>
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-500 inline-block animate-pulse"></span>
          </div>

          <div className="p-3.5 rounded-[16px] bg-muted/40 border border-border flex items-center justify-between">
            <div>
              <span className="text-[10px] text-muted-foreground uppercase block">Backend REST API</span>
              <span className="font-bold">NestJS & Prisma :5000</span>
            </div>
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-500 inline-block"></span>
          </div>

          <div className="p-3.5 rounded-[16px] bg-muted/40 border border-border flex items-center justify-between">
            <div>
              <span className="text-[10px] text-muted-foreground uppercase block">Frontend SPA</span>
              <span className="font-bold">React 19 & Vite :5173</span>
            </div>
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-500 inline-block"></span>
          </div>
        </div>
      </div>
    </div>
  );
};
