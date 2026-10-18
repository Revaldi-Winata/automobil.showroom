import { ApiProperty } from '@nestjs/swagger';

export class MonthlyRevenueDto {
  @ApiProperty({ example: 8450000000, description: 'Akumulasi omzet berjalan bulan ini dalam IDR' })
  amount: number;

  @ApiProperty({ example: 8450000000, description: 'Alias total omzet berjalan bulan ini dalam IDR' })
  totalRevenue: number;

  @ApiProperty({ example: 10000000000, description: 'Target omzet bulanan dealer' })
  targetRevenue: number;

  @ApiProperty({ example: 84.5, description: 'Persentase pencapaian pacing vs target (%)' })
  pacingPercentage: number;

  @ApiProperty({ example: 'IDR', description: 'Mata uang pelaporan' })
  currency: string;

  @ApiProperty({ example: 'Rp 8.450.000.000', description: 'Format teks mata uang IDR' })
  formatted: string;

  @ApiProperty({ example: 497058.82, description: 'Nilai omzet terkonversi dalam mata uang Euro (€)' })
  amountEur: number;

  @ApiProperty({ example: 588235.29, description: 'Target omzet bulanan terkonversi dalam Euro (€)' })
  targetEur: number;

  @ApiProperty({ example: '€ 497,058.82', description: 'Format teks mata uang Euro' })
  formattedEur: string;
}

export class SpkBookingsDto {
  @ApiProperty({ example: 12, description: 'Total unit SPK booking aktif minggu ini' })
  total: number;

  @ApiProperty({ example: 8, description: 'Total booking terkonfirmasi (CONFIRMED)' })
  confirmed: number;

  @ApiProperty({ example: 4, description: 'Total booking menunggu verifikasi (PENDING)' })
  pending: number;

  @ApiProperty({ example: 12, description: 'Total booking aktif dalam 7 hari terakhir' })
  thisWeek: number;
}

export class PendingLeasesDto {
  @ApiProperty({ example: 5, description: 'Jumlah total pengajuan pembiayaan leasing dalam antrean' })
  total: number;

  @ApiProperty({ example: 3, description: 'Pengajuan berstatus baru diajukan (SUBMITTED)' })
  submitted: number;

  @ApiProperty({ example: 2, description: 'Pengajuan dalam tahap analisis kredit leasing (UNDER_REVIEW)' })
  underReview: number;
}

export class ServiceBacklogDto {
  @ApiProperty({ example: 6, description: 'Jumlah total stall servis aktif atau overload' })
  total: number;

  @ApiProperty({ example: 4, description: 'Work Order sedang dikerjakan mekanik (IN_PROGRESS)' })
  inProgress: number;

  @ApiProperty({ example: 2, description: 'Work Order tertunda menunggu suku cadang (WAITING_PARTS)' })
  waitingParts: number;

  @ApiProperty({ example: 8, description: 'Total kapasitas stall servis di bengkel resmi AutoMobil' })
  totalStalls: number;

  @ApiProperty({ example: 75.0, description: 'Persentase utilisasi stall servis (%)' })
  stallUtilizationPercent: number;
}

export class ShowroomReadyDto {
  @ApiProperty({ example: 16, description: 'Jumlah unit display berstatus AVAILABLE dan PDI Ready' })
  availableUnits: number;

  @ApiProperty({ example: 20, description: 'Total kapasitas bay showroom display SCBD' })
  totalBays: number;

  @ApiProperty({ example: 0.8, description: 'Rasio unit display PDI ready terhadap kapasitas' })
  ratio: number;

  @ApiProperty({ example: 80.0, description: 'Persentase unit display PDI ready (%)' })
  percentage: number;

  @ApiProperty({ example: '16/20 bays (80.0%)', description: 'Label visual rasio ketersediaan unit' })
  formatted: string;
}

export class TestDriveQueueDto {
  @ApiProperty({ example: 4, description: 'Jumlah armada test drive aktif dengan jadwal CONFIRMED' })
  activeConfirmed: number;

  @ApiProperty({ example: 10, description: 'Total kapasitas armada test drive harian' })
  capacity: number;

  @ApiProperty({ example: 0.4, description: 'Rasio utilisasi armada test drive' })
  ratio: number;

  @ApiProperty({ example: 40.0, description: 'Persentase utilisasi armada test drive (%)' })
  percentage: number;

  @ApiProperty({ example: '4/10 armada (40.0%)', description: 'Label visual kapasitas test drive' })
  formatted: string;
}

export class VehiclesSummaryDto {
  @ApiProperty({ example: 25, description: 'Total keseluruhan unit terdaftar' })
  total: number;

  @ApiProperty({ example: 16, description: 'Total unit berstatus AVAILABLE' })
  available: number;

  @ApiProperty({ example: 5, description: 'Total unit ter-booking RESERVED' })
  reserved: number;

  @ApiProperty({ example: 4, description: 'Total unit telah terjual SOLD' })
  sold: number;
}

export class SalesSummaryDto {
  @ApiProperty({ example: 8450000000, description: 'Pendapatan kotor penjualan unit berjalan' })
  monthlyRevenue: number;

  @ApiProperty({ example: 38, description: 'Total prospek leads aktif' })
  activeLeads: number;

  @ApiProperty({ example: 24, description: 'Total test drive bulan ini' })
  testDrivesThisMonth: number;

  @ApiProperty({ example: 12, description: 'Total SPK booking minggu ini' })
  spkBookingsThisWeek: number;
}

export class WorkshopSummaryDto {
  @ApiProperty({ example: 6, description: 'Work orders bengkel aktif' })
  activeWorkOrders: number;

  @ApiProperty({ example: 48, description: 'Work orders selesai bulan ini' })
  completedThisMonth: number;

  @ApiProperty({ example: 6, description: 'Total service backlog' })
  serviceBacklog: number;
}

export class InventoryAlertsSummaryDto {
  @ApiProperty({ example: 3, description: 'Jumlah suku cadang dengan stok menipis (<= minStockThreshold)' })
  lowStockPartsCount: number;
}

export class DashboardReportResponseDto {
  @ApiProperty({ type: MonthlyRevenueDto })
  monthlyRevenue: MonthlyRevenueDto;

  @ApiProperty({ type: SpkBookingsDto })
  spkBookings: SpkBookingsDto;

  @ApiProperty({ type: PendingLeasesDto })
  pendingLeases: PendingLeasesDto;

  @ApiProperty({ type: ServiceBacklogDto })
  serviceBacklog: ServiceBacklogDto;

  @ApiProperty({ type: ShowroomReadyDto })
  showroomReady: ShowroomReadyDto;

  @ApiProperty({ type: TestDriveQueueDto })
  testDriveQueue: TestDriveQueueDto;

  @ApiProperty({ type: VehiclesSummaryDto })
  vehicles: VehiclesSummaryDto;

  @ApiProperty({ type: SalesSummaryDto })
  sales: SalesSummaryDto;

  @ApiProperty({ type: WorkshopSummaryDto })
  workshop: WorkshopSummaryDto;

  @ApiProperty({ type: InventoryAlertsSummaryDto })
  inventoryAlerts: InventoryAlertsSummaryDto;
}
