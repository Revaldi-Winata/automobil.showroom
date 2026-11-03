import React from 'react';
import { useAuth } from '../../context/AuthContext';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../components/ui/card';
import { Badge } from '../../components/ui/badge';
import {
  ShieldCheck,
  User,
  Monitor,
  Sliders,
  Globe2,
  Touchpad,
} from 'lucide-react';

export const SettingsPage: React.FC = () => {
  const { user, role } = useAuth();

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-12">
      {/* Page Header */}
      <div className="space-y-1">
        <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-zinc-900">
          Pengaturan & Profil Pengguna
        </h2>
        <p className="text-xs sm:text-sm text-zinc-500">
          Informasi akun pengguna aktif, hak akses operasional, dan parameter sistem AutoMobil Dealership OS.
        </p>
      </div>

      {/* 1. User Profile & Active Session Information */}
      <Card className="rounded-xl border border-zinc-200/80 bg-white shadow-xs">
        <CardHeader className="p-5 sm:p-6 border-b border-zinc-100">
          <div className="flex items-center gap-2.5">
            <div className="h-8 w-8 rounded-lg bg-zinc-100 flex items-center justify-center text-zinc-700">
              <User className="h-4 w-4" />
            </div>
            <div>
              <CardTitle className="text-base font-bold text-zinc-900">Profil & Sesi Aktif</CardTitle>
              <CardDescription className="text-xs text-zinc-500">
                Informasi identitas akun dan hak akses operasional yang sedang terhubung.
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-5 sm:p-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-4 rounded-xl bg-zinc-50 border border-zinc-200/70 space-y-1">
              <span className="text-xs uppercase tracking-wider text-zinc-400 font-semibold">
                Nama Lengkap
              </span>
              <p className="font-bold text-sm text-zinc-900 truncate">{user?.fullName || 'Pengguna Showroom'}</p>
            </div>

            <div className="p-4 rounded-xl bg-zinc-50 border border-zinc-200/70 space-y-1">
              <span className="text-xs uppercase tracking-wider text-zinc-400 font-semibold">
                Alamat Email
              </span>
              <p className="text-xs truncate text-zinc-600">{user?.email || 'user@automobil.local'}</p>
            </div>

            <div className="p-4 rounded-xl bg-zinc-50 border border-zinc-200/70 space-y-1">
              <span className="text-xs uppercase tracking-wider text-zinc-400 font-semibold">
                Peran Otorisasi (RBAC)
              </span>
              <div className="pt-0.5">
                <Badge variant="secondary" className="text-xs px-2 py-0.5 bg-zinc-200/70 text-zinc-800">
                  <ShieldCheck className="h-3 w-3 mr-1 text-emerald-600 inline" />
                  {role}
                </Badge>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-zinc-50 border border-zinc-200/70 space-y-1">
              <span className="text-xs uppercase tracking-wider text-zinc-400 font-semibold">
                Status Keamanan
              </span>
              <div className="flex items-center gap-1.5 pt-1 text-xs font-semibold text-emerald-700">
                <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse"></span>
                SESI AKTIF & VALID
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 2. System Architecture & Ergonomic Standard Specs */}
      <Card className="rounded-xl border border-zinc-200/80 bg-white shadow-xs">
        <CardHeader className="p-5 sm:p-6 border-b border-zinc-100">
          <div className="flex items-center gap-2.5">
            <div className="h-8 w-8 rounded-lg bg-zinc-100 flex items-center justify-center text-zinc-700">
              <Sliders className="h-4 w-4" />
            </div>
            <div>
              <CardTitle className="text-base font-bold text-zinc-900">Standar Desain & Ergonomi Dashboard</CardTitle>
              <CardDescription className="text-xs text-zinc-500">
                Pedoman kenyamanan visual, keterbacaan tipografi, dan standar aksesibilitas interaksi.
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-5 sm:p-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs leading-relaxed">
            <div className="p-4 rounded-xl bg-zinc-50 border border-zinc-200/70 space-y-2">
              <div className="flex items-center gap-2 font-bold text-sm text-zinc-900">
                <Globe2 className="h-4 w-4 text-zinc-700" />
                Format Bahasa Hibrida
              </div>
              <p className="text-zinc-600">
                Label kolom dan istilah teknis otomotif distandarkan dalam bahasa Inggris (VIN, OTR Price, Quotation), sedangkan panduan dan deskripsi kontekstual disajikan dalam bahasa Indonesia yang ramah pengguna.
              </p>
            </div>

            <div className="p-4 rounded-xl bg-zinc-50 border border-zinc-200/70 space-y-2">
              <div className="flex items-center gap-2 font-bold text-sm text-zinc-900">
                <Touchpad className="h-4 w-4 text-zinc-700" />
                Ergonomi Sentuh (Min 40-44px)
              </div>
              <p className="text-zinc-600">
                Seluruh elemen masukan formulir, tombol aksi, dan target interaktif dirancang dengan dimensi sentuh optimal untuk memastikan pengoperasian lancar di perangkat tablet dan desktop showroom.
              </p>
            </div>

            <div className="p-4 rounded-xl bg-zinc-50 border border-zinc-200/70 space-y-2">
              <div className="flex items-center gap-2 font-bold text-sm text-zinc-900">
                <Monitor className="h-4 w-4 text-zinc-700" />
                Kenyamanan Tipografi (Inter)
              </div>
              <p className="text-zinc-600">
                Menggunakan tipografi standar industri Inter yang terkalibrasi untuk keterbacaan tinggi tanpa distorsi visual pada beragam resolusi layar.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default SettingsPage;
