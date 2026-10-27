import React from 'react';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../components/ui/card';
import { Badge } from '../../components/ui/badge';
import { Switch } from '../../components/ui/switch';
import {
  Sun,
  Moon,
  ShieldCheck,
  User,
  Monitor,
  CheckCircle2,
  Sparkles,
  Sliders,
  Globe2,
  Touchpad,
} from 'lucide-react';

export const SettingsPage: React.FC = () => {
  const { theme, setTheme } = useTheme();
  const { user, role } = useAuth();

  return (
    <div className="space-y-8 max-w-5xl mx-auto pb-12">
      {/* Page Header */}
      <div className="space-y-1.5">
        <Badge variant="outline" className="font-mono text-[10px] uppercase tracking-wider px-2.5 py-0.5">
          System Preferences & Configuration
        </Badge>
        <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
          Pengaturan & Preferensi Tampilan
        </h2>
        <p className="text-sm text-muted-foreground">
          Kelola tema antarmuka visual, profil pengguna, dan preferensi operasional Dealership OS.
        </p>
      </div>

      {/* 1. Theme Selection & Appearance Card */}
      <Card className="rounded-2xl border border-border bg-card shadow-sm overflow-hidden">
        <CardHeader className="p-6 sm:p-8 border-b border-border/60 bg-muted/20">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <div className="h-8 w-8 rounded-sm bg-primary/10 flex items-center justify-center text-primary">
                  <Sparkles className="h-4 w-4" />
                </div>
                <CardTitle className="text-lg font-bold">Tema Antarmuka (Interface Theme)</CardTitle>
              </div>
              <CardDescription className="text-xs sm:text-sm">
                Pilih gaya tampilan visual showroom Anda. Pengaturan ini otomatis tersimpan di peramban lokal.
              </CardDescription>
            </div>

            {/* Quick Toggle Switch in Header */}
            <div className="flex items-center gap-3 bg-background border border-border/80 px-4 py-2.5 rounded-lg shrink-0 self-start sm:self-auto shadow-sm">
              <span className="text-xs font-semibold flex items-center gap-1.5">
                {theme === 'dark' ? (
                  <>
                    <Moon className="h-3.5 w-3.5 text-zinc-300" />
                    <span>Mode Gelap</span>
                  </>
                ) : (
                  <>
                    <Sun className="h-3.5 w-3.5 text-amber-500" />
                    <span>Mode Terang</span>
                  </>
                )}
              </span>
              <Switch
                checked={theme === 'dark'}
                onCheckedChange={(checked) => setTheme(checked ? 'dark' : 'light')}
                aria-label="Toggle Dark and Light Mode"
              />
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-6 sm:p-8 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Dark Mode Card Option */}
            <div
              onClick={() => setTheme('dark')}
              className={`group cursor-pointer rounded-xl p-5 border-2 transition-all flex flex-col justify-between gap-4 ${
                theme === 'dark'
                  ? 'border-primary bg-zinc-900/90 text-zinc-100 shadow-lg ring-1 ring-primary/40'
                  : 'border-border bg-zinc-900/40 text-muted-foreground hover:border-zinc-700'
              }`}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setTheme('dark');
                }
              }}
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="h-8 w-8 rounded-sm bg-zinc-800 flex items-center justify-center text-zinc-100">
                      <Moon className="h-4 w-4" />
                    </div>
                    <div>
                      <h4 className="font-bold text-sm text-zinc-100">Dark Mode</h4>
                      <span className="text-[10px] font-mono text-zinc-400">Showroom Luxury (Default)</span>
                    </div>
                  </div>
                  {theme === 'dark' && (
                    <Badge variant="success" className="text-[10px] font-mono">
                      <CheckCircle2 className="h-3 w-3 mr-1 inline" /> AKTIF
                    </Badge>
                  )}
                </div>

                {/* Visual Mini Preview Mockup */}
                <div className="rounded-lg bg-[#09090B] p-3 border border-zinc-800 space-y-2">
                  <div className="h-2.5 w-24 bg-zinc-800 rounded-full"></div>
                  <div className="grid grid-cols-3 gap-1.5 pt-1">
                    <div className="h-8 bg-zinc-900 rounded-xs border border-zinc-800 p-1 flex items-center justify-center">
                      <div className="h-2 w-8 bg-zinc-700 rounded-full"></div>
                    </div>
                    <div className="h-8 bg-zinc-900 rounded-xs border border-zinc-800 p-1 flex items-center justify-center">
                      <div className="h-2 w-8 bg-zinc-700 rounded-full"></div>
                    </div>
                    <div className="h-8 bg-zinc-900 rounded-xs border border-zinc-800 p-1 flex items-center justify-center">
                      <div className="h-2 w-8 bg-zinc-700 rounded-full"></div>
                    </div>
                  </div>
                </div>

                <p className="text-xs text-zinc-400 leading-relaxed">
                  Estetika monokrom mewah (#09090B / #18181B) terkalibrasi untuk kenyamanan visual operasional showroom jangka panjang.
                </p>
              </div>

              <div className="pt-2 border-t border-zinc-800/80 flex items-center justify-between text-[11px] font-mono text-zinc-400">
                <span>Kontras WCAG AAA</span>
                <span className="font-bold text-zinc-300">Monokrom Murni</span>
              </div>
            </div>

            {/* Light Mode Card Option */}
            <div
              onClick={() => setTheme('light')}
              className={`group cursor-pointer rounded-xl p-5 border-2 transition-all flex flex-col justify-between gap-4 ${
                theme === 'light'
                  ? 'border-primary bg-zinc-100 text-zinc-900 shadow-lg ring-1 ring-primary/40'
                  : 'border-border bg-muted/40 text-muted-foreground hover:border-zinc-400'
              }`}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setTheme('light');
                }
              }}
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="h-8 w-8 rounded-sm bg-zinc-200 flex items-center justify-center text-zinc-800">
                      <Sun className="h-4 w-4 text-amber-600" />
                    </div>
                    <div>
                      <h4 className="font-bold text-sm text-zinc-900">Light Mode</h4>
                      <span className="text-[10px] font-mono text-zinc-500">Showroom Industrial Light</span>
                    </div>
                  </div>
                  {theme === 'light' && (
                    <Badge variant="success" className="text-[10px] font-mono">
                      <CheckCircle2 className="h-3 w-3 mr-1 inline" /> AKTIF
                    </Badge>
                  )}
                </div>

                {/* Visual Mini Preview Mockup */}
                <div className="rounded-lg bg-[#F1F2F4] p-3 border border-zinc-300 space-y-2">
                  <div className="h-2.5 w-24 bg-zinc-300 rounded-full"></div>
                  <div className="grid grid-cols-3 gap-1.5 pt-1">
                    <div className="h-8 bg-[#FAFAFA] rounded-xs border border-zinc-300 p-1 flex items-center justify-center">
                      <div className="h-2 w-8 bg-zinc-400 rounded-full"></div>
                    </div>
                    <div className="h-8 bg-[#FAFAFA] rounded-xs border border-zinc-300 p-1 flex items-center justify-center">
                      <div className="h-2 w-8 bg-zinc-400 rounded-full"></div>
                    </div>
                    <div className="h-8 bg-[#FAFAFA] rounded-xs border border-zinc-300 p-1 flex items-center justify-center">
                      <div className="h-2 w-8 bg-zinc-400 rounded-full"></div>
                    </div>
                  </div>
                </div>

                <p className="text-xs text-zinc-600 leading-relaxed">
                  Off-white lembut industrial (#F1F2F4 / #FAFAFA) bebas pantulan silau, optimal di ruangan showroom dengan pencahayaan alami terang.
                </p>
              </div>

              <div className="pt-2 border-t border-zinc-300 flex items-center justify-between text-[11px] font-mono text-zinc-600">
                <span>Kontras WCAG AAA</span>
                <span className="font-bold text-zinc-800">Anti-Silau</span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 2. User Profile & Active Session Information */}
      <Card className="rounded-2xl border border-border bg-card shadow-sm">
        <CardHeader className="p-6 sm:p-8 border-b border-border/60">
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-sm bg-primary/10 flex items-center justify-center text-primary">
              <User className="h-4 w-4" />
            </div>
            <div>
              <CardTitle className="text-lg font-bold">Profil & Otoritas Sesi Pengguna</CardTitle>
              <CardDescription className="text-xs sm:text-sm">
                Informasi identitas akun dan hak akses operasional yang sedang terhubung.
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-6 sm:p-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="p-4 rounded-xl bg-muted/30 border border-border/60 space-y-1">
              <span className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground font-semibold">
                Nama Lengkap
              </span>
              <p className="font-bold text-sm truncate">{user?.fullName || 'Pengguna Showroom'}</p>
            </div>

            <div className="p-4 rounded-xl bg-muted/30 border border-border/60 space-y-1">
              <span className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground font-semibold">
                Alamat Email
              </span>
              <p className="font-mono text-xs truncate text-muted-foreground">{user?.email || 'user@automobil.local'}</p>
            </div>

            <div className="p-4 rounded-xl bg-muted/30 border border-border/60 space-y-1">
              <span className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground font-semibold">
                Peran Otorisasi (RBAC)
              </span>
              <div className="pt-0.5">
                <Badge variant="secondary" className="font-mono text-[10px] px-2 py-0.5">
                  <ShieldCheck className="h-3 w-3 mr-1 text-emerald-500 inline" />
                  {role}
                </Badge>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-muted/30 border border-border/60 space-y-1">
              <span className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground font-semibold">
                Status Keamanan
              </span>
              <div className="flex items-center gap-1.5 pt-1 text-xs font-semibold text-emerald-500 font-mono">
                <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse"></span>
                SESI AKTIF & VALID
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 3. System Architecture & Ergonomic Standard Specs */}
      <Card className="rounded-2xl border border-border bg-card shadow-sm">
        <CardHeader className="p-6 sm:p-8 border-b border-border/60">
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-sm bg-primary/10 flex items-center justify-center text-primary">
              <Sliders className="h-4 w-4" />
            </div>
            <div>
              <CardTitle className="text-lg font-bold">Standar Ergonomi & Arsitektur Dashboard</CardTitle>
              <CardDescription className="text-xs sm:text-sm">
                Pedoman antarmuka cerdas, aksesibilitas sentuh, dan sistem bahasa hibrida Dealership OS.
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-6 sm:p-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-xs leading-relaxed">
            <div className="p-4 rounded-xl bg-muted/30 border border-border/60 space-y-2">
              <div className="flex items-center gap-2 font-bold text-sm">
                <Globe2 className="h-4 w-4 text-primary" />
                Format Bahasa Hibrida
              </div>
              <p className="text-muted-foreground">
                Label kolom dan istilah teknis otomotif distandarkan dalam bahasa Inggris (VIN, Engine No, OTR Price, Quotation), sedangkan panduan dan deskripsi kontekstual disajikan dalam bahasa Indonesia yang ramah pengguna.
              </p>
            </div>

            <div className="p-4 rounded-xl bg-muted/30 border border-border/60 space-y-2">
              <div className="flex items-center gap-2 font-bold text-sm">
                <Touchpad className="h-4 w-4 text-primary" />
                Ergonomi Sentuh (Min 44px)
              </div>
              <p className="text-muted-foreground">
                Seluruh elemen masukan formulir, tombol aksi, dan target interaktif dirancang dengan dimensi sentuh minimum 44px untuk memastikan pengoperasian lancar di perangkat tablet dan layar sentuh showroom.
              </p>
            </div>

            <div className="p-4 rounded-xl bg-muted/30 border border-border/60 space-y-2">
              <div className="flex items-center gap-2 font-bold text-sm">
                <Monitor className="h-4 w-4 text-primary" />
                Kenyamanan Tipografi
              </div>
              <p className="text-muted-foreground">
                Menggunakan tipografi modern modular Outfit dengan hierarki keterbacaan tinggi yang nyaman dibaca oleh seluruh tingkatan usia staf operasional showroom maupun eksekutif manajerial.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default SettingsPage;
