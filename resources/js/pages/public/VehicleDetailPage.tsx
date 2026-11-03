import React, { useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { vehicleApi } from '../../services/api';
import { useLanguage } from '../../context/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { Button } from '../../components/ui/button';
import { Separator } from '../../components/ui/separator';
import {
  Car,
  ArrowLeft,
  Calendar,
  ShieldCheck,
  CheckCircle2,
  FileText,
  Zap,
  MessageSquare,
  RefreshCw,
} from 'lucide-react';
import { InquiryDialog } from '../../components/public/InquiryDialog';
import { TestDriveDialog } from '../../components/public/TestDriveDialog';
import { FinancingCalculatorWidget } from '../../components/public/FinancingCalculatorWidget';
import { TradeInRequestDialog } from '../../components/public/TradeInRequestDialog';
import { VehicleComparisonDialog } from '../../components/public/VehicleComparisonDialog';

export const VehicleDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { t } = useLanguage();
  const { isAuthenticated } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [activePhoto, setActivePhoto] = useState<string | null>(null);
  const [isInquiryOpen, setIsInquiryOpen] = useState(false);
  const [isTestDriveOpen, setIsTestDriveOpen] = useState(false);
  const [isTradeInOpen, setIsTradeInOpen] = useState(false);

  const { data: vehicleData, isLoading, error } = useQuery({
    queryKey: ['vehicle-detail', id],
    queryFn: () => vehicleApi.getVehicleById(Number(id)),
    enabled: !!id,
  });

  const car: any = vehicleData?.data;

  if (isLoading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8 animate-pulse">
        <div className="h-6 w-32 bg-muted rounded-[8px]" />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="h-96 bg-muted rounded-[24px]" />
          <div className="space-y-4">
            <div className="h-10 bg-muted rounded-[12px]" />
            <div className="h-6 w-48 bg-muted rounded-[8px]" />
            <div className="h-40 bg-muted rounded-[16px]" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !car) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-20 text-center space-y-4">
        <Car className="h-12 w-12 mx-auto text-muted-foreground/40" />
        <h2 className="text-xl font-bold">{t('catalog.notFound')}</h2>
        <p className="text-xs text-muted-foreground">
          {t('catalog.notFoundDesc')}
        </p>
        <Button asChild variant="outline" className="rounded-[12px] text-xs">
          <Link to="/vehicles">{t('catalog.backToCatalog')}</Link>
        </Button>
      </div>
    );
  }

  const primaryPhotoUrl =
    activePhoto || car.photos?.find((p: any) => p.isPrimary)?.photoUrl || car.photos?.[0]?.photoUrl || null;

  const vehicleDisplayName = `${car.variant?.model?.brand?.name || ''} ${car.variant?.model?.name || ''} ${car.variant?.name || ''}`.trim();

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Navigation Breadcrumb */}
      <div>
        <Link
          to="/vehicles"
          className="inline-flex items-center gap-2 text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors group"
        >
          <ArrowLeft className="h-3.5 w-3.5 transition-transform group-hover:-translate-x-1" />
          <span>{t('catalog.backToCatalog')}</span>
        </Link>
      </div>

      {/* Main Grid: Visuals & Core Info */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Column: Photo Gallery (7 Cols) */}
        <div className="lg:col-span-7 space-y-4">
          {/* Hero Main Photo */}
          <div className="relative aspect-[16/10] bg-card rounded-[28px] overflow-hidden border border-border shadow-md">
            {primaryPhotoUrl ? (
              <img
                src={primaryPhotoUrl}
                alt={car.variant?.name || car.vin}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                <Car className="h-16 w-16 opacity-30" />
              </div>
            )}
            <div className="absolute top-4 left-4">
              <span className="inline-flex items-center px-3 py-1 rounded-[8px] text-xs font-bold font-mono tracking-wider bg-emerald-500 text-[#FAFAFA] shadow">
                {car.status}
              </span>
            </div>
          </div>

          {/* Thumbnails Gallery */}
          {car.photos && car.photos.length > 1 && (
            <div className="flex gap-3 overflow-x-auto pb-2">
              {car.photos.map((photo: any) => (
                <button
                  key={photo.id}
                  onClick={() => setActivePhoto(photo.photoUrl)}
                  className={`relative aspect-[16/10] w-24 rounded-[14px] overflow-hidden border-2 shrink-0 transition-all ${
                    primaryPhotoUrl === photo.photoUrl
                      ? 'border-primary ring-2 ring-primary/20 scale-95'
                      : 'border-border/60 opacity-70 hover:opacity-100'
                  }`}
                >
                  <img src={photo.photoUrl} alt="Thumbnail" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right Column: Pricing & Quick Actions (5 Cols) */}
        <div className="lg:col-span-5 space-y-6">
          <div className="p-6 sm:p-8 rounded-[28px] border border-border bg-card shadow-sm space-y-6">
            <div>
              <span className="text-xs font-mono font-bold tracking-widest text-muted-foreground uppercase block mb-1">
                {car.variant?.model?.brand?.name} &bull; {car.variant?.model?.category}
              </span>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                {car.variant?.model?.name}
              </h1>
              <p className="text-sm text-muted-foreground mt-0.5">{car.variant?.name}</p>
            </div>

            <div className="p-4 rounded-[18px] bg-muted/40 border border-border space-y-1">
              <span className="text-[11px] font-mono text-muted-foreground uppercase block">
                {t('catalog.otrPriceFull')}
              </span>
              <span className="text-3xl font-extrabold tracking-tight font-mono text-foreground block">
                Rp {car.price?.toLocaleString('id-ID')}
              </span>
              <span className="text-[10px] text-muted-foreground font-mono block">
                {t('catalog.taxNote')}
              </span>
            </div>

            {/* Quick Action CTAs (Touch target >= 44x44px conforming to Fitts's Law) */}
            <div className="space-y-3">
              <Button
                size="lg"
                onClick={() => {
                  if (!isAuthenticated) {
                    navigate('/login');
                  } else {
                    toast.info(
                      t('catalog.bookingComingSoonDesc'),
                      t('catalog.bookingComingSoonTitle')
                    );
                  }
                }}
                className="w-full min-h-[48px] rounded-[14px] text-sm font-semibold tracking-wide shadow-md"
              >
                <Zap className="h-4 w-4 mr-2" />
                {t('catalog.bookNow')}
              </Button>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Button
                  variant="outline"
                  size="lg"
                  onClick={() => setIsTestDriveOpen(true)}
                  className="w-full min-h-[48px] rounded-[14px] text-xs font-semibold px-3"
                >
                  <Calendar className="h-4 w-4 mr-2 shrink-0" />
                  <span className="truncate">{t('catalog.testDrive')}</span>
                </Button>

                <Button
                  variant="secondary"
                  size="lg"
                  onClick={() => setIsInquiryOpen(true)}
                  className="w-full min-h-[48px] rounded-[14px] text-xs font-semibold px-3 border border-border/60"
                >
                  <MessageSquare className="h-4 w-4 mr-2 shrink-0" />
                  <span className="truncate">{t('catalog.askInquiry')}</span>
                </Button>
              </div>

              {/* Trade-In & Compare Direct Buttons */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <Button
                  variant="outline"
                  size="lg"
                  onClick={() => setIsTradeInOpen(true)}
                  className="w-full min-h-[44px] rounded-[14px] text-xs font-semibold border-dashed border-primary/40 hover:border-primary text-primary hover:bg-primary/5 transition-colors gap-2"
                >
                  <RefreshCw className="h-4 w-4 shrink-0" />
                  <span>{t('tradeIn.dialogTitle')}</span>
                </Button>
                <VehicleComparisonDialog currentVehicleId={Number(car.id)} />
              </div>
            </div>

            {/* Dealer Warranty Badges */}
            <Separator className="my-1" />
            <div className="space-y-2 text-xs text-muted-foreground pt-1">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-emerald-500 shrink-0" />
                <span>{t('catalog.inspectionCertified')}</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
                <span>{t('catalog.officialWarranty')}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Sprint 5: Financing Simulation & Trade-In Bento Section */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left (7 cols): Financing Calculator Widget */}
        <div className="lg:col-span-7">
          <FinancingCalculatorWidget
            vehiclePrice={Number(car.price || 0)}
            onApplyFinancing={() => {
              if (!isAuthenticated) {
                navigate('/login');
              } else {
                toast.info(
                  'Aplikasi pembiayaan kredit dapat diajukan setelah unit dipesan melalui Surat Pesanan Kendaraan (SPK).',
                  'Simulasi Pembiayaan Aktif',
                );
              }
            }}
          />
        </div>

        {/* Right (5 cols): Trade-In Incentive Card */}
        <div className="lg:col-span-5 p-6 sm:p-8 rounded-[24px] border border-border bg-card shadow-sm space-y-5">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-[12px] bg-primary/10 flex items-center justify-center text-primary">
              <RefreshCw className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-foreground">Program Tukar Tambah Resmi</h3>
              <p className="text-xs text-muted-foreground">Taksiran terbaik dengan inspeksi transparan</p>
            </div>
          </div>

          <div className="space-y-3 text-xs text-muted-foreground leading-relaxed">
            <p>
              Miliki unit <strong className="text-foreground">{vehicleDisplayName}</strong> dengan
              menukarkan mobil lama Anda dari merek apa pun.
            </p>
            <ul className="space-y-2 pt-1 font-mono text-[11px]">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
                <span>Inspeksi gratis 100-titik di showroom atau ke rumah</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
                <span>Nilai appraisal langsung mengurangi sisa tagihan SPK (TC-FIN-03)</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
                <span>Bebas repot pengurusan dokumen BPKB/STNK</span>
              </li>
            </ul>
          </div>

          <Button
            onClick={() => setIsTradeInOpen(true)}
            variant="outline"
            className="w-full rounded-[14px] h-11 text-xs font-bold gap-2"
          >
            <RefreshCw className="h-4 w-4" />
            <span>{t('tradeIn.submitBtn')}</span>
          </Button>
        </div>
      </div>

      {/* Specifications Sheet Bento Card */}
      <div className="p-6 sm:p-10 rounded-[28px] border border-border bg-card space-y-6">
        <div className="flex items-center gap-2">
          <FileText className="h-5 w-5 text-muted-foreground" />
          <h2 className="text-xl font-bold tracking-tight">{t('catalog.specSheet')}</h2>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-6">
          <div className="space-y-1">
            <span className="text-[11px] font-mono text-muted-foreground uppercase">{t('inventory.vin')}</span>
            <p className="text-sm font-mono font-bold text-foreground truncate">{car.vin}</p>
          </div>

          <div className="space-y-1">
            <span className="text-[11px] font-mono text-muted-foreground uppercase">{t('inventory.engineNumber')}</span>
            <p className="text-sm font-mono font-bold text-foreground truncate">{car.engineNumber}</p>
          </div>

          <div className="space-y-1">
            <span className="text-[11px] font-mono text-muted-foreground uppercase">{t('inventory.plateNumber')}</span>
            <p className="text-sm font-mono font-bold text-foreground">
              {car.plateNumber || t('catalog.newUnitPlate')}
            </p>
          </div>

          <div className="space-y-1">
            <span className="text-[11px] font-mono text-muted-foreground uppercase">{t('inventory.color')}</span>
            <p className="text-sm font-bold text-foreground">{car.color}</p>
          </div>

          <div className="space-y-1">
            <span className="text-[11px] font-mono text-muted-foreground uppercase">{t('inventory.year')}</span>
            <p className="text-sm font-mono font-bold text-foreground">{car.manufactureYear}</p>
          </div>

          <div className="space-y-1">
            <span className="text-[11px] font-mono text-muted-foreground uppercase">{t('inventory.odometer')}</span>
            <p className="text-sm font-mono font-bold text-foreground">{car.odometer} KM</p>
          </div>

          <div className="space-y-1">
            <span className="text-[11px] font-mono text-muted-foreground uppercase">{t('catalog.transmission')}</span>
            <p className="text-sm font-mono font-bold text-foreground">{car.variant?.transmission}</p>
          </div>

          <div className="space-y-1">
            <span className="text-[11px] font-mono text-muted-foreground uppercase">{t('catalog.fuelType')}</span>
            <p className="text-sm font-mono font-bold text-foreground">{car.variant?.fuelType}</p>
          </div>

          <div className="space-y-1">
            <span className="text-[11px] font-mono text-muted-foreground uppercase">{t('catalog.engineCapacity')}</span>
            <p className="text-sm font-mono font-bold text-foreground">
              {car.variant?.engineCapacity ? `${car.variant.engineCapacity} CC` : '-'}
            </p>
          </div>

          <div className="space-y-1">
            <span className="text-[11px] font-mono text-muted-foreground uppercase">{t('catalog.seatCapacity')}</span>
            <p className="text-sm font-mono font-bold text-foreground">
              {car.variant?.seatCapacity} {t('catalog.seats')}
            </p>
          </div>

          <div className="space-y-1">
            <span className="text-[11px] font-mono text-muted-foreground uppercase">{t('catalog.country')}</span>
            <p className="text-sm font-bold text-foreground">
              {car.variant?.model?.brand?.country || 'Japan'}
            </p>
          </div>

          <div className="space-y-1">
            <span className="text-[11px] font-mono text-muted-foreground uppercase">{t('catalog.stockCondition')}</span>
            <p className="text-sm font-bold text-foreground">
              {car.isTradeInStock ? t('catalog.tradeInStock') : t('catalog.brandNewStock')}
            </p>
          </div>
        </div>

        {car.description && (
          <>
            <Separator className="my-6" />
            <div className="space-y-2">
              <span className="text-[11px] font-mono text-muted-foreground uppercase">{t('catalog.showroomNotes')}</span>
              <p className="text-xs text-muted-foreground leading-relaxed">{car.description}</p>
            </div>
          </>
        )}
      </div>

      {/* Interactive Public Dialogs */}
      <InquiryDialog
        open={isInquiryOpen}
        onOpenChange={setIsInquiryOpen}
        vehicle={car}
      />

      <TestDriveDialog
        open={isTestDriveOpen}
        onOpenChange={setIsTestDriveOpen}
        vehicle={car}
      />

      <TradeInRequestDialog
        isOpen={isTradeInOpen}
        onClose={() => setIsTradeInOpen(false)}
        targetVehicleName={vehicleDisplayName}
      />
    </div>
  );
};
