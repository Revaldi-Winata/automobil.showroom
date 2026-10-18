import { ApiProperty } from '@nestjs/swagger';

export class RevenueTrendItemDto {
  @ApiProperty({ example: 'Okt 2026', description: 'Label bulan dan tahun' })
  month: string;

  @ApiProperty({ example: '2026-10', description: 'Kunci unik periode bulan (YYYY-MM)' })
  monthKey: string;

  @ApiProperty({ example: 8450000000, description: 'Realisasi omzet bulanan dalam IDR' })
  revenue: number;

  @ApiProperty({ example: 8450000000, description: 'Alias omzet bulanan dalam IDR' })
  omzet: number;

  @ApiProperty({ example: 10000000000, description: 'Target omzet bulanan dalam IDR' })
  target: number;

  @ApiProperty({ example: 14, description: 'Jumlah Sales Order yang selesai pada bulan tersebut' })
  orderCount: number;

  @ApiProperty({ example: 'Rp 8,45 M', description: 'Format ringkas omzet untuk label chart' })
  formattedRevenue: string;

  @ApiProperty({ example: 'Rp 10,00 M', description: 'Format ringkas target untuk label chart' })
  formattedTarget: string;
}

export class BranchFleetItemDto {
  @ApiProperty({ example: 'SCBD Mega Showroom', description: 'Nama showroom atau cabang armada' })
  branch: string;

  @ApiProperty({ example: 'SCBD Mega Showroom', description: 'Alias nama fasilitas dealer' })
  name: string;

  @ApiProperty({ example: 'JKT-SCBD', description: 'Kode identifikasi fasilitas' })
  branchCode: string;

  @ApiProperty({ example: 48, description: 'Total kapasitas unit armada' })
  totalFleet: number;

  @ApiProperty({ example: 38, description: 'Jumlah unit armada yang aktif operasional' })
  activeFleet: number;

  @ApiProperty({ example: 26, description: 'Unit display siap jual di showroom' })
  available: number;

  @ApiProperty({ example: 12, description: 'Unit khusus fasilitas test drive' })
  testDrive: number;

  @ApiProperty({ example: 4, description: 'Unit dalam pengerjaan servis atau PDI' })
  maintenance: number;

  @ApiProperty({ example: 79.2, description: 'Tingkat utilisasi armada (%)' })
  utilizationRate: number;

  @ApiProperty({ example: 50, description: 'Kapasitas maksimal parkir dan display bay' })
  capacity: number;
}

export class ExecutiveKpiSummaryDto {
  @ApiProperty({ example: 4, description: 'Total unit terdaftar di sistem' })
  totalVehicles: number;

  @ApiProperty({ example: 4, description: 'Total unit dengan status AVAILABLE' })
  availableVehicles: number;

  @ApiProperty({ example: 8, description: 'Total pesanan Sales Order' })
  totalOrders: number;

  @ApiProperty({ example: 12, description: 'Total prospek pelanggan (Lead)' })
  totalLeads: number;

  @ApiProperty({ example: 2, description: 'Total antrean Work Order servis aktif' })
  activeWorkOrders: number;
}

export class RecentActivityItemDto {
  @ApiProperty({ example: 'New lead incoming', description: 'Judul aktivitas operasional' })
  title: string;

  @ApiProperty({ example: '10 menit lalu', description: 'Waktu kejadian relatif' })
  time: string;

  @ApiProperty({ example: 'lead', description: 'Kategori modul aktivitas' })
  type: string;
}

export class KpiReportResponseDto {
  @ApiProperty({ type: ExecutiveKpiSummaryDto })
  kpi: ExecutiveKpiSummaryDto;

  @ApiProperty({ type: [RevenueTrendItemDto], description: 'Data tren omzet 12 bulan untuk AreaChart Recharts' })
  revenueTrend: RevenueTrendItemDto[];

  @ApiProperty({ type: [BranchFleetItemDto], description: 'Data utilisasi armada antar-cabang untuk BarChart Recharts' })
  branchFleet: BranchFleetItemDto[];

  @ApiProperty({ type: [BranchFleetItemDto], description: 'Alias data utilisasi armada untuk BarChart Recharts' })
  fleetUtilization: BranchFleetItemDto[];

  @ApiProperty({ type: [RecentActivityItemDto] })
  recentActivity: RecentActivityItemDto[];
}
