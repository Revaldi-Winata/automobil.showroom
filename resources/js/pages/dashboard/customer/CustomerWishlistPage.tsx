import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { vehicleApi } from '../../../services/api';
import { Card, CardContent } from '../../../components/ui/card';
import { Button } from '../../../components/ui/button';
import { Badge } from '../../../components/ui/badge';
import { Heart, Car, Sparkles, ArrowRight, Phone, ShieldCheck } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';

export const CustomerWishlistPage: React.FC = () => {
  const navigate = useNavigate();

  // Ambil kendaraan unggulan sebagai rekomendasi jika wishlist kosong
  const { data: featuredRes, isLoading } = useQuery({
    queryKey: ['customer-featured-wishlist'],
    queryFn: () => vehicleApi.getVehicles({ limit: 6, status: 'AVAILABLE' }),
  });

  const vehicles = Array.isArray(featuredRes?.data?.items) ? featuredRes.data.items : [];

  const formatRupiah = (val?: number | string | null) =>
    `Rp ${(Number(val) || 0).toLocaleString('id-ID')}`;

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground font-heading">
            Garasi Impian & Rekomendasi
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Daftar kendaraan favorit yang Anda minati beserta rekomendasi unit bersertifikasi showroom kami.
          </p>
        </div>

        <Button
          onClick={() => navigate('/dashboard/catalog')}
          size="sm"
          className="h-9 px-3.5 text-xs font-semibold rounded-lg bg-zinc-900 text-white hover:bg-zinc-800"
        >
          <Car className="h-4 w-4 mr-1.5" />
          <span>Buka Semua Katalog</span>
        </Button>
      </div>

      {isLoading ? (
        <div className="p-12 text-center text-xs text-muted-foreground font-mono">
          Memuat rekomendasi kendaraan favorit...
        </div>
      ) : vehicles.length === 0 ? (
        <div className="p-12 rounded-[14px] border border-dashed border-border bg-card text-center space-y-3">
          <div className="h-12 w-12 rounded-full bg-muted/60 text-muted-foreground flex items-center justify-center mx-auto">
            <Heart className="h-6 w-6 text-rose-500" />
          </div>
          <div className="max-w-md mx-auto">
            <p className="text-sm font-bold text-foreground">Garasi Impian Masih Kosong</p>
            <p className="text-xs text-muted-foreground mt-1">
              Tandai kendaraan favorit Anda saat menjelajahi katalog agar sistem dapat mengirimkan pembaruan promo atau penyesuaian harga.
            </p>
          </div>
          <Link to="/dashboard/catalog">
            <Button size="sm" className="rounded-lg text-xs mt-2">
              Jelajahi Katalog Showroom
            </Button>
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {vehicles.map((v: any) => {
            const photoUrl =
              v.photos?.[0]?.photo_url ||
              v.primaryPhotoUrl ||
              'https://images.unsplash.com/photo-1552519507-da3b142c6e3d?auto=format&fit=crop&w=600&q=80';

            return (
              <Card
                key={v.id}
                className="rounded-[14px] border border-border/80 bg-card overflow-hidden shadow-xs hover:border-zinc-300 transition-colors flex flex-col"
              >
                {/* Foto Unit */}
                <div className="relative h-48 w-full bg-slate-100 overflow-hidden shrink-0">
                  <img
                    src={photoUrl}
                    alt={v.title || `${v.brand} ${v.model}`}
                    className="w-full h-full object-cover"
                    loading="lazy"
                  />
                  <div className="absolute top-2.5 left-2.5">
                    <Badge variant="outline" className="bg-emerald-50/95 text-emerald-800 border-emerald-200 text-[11px] font-semibold backdrop-blur-xs select-text">
                      Siap Dipinang
                    </Badge>
                  </div>
                  <div className="absolute top-2.5 right-2.5">
                    <div className="h-7 w-7 rounded-full bg-white/90 text-rose-600 flex items-center justify-center shadow-xs">
                      <Heart className="h-4 w-4 fill-rose-600" />
                    </div>
                  </div>
                </div>

                {/* Konten Spesifikasi Ringkas */}
                <CardContent className="p-4 flex-1 flex flex-col justify-between space-y-3">
                  <div className="space-y-1">
                    <p className="text-xs text-muted-foreground font-mono">
                      {v.brand || v.variant?.model?.brand?.name} • {v.manufacture_year || v.year}
                    </p>
                    <p className="text-sm font-bold text-foreground line-clamp-1">
                      {v.title || `${v.model || v.variant?.model?.name} ${v.variant?.name || ''}`}
                    </p>
                    <p className="text-base font-bold font-mono text-orange-600 pt-1">
                      {formatRupiah(v.price || v.selling_price)}
                    </p>
                  </div>

                  <div className="pt-2 border-t border-border/60 flex items-center gap-2">
                    <Link to={`/showroom/${v.id}`} className="flex-1">
                      <Button
                        variant="outline"
                        size="sm"
                        className="w-full h-8 text-xs font-semibold rounded-lg border-border"
                      >
                        <span>Lihat Detail</span>
                      </Button>
                    </Link>
                    <a
                      href={`https://wa.me/6281234567890?text=Halo%20AutoMobil,%20saya%20tertarik%20dengan%20unit%20${encodeURIComponent(
                        v.title || v.model || 'ini'
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="h-8 px-2.5 rounded-lg border border-border bg-emerald-50 text-emerald-700 hover:bg-emerald-100 flex items-center justify-center transition-colors"
                      title="Chat WhatsApp"
                    >
                      <Phone className="h-3.5 w-3.5" />
                    </a>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default CustomerWishlistPage;
