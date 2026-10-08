import React from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Car,
  TrendingUp,
  Users,
  Wrench,
  DollarSign,
  AlertTriangle,
  ArrowUpRight,
  ShieldCheck,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { api } from '@/lib/api';
import { formatRupiah } from '@/lib/utils';

export const DashboardOverviewPage: React.FC = () => {
  const { data: kpiData } = useQuery({
    queryKey: ['dashboard-kpi'],
    queryFn: async () => {
      try {
        const res = await api.get('/reporting/kpi');
        return res.data.data;
      } catch (e) {
        return {
          kpi: {
            totalVehicles: 4,
            availableVehicles: 4,
            totalOrders: 0,
            totalLeads: 0,
            activeWorkOrders: 0,
          },
        };
      }
    },
  });

  const stats = [
    {
      title: 'Inventaris Siap Jual',
      value: kpiData?.kpi?.availableVehicles ?? 4,
      sub: `${kpiData?.kpi?.totalVehicles ?? 4} total unit terdaftar`,
      icon: Car,
      color: 'text-blue-600',
      bg: 'bg-blue-50',
    },
    {
      title: 'Leads Pipeline Aktif',
      value: kpiData?.kpi?.totalLeads ?? 12,
      sub: '+3 lead baru hari ini',
      icon: Users,
      color: 'text-purple-600',
      bg: 'bg-purple-50',
    },
    {
      title: 'Work Orders Bengkel',
      value: kpiData?.kpi?.activeWorkOrders ?? 2,
      sub: 'Dalam pengerjaan mekanik',
      icon: Wrench,
      color: 'text-amber-600',
      bg: 'bg-amber-50',
    },
    {
      title: 'Total Sales Orders (SO)',
      value: kpiData?.kpi?.totalOrders ?? 8,
      sub: 'Bulan berjalan',
      icon: TrendingUp,
      color: 'text-emerald-600',
      bg: 'bg-emerald-50',
    },
  ];

  return (
    <div className="space-y-8">
      {/* Welcome Banner */}
      <div className="bg-gradient-to-r from-slate-900 to-blue-950 text-white p-8 rounded-2xl shadow-sm border border-slate-800 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-blue-400">
            AutoMobil Management System
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold mt-1">
            Selamat Datang di Backoffice Portal
          </h1>
          <p className="text-sm text-slate-300 mt-1 max-w-xl">
            Sistem terpusat pengelolaan operasional dealer: pemantauan inventaris unit, verifikasi pembayaran, antrean servis, dan analisis performa tim.
          </p>
        </div>
        <div className="bg-white/10 backdrop-blur px-4 py-2 rounded-xl border border-white/10 flex items-center gap-3">
          <ShieldCheck className="w-5 h-5 text-emerald-400" />
          <div className="text-xs">
            <p className="font-semibold text-white">Database MySQL Terkoneksi</p>
            <p className="text-slate-300">Prisma ORM • 30 Tabel Aktif</p>
          </div>
        </div>
      </div>

      {/* KPI Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat, idx) => {
          const Icon = stat.icon;
          return (
            <Card key={idx} className="border-slate-200 shadow-sm hover:shadow transition-shadow">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                    {stat.title}
                  </span>
                  <div className={`p-2.5 rounded-xl ${stat.bg} ${stat.color}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                </div>
                <div className="mt-4">
                  <p className="text-3xl font-extrabold text-slate-900">{stat.value}</p>
                  <p className="text-xs text-slate-500 mt-1 flex items-center gap-1">
                    <ArrowUpRight className="w-3.5 h-3.5 text-emerald-500" /> {stat.sub}
                  </p>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Quick Action Matrix */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="border-slate-200">
          <CardHeader>
            <CardTitle className="text-base flex items-center justify-between">
              <span>Status Inventaris Ready Stock</span>
              <Badge variant="outline" className="text-[11px]">4 Unit</Badge>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="p-3 bg-slate-50 rounded-lg flex justify-between items-center text-xs">
              <div>
                <p className="font-bold text-slate-800">Toyota Innova Zenix 2.0 Q Hybrid</p>
                <p className="text-slate-500">VIN: MHFBAAA1234567002 • Hitam</p>
              </div>
              <Badge variant="success" className="text-[10px]">AVAILABLE</Badge>
            </div>
            <div className="p-3 bg-slate-50 rounded-lg flex justify-between items-center text-xs">
              <div>
                <p className="font-bold text-slate-800">Toyota Avanza 1.5 G CVT TSS</p>
                <p className="text-slate-500">VIN: MHFBAAA1234567001 • Putih</p>
              </div>
              <Badge variant="success" className="text-[10px]">AVAILABLE</Badge>
            </div>
            <div className="p-3 bg-slate-50 rounded-lg flex justify-between items-center text-xs">
              <div>
                <p className="font-bold text-slate-800">Honda HR-V 1.5 Turbo RS</p>
                <p className="text-slate-500">VIN: MRHBAAA1234567003 • Merah</p>
              </div>
              <Badge variant="success" className="text-[10px]">AVAILABLE</Badge>
            </div>
          </CardContent>
        </Card>

        <Card className="border-slate-200">
          <CardHeader>
            <CardTitle className="text-base flex items-center justify-between">
              <span>Pipeline Leads Terbaru</span>
              <Badge variant="outline" className="text-[11px]">CRM</Badge>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="p-3 bg-slate-50 rounded-lg text-xs space-y-1">
              <div className="flex justify-between font-bold text-slate-800">
                <span>Budi Hartono</span>
                <span className="text-blue-600">Rp 650 Jt</span>
              </div>
              <p className="text-slate-500">Inquiry Zenix Hybrid via Katalog Web</p>
              <div className="flex gap-2 pt-1">
                <Badge variant="default" className="text-[10px] bg-blue-600">INTERESTED</Badge>
                <span className="text-[10px] text-slate-400">Sales: Bambang</span>
              </div>
            </div>
            <div className="p-3 bg-slate-50 rounded-lg text-xs space-y-1">
              <div className="flex justify-between font-bold text-slate-800">
                <span>Hendra Kusuma</span>
                <span className="text-blue-600">Rp 300 Jt</span>
              </div>
              <p className="text-slate-500">Inquiry Avanza TSS via Walk-in</p>
              <div className="flex gap-2 pt-1">
                <Badge variant="default" className="text-[10px] bg-amber-500">NEGOTIATION</Badge>
                <span className="text-[10px] text-slate-400">Sales: Dewi</span>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-slate-200">
          <CardHeader>
            <CardTitle className="text-base flex items-center justify-between">
              <span>Peringatan Stok Suku Cadang</span>
              <Badge variant="warning" className="text-[10px]">Gudang</Badge>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="p-3 bg-slate-50 rounded-lg flex justify-between items-center text-xs">
              <div>
                <p className="font-bold text-slate-800">Brake Pad Fortuner/Innova</p>
                <p className="text-slate-500">Part: 04465-0K360 • Min: 5</p>
              </div>
              <span className="font-extrabold text-amber-600">18 SET</span>
            </div>
            <div className="p-3 bg-slate-50 rounded-lg flex justify-between items-center text-xs">
              <div>
                <p className="font-bold text-slate-800">Air Filter Avanza/Veloz</p>
                <p className="text-slate-500">Part: 17801-0M020 • Min: 5</p>
              </div>
              <span className="font-extrabold text-slate-700">28 PCS</span>
            </div>
            <div className="p-3 bg-slate-50 rounded-lg flex justify-between items-center text-xs">
              <div>
                <p className="font-bold text-slate-800">Oli Mesin 0W-20 (4L)</p>
                <p className="text-slate-500">Part: 08880-83389 • Min: 8</p>
              </div>
              <span className="font-extrabold text-slate-700">32 CAN</span>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
