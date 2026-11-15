import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useLocation } from 'react-router-dom';
import { testDriveApi, tradeInApi } from '../../../services/api';
import { Card, CardContent } from '../../../components/ui/card';
import { Button } from '../../../components/ui/button';
import { Badge } from '../../../components/ui/badge';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '../../../components/ui/tabs';
import {
  KeyRound,
  RefreshCw,
  Calendar,
  Clock,
  Car,
  CheckCircle2,
  Phone,
  ShieldCheck,
  Plus,
  ArrowRight,
} from 'lucide-react';
import { CreateTradeInModal } from '../../../components/finance/CreateTradeInModal';

export const CustomerActivityPage: React.FC = () => {
  const location = useLocation();
  const searchParams = new URLSearchParams(location.search);
  const defaultTab = searchParams.get('tab') === 'trade-in' ? 'trade-in' : 'test-drives';

  const [activeTab, setActiveTab] = useState(defaultTab);
  const [isTradeInModalOpen, setIsTradeInModalOpen] = useState(false);

  // 1. Ambil jadwal Uji Kendara
  const { data: testDrivesRes, isLoading: isTestDrivesLoading } = useQuery({
    queryKey: ['customer-my-test-drives'],
    queryFn: () => testDriveApi.getTestDrives(),
  });
  const testDrives = Array.isArray(testDrivesRes?.data) ? testDrivesRes.data : [];

  // 2. Ambil riwayat Tukar Tambah (Trade-In)
  const { data: tradeInsRes, isLoading: isTradeInsLoading } = useQuery({
    queryKey: ['customer-my-trade-ins'],
    queryFn: () => tradeInApi.getAppraisals(),
  });
  const tradeIns = Array.isArray(tradeInsRes?.data)
    ? tradeInsRes.data
    : Array.isArray(tradeInsRes?.data?.items)
    ? tradeInsRes.data.items
    : [];

  const formatRupiah = (val?: number | string | null) =>
    `Rp ${(Number(val) || 0).toLocaleString('id-ID')}`;

  const formatDate = (iso?: string | null) => {
    if (!iso) return '-';
    try {
      return new Date(iso).toLocaleDateString('id-ID', { dateStyle: 'medium' });
    } catch {
      return iso;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground font-heading">
            Uji Kendara & Tukar Tambah
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Pantau status verifikasi jadwal test drive dan penawaran taksiran harga mobil lama Anda.
          </p>
        </div>

        {activeTab === 'trade-in' && (
          <Button
            onClick={() => setIsTradeInModalOpen(true)}
            size="sm"
            className="h-9 px-3.5 text-xs font-semibold rounded-lg bg-zinc-900 text-white hover:bg-zinc-800 shadow-xs cursor-pointer"
          >
            <Plus className="h-4 w-4 mr-1.5" />
            <span>Ajukan Taksir Mobil</span>
          </Button>
        )}
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList className="h-9 p-1 rounded-lg bg-zinc-100 border border-border/50">
          <TabsTrigger value="test-drives" className="rounded-md px-3 py-1 text-xs font-medium gap-1.5 cursor-pointer">
            <KeyRound className="h-3.5 w-3.5" />
            <span>Jadwal Uji Kendara ({testDrives.length})</span>
          </TabsTrigger>
          <TabsTrigger value="trade-in" className="rounded-md px-3 py-1 text-xs font-medium gap-1.5 cursor-pointer">
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Tukar Tambah Unit ({tradeIns.length})</span>
          </TabsTrigger>
        </TabsList>

        {/* ========================================================
            TAB 1: TEST DRIVE
            ======================================================== */}
        <TabsContent value="test-drives" className="space-y-3">
          {isTestDrivesLoading ? (
            <div className="p-8 text-center text-xs text-muted-foreground font-mono">
              Memuat data sesi uji kendara...
            </div>
          ) : testDrives.length === 0 ? (
            <Card className="rounded-[14px] border border-dashed border-border bg-card text-center p-10 space-y-3">
              <div className="h-10 w-10 rounded-full bg-muted/60 text-muted-foreground flex items-center justify-center mx-auto">
                <KeyRound className="h-5 w-5" />
              </div>
              <div className="max-w-sm mx-auto">
                <p className="text-xs font-bold text-foreground">Belum Ada Sesi Uji Kendara</p>
                <p className="text-[11px] text-muted-foreground mt-1">
                  Ingin mencoba impresi berkendara sebelum memutuskan membeli? Pilih unit mobil dan tentukan tanggal test drive Anda di katalog.
                </p>
              </div>
            </Card>
          ) : (
            <div className="space-y-3">
              {testDrives.map((td: any) => {
                const v = td.vehicle;
                const vehicleName = v
                  ? `${v.variant?.model?.brand?.name || ''} ${v.variant?.model?.name || ''} ${v.variant?.name || ''}`
                  : 'Unit Showroom';

                return (
                  <Card
                    key={td.id}
                    className="rounded-[14px] border border-border/80 bg-card shadow-xs"
                  >
                    <CardContent className="p-4 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-bold text-foreground">{vehicleName}</span>
                          <span className="text-xs font-mono text-muted-foreground">({v?.plate_number || 'Unit Tes'})</span>
                          <Badge
                            className={`text-xs ${
                              td.status === 'COMPLETED'
                                ? 'bg-blue-50 text-blue-800 border-blue-200'
                                : td.status === 'CONFIRMED'
                                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                : 'bg-amber-50 text-amber-800 border-amber-200'
                            }`}
                          >
                            {td.status === 'CONFIRMED'
                              ? 'Dikonfirmasi Sales'
                              : td.status === 'COMPLETED'
                              ? 'Selesai'
                              : 'Menunggu Konfirmasi'}
                          </Badge>
                        </div>

                        <div className="flex items-center gap-3 text-xs text-muted-foreground font-mono">
                          <span className="flex items-center gap-1">
                            <Calendar className="h-3.5 w-3.5 text-zinc-500" />
                            <span>{td.scheduled_date || td.scheduledDate}</span>
                          </span>
                          <span>•</span>
                          <span className="flex items-center gap-1">
                            <Clock className="h-3.5 w-3.5 text-zinc-500" />
                            <span>Pukul {td.scheduled_time || td.scheduledTime || '14:00'} WIB</span>
                          </span>
                        </div>

                        {td.notes && (
                          <p className="text-xs text-foreground/80 pt-1">
                            Catatan: <span className="text-muted-foreground">{td.notes}</span>
                          </p>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        {td.status === 'CONFIRMED' && (
                          <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-md border border-emerald-200">
                            Armada Siap di Lobby
                          </span>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </TabsContent>

        {/* ========================================================
            TAB 2: TRADE-IN
            ======================================================== */}
        <TabsContent value="trade-in" className="space-y-3">
          {isTradeInsLoading ? (
            <div className="p-8 text-center text-xs text-muted-foreground font-mono">
              Memuat data pengajuan tukar tambah...
            </div>
          ) : tradeIns.length === 0 ? (
            <Card className="rounded-[14px] border border-dashed border-border bg-card text-center p-10 space-y-3">
              <div className="h-10 w-10 rounded-full bg-muted/60 text-muted-foreground flex items-center justify-center mx-auto">
                <RefreshCw className="h-5 w-5" />
              </div>
              <div className="max-w-sm mx-auto">
                <p className="text-xs font-bold text-foreground">Belum Ada Pengajuan Tukar Tambah</p>
                <p className="text-[11px] text-muted-foreground mt-1">
                  Ingin upgrade mobil Anda? Ajukan taksiran appraisal mobil lama Anda sekarang dengan harga kompetitif dan transparan.
                </p>
              </div>
              <Button
                onClick={() => setIsTradeInModalOpen(true)}
                size="sm"
                className="h-9 px-4 text-xs font-semibold rounded-lg bg-zinc-900 text-white hover:bg-zinc-800 cursor-pointer"
              >
                <Plus className="h-4 w-4 mr-1.5" />
                <span>Ajukan Taksir Mobil Sekarang</span>
              </Button>
            </Card>
          ) : (
            <div className="space-y-3">
              {tradeIns.map((ti: any) => (
                <Card
                  key={ti.id}
                  className="rounded-[14px] border border-border/80 bg-card shadow-xs"
                >
                  <CardContent className="p-4 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-bold text-foreground">
                          {ti.old_car_brand || ti.oldCarBrand} {ti.old_car_model || ti.oldCarModel}{' '}
                          ({ti.old_car_year || ti.oldCarYear})
                        </span>
                        <span className="text-xs font-mono text-muted-foreground">
                          Plat: {ti.old_car_plate || ti.oldCarPlate || '-'}
                        </span>
                        <Badge
                          className={`text-xs ${
                            ti.status === 'COMPLETED'
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                              : ti.status === 'APPRAISED'
                              ? 'bg-blue-50 text-blue-800 border-blue-200'
                              : 'bg-amber-50 text-amber-800 border-amber-200'
                          }`}
                        >
                          {ti.status === 'APPRAISED'
                            ? 'Nilai Taksiran Siap'
                            : ti.status === 'COMPLETED'
                            ? 'Selesai Ditukar'
                            : 'Proses Inspeksi Appraisal'}
                        </Badge>
                      </div>

                      <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground font-mono">
                        <span>Diajukan: {formatDate(ti.created_at)}</span>
                        <span>•</span>
                        <span>Odometer: {(Number(ti.old_car_odometer) || 0).toLocaleString('id-ID')} KM</span>
                      </div>
                    </div>

                    <div className="text-right">
                      <span className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider block">
                        Taksiran Penawaran
                      </span>
                      <span className="text-base font-bold font-mono text-foreground">
                        {ti.offered_price || ti.final_price || ti.offeredPrice
                          ? formatRupiah(ti.offered_price || ti.final_price || ti.offeredPrice)
                          : 'Sedang Diinspeksi'}
                      </span>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* Modal Dialog: Pengajuan Trade-In */}
      <CreateTradeInModal
        isOpen={isTradeInModalOpen}
        onClose={() => setIsTradeInModalOpen(false)}
      />
    </div>
  );
};

export default CustomerActivityPage;
