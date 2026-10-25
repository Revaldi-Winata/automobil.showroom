import React from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useLanguage } from '../../context/LanguageContext';
import { vehicleApi } from '../../services/api';
import { Button } from '../../components/ui/button';
import { Badge } from '../../components/ui/badge';
import { Card, CardContent } from '../../components/ui/card';
import { Separator } from '../../components/ui/separator';
import {
  Car,
  ShieldCheck,
  Fuel,
  Gauge,
  ArrowRight,
  Sparkles,
  Search,
  CheckCircle2,
} from 'lucide-react';

export const HomePage: React.FC = () => {
  const { t } = useLanguage();

  const { data: vehiclesData, isLoading } = useQuery({
    queryKey: ['featured-vehicles'],
    queryFn: () => vehicleApi.getVehicles({ limit: 4 }),
  });

  const vehicles = vehiclesData?.data?.items || [];

  return (
    <div className="space-y-16 pb-12">
      {/* Hero Showcase Section */}
      <section className="relative overflow-hidden pt-12 md:pt-20 pb-16 border-b bg-gradient-to-b from-card/40 to-background">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-6">
          <Badge
            variant="secondary"
            className="px-3.5 py-1 text-xs font-mono tracking-widest uppercase rounded-[8px]"
          >
            <Sparkles className="h-3 w-3 mr-1.5 text-emerald-500 inline" />
            Dealership OS v1.0 &bull; Semester 7
          </Badge>

          <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight max-w-4xl mx-auto leading-tight">
            Standar Baru Pengelolaan <span className="underline decoration-zinc-400">Dealer Terpadu</span> & Katalog Premium
          </h1>

          <p className="text-sm sm:text-base text-muted-foreground max-w-2xl mx-auto leading-relaxed">
            Platform modern otomotif dengan integritas inventaris fisik showroom, autentikasi multi-peran,
            dan alur pemesanan transparan dalam estetika kemewahan monokromatik.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-4 pt-4">
            <Button asChild size="lg" className="rounded-[14px] text-sm font-semibold h-12 px-6 shadow-md">
              <Link to="/vehicles">
                <Search className="h-4 w-4 mr-2" />
                {t('common.exploreCatalog')}
              </Link>
            </Button>
            <Button asChild variant="outline" size="lg" className="rounded-[14px] text-sm font-semibold h-12 px-6">
              <Link to="/login">
                {t('common.login')}
                <ArrowRight className="h-4 w-4 ml-2" />
              </Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Featured Vehicles Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <Badge variant="outline" className="font-mono text-[10px] uppercase mb-2">
              Katalog Unggulan
            </Badge>
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Unit Showroom Terkini
            </h2>
            <p className="text-xs sm:text-sm text-muted-foreground">
              Kendaraan inspeksi 100-titik siap serah terima dengan garansi resmi.
            </p>
          </div>

          <Button asChild variant="ghost" className="rounded-[12px] text-xs font-semibold self-start sm:self-auto">
            <Link to="/vehicles">
              Lihat Seluruh Koleksi
              <ArrowRight className="h-4 w-4 ml-1.5" />
            </Link>
          </Button>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-80 rounded-[24px] bg-muted/60 animate-pulse border border-border" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {vehicles.map((car) => (
              <Card
                key={car.id}
                className="overflow-hidden rounded-[24px] border border-border hover:shadow-xl transition-all duration-300 flex flex-col justify-between group"
              >
                <div className="relative aspect-[16/10] bg-muted overflow-hidden">
                  {car.primaryPhoto ? (
                    <img
                      src={car.primaryPhoto}
                      alt={car.model}
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                      <Car className="h-10 w-10 opacity-30" />
                    </div>
                  )}
                  <div className="absolute top-3 left-3">
                    <span className="inline-flex items-center px-2 py-0.5 rounded-[6px] text-[10px] font-bold font-mono tracking-wider bg-emerald-500/90 text-[#FAFAFA] backdrop-blur-sm">
                      {car.status}
                    </span>
                  </div>
                  <div className="absolute top-3 right-3">
                    <Badge variant="secondary" className="backdrop-blur-md bg-card/80 text-[10px] font-mono">
                      {car.manufactureYear}
                    </Badge>
                  </div>
                </div>

                <CardContent className="p-5 space-y-4">
                  <div>
                    <span className="text-[10px] font-mono font-bold tracking-widest text-muted-foreground uppercase block">
                      {car.brand} &bull; {car.category}
                    </span>
                    <h3 className="font-bold text-base tracking-tight truncate group-hover:underline">
                      {car.model}
                    </h3>
                    <p className="text-xs text-muted-foreground truncate">{car.variant}</p>
                  </div>

                  <Separator className="my-2" />
                  <div className="grid grid-cols-3 gap-2 py-1 text-[11px] font-mono text-muted-foreground">
                    <div className="flex items-center gap-1.5">
                      <Fuel className="h-3.5 w-3.5 shrink-0" />
                      <span className="truncate">{car.fuelType}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Car className="h-3.5 w-3.5 shrink-0" />
                      <span className="truncate">{car.transmission}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Gauge className="h-3.5 w-3.5 shrink-0" />
                      <span className="truncate">{car.odometer} km</span>
                    </div>
                  </div>
                  <Separator className="my-2" />

                  <div className="flex items-center justify-between pt-1">
                    <div>
                      <span className="text-[10px] text-muted-foreground block font-mono">{t('catalog.otrPrice')}</span>
                      <span className="text-base font-extrabold tracking-tight font-mono">
                        Rp {car.price.toLocaleString('id-ID')}
                      </span>
                    </div>
                    <Button asChild size="sm" variant="outline" className="rounded-[14px] text-xs h-8">
                      <Link to={`/vehicles/${car.id}`}>{t('catalog.specifications')}</Link>
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </section>

      {/* Bento Platform Features */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4">
        <div className="p-8 sm:p-12 rounded-[28px] border border-border bg-card/50 backdrop-blur-md space-y-8">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Arsitektur Berstandar Industri
            </h2>
            <p className="text-xs sm:text-sm text-muted-foreground">
              Didesain secara khusus untuk mengakomodasi alur bisnis dealer mobil terpadu.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="p-6 rounded-[20px] bg-background border border-border space-y-3">
              <div className="h-10 w-10 rounded-[12px] bg-primary flex items-center justify-center text-primary-foreground font-bold shadow">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <h3 className="font-bold text-base">IAM & RBAC 8 Peran</h3>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Pemisahan tanggung jawab terisolasi untuk Admin, Direksi, Sales Manager, Sales, Kasir,
                Staf Gudang, Mekanik Bengkel, dan Pelanggan.
              </p>
            </div>

            <div className="p-6 rounded-[20px] bg-background border border-border space-y-3">
              <div className="h-10 w-10 rounded-[12px] bg-primary flex items-center justify-center text-primary-foreground font-bold shadow">
                <Car className="h-5 w-5" />
              </div>
              <h3 className="font-bold text-base">Inventaris Fisik Unik</h3>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Pelacakan unit fisik berbasis VIN dan Nomor Mesin dengan status atomik berurutan
                (Available &rarr; Reserved &rarr; Sold).
              </p>
            </div>

            <div className="p-6 rounded-[20px] bg-background border border-border space-y-3">
              <div className="h-10 w-10 rounded-[12px] bg-primary flex items-center justify-center text-primary-foreground font-bold shadow">
                <CheckCircle2 className="h-5 w-5" />
              </div>
              <h3 className="font-bold text-base">Integritas Transaksi ACID</h3>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Didukung oleh Prisma ORM dan MySQL MariaDB lokal untuk mencegah benturan pemesanan ganda
                dan inkonsistensi stok suku cadang.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
