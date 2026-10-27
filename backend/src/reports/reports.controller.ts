import { Controller, Get, Query, Param, Res, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { Response } from 'express';
import { ReportsService } from './reports.service';
import { ReportFilterDto } from './dto/report-filter.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { UserRole } from '@prisma/client';

/**
 * Controller untuk mengelola konsol Executive Dashboard dan 15 Laporan Operasional
 * terpadu AutoMobil Integrated Dealer Management System (Modul 11).
 */
@ApiTags('Executive Dashboard & Reports')
@Controller('reports')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  // ==========================================
  // EXECUTIVE KPI & TELEMETRY
  // ==========================================

  @Get('kpi')
  @Roles(
    UserRole.ADMIN,
    UserRole.MANAGEMENT,
    UserRole.SALES_MANAGER,
    UserRole.FINANCE_STAFF,
    UserRole.SALES,
    UserRole.WORKSHOP_STAFF,
  )
  @ApiOperation({ summary: 'Mendapatkan ringkasan KPI eksekutif telemetri dealer' })
  @ApiResponse({ status: 200, description: 'Ringkasan KPI berhasil dimuat.' })
  async getExecutiveKpi(@Query() filter: ReportFilterDto) {
    return this.reportsService.getExecutiveKpi(filter);
  }

  @Get('dashboard')
  @Roles(
    UserRole.ADMIN,
    UserRole.MANAGEMENT,
    UserRole.SALES_MANAGER,
    UserRole.FINANCE_STAFF,
    UserRole.SALES,
    UserRole.WORKSHOP_STAFF,
  )
  @ApiOperation({ summary: 'Alias untuk ringkasan KPI eksekutif' })
  async getDashboardSummary(@Query() filter: ReportFilterDto) {
    return this.reportsService.getExecutiveKpi(filter);
  }

  // ==========================================
  // 15 OPERATIONAL REPORTS
  // ==========================================

  @Get('sales')
  @Roles(UserRole.ADMIN, UserRole.MANAGEMENT, UserRole.SALES_MANAGER, UserRole.FINANCE_STAFF)
  @ApiOperation({ summary: '1. Laporan Transaksi Penjualan Unit' })
  async getSalesReport(@Query() filter: ReportFilterDto) {
    return this.reportsService.getSalesReport(filter);
  }

  @Get('sales-performance')
  @Roles(UserRole.ADMIN, UserRole.MANAGEMENT, UserRole.SALES_MANAGER)
  @ApiOperation({ summary: '2. Laporan Kinerja Tenaga Penjual' })
  async getSalesPerformanceReport(@Query() filter: ReportFilterDto) {
    return this.reportsService.getSalesPerformanceReport(filter);
  }

  @Get('sales-pipeline')
  @Roles(UserRole.ADMIN, UserRole.MANAGEMENT, UserRole.SALES_MANAGER, UserRole.SALES)
  @ApiOperation({ summary: '3. Laporan Funnel Pipeline CRM' })
  async getSalesPipelineReport(@Query() filter: ReportFilterDto) {
    return this.reportsService.getSalesPipelineReport(filter);
  }

  @Get('inventory')
  @Roles(
    UserRole.ADMIN,
    UserRole.MANAGEMENT,
    UserRole.INVENTORY_STAFF,
    UserRole.SALES_MANAGER,
    UserRole.SALES,
  )
  @ApiOperation({ summary: '4. Laporan Stok & Perputaran Unit Showroom' })
  async getInventoryReport(@Query() filter: ReportFilterDto) {
    return this.reportsService.getInventoryReport(filter);
  }

  @Get('customers')
  @Roles(UserRole.ADMIN, UserRole.MANAGEMENT, UserRole.SALES_MANAGER, UserRole.SALES)
  @ApiOperation({ summary: '5. Laporan Data & Segmentasi Pelanggan' })
  async getCustomersReport(@Query() filter: ReportFilterDto) {
    return this.reportsService.getCustomersReport(filter);
  }

  @Get('inquiries')
  @Roles(UserRole.ADMIN, UserRole.MANAGEMENT, UserRole.SALES_MANAGER, UserRole.SALES)
  @ApiOperation({ summary: '6. Laporan Minat & Pertanyaan Masuk' })
  async getInquiriesReport(@Query() filter: ReportFilterDto) {
    return this.reportsService.getInquiriesReport(filter);
  }

  @Get('test-drives')
  @Roles(UserRole.ADMIN, UserRole.MANAGEMENT, UserRole.SALES_MANAGER, UserRole.SALES)
  @ApiOperation({ summary: '7. Laporan Pelaksanaan & Konversi Uji Kendara' })
  async getTestDrivesReport(@Query() filter: ReportFilterDto) {
    return this.reportsService.getTestDrivesReport(filter);
  }

  @Get('bookings')
  @Roles(
    UserRole.ADMIN,
    UserRole.MANAGEMENT,
    UserRole.SALES_MANAGER,
    UserRole.FINANCE_STAFF,
    UserRole.SALES,
  )
  @ApiOperation({ summary: '8. Laporan Pesanan & Perolehan Booking Fee' })
  async getBookingsReport(@Query() filter: ReportFilterDto) {
    return this.reportsService.getBookingsReport(filter);
  }

  @Get('financing')
  @Roles(UserRole.ADMIN, UserRole.MANAGEMENT, UserRole.FINANCE_STAFF, UserRole.SALES_MANAGER)
  @ApiOperation({ summary: '9. Laporan Pengajuan & Persetujuan Pembiayaan Leasing' })
  async getFinancingReport(@Query() filter: ReportFilterDto) {
    return this.reportsService.getFinancingReport(filter);
  }

  @Get('trade-in')
  @Roles(UserRole.ADMIN, UserRole.MANAGEMENT, UserRole.SALES_MANAGER, UserRole.SALES)
  @ApiOperation({ summary: '10. Laporan Tukar Tambah & Hasil Penilaian' })
  async getTradeInReport(@Query() filter: ReportFilterDto) {
    return this.reportsService.getTradeInReport(filter);
  }

  @Get('payments')
  @Roles(UserRole.ADMIN, UserRole.MANAGEMENT, UserRole.FINANCE_STAFF)
  @ApiOperation({ summary: '11. Laporan Mutasi Penerimaan Pembayaran & Refund' })
  async getPaymentsReport(@Query() filter: ReportFilterDto) {
    return this.reportsService.getPaymentsReport(filter);
  }

  @Get('revenue')
  @Roles(UserRole.ADMIN, UserRole.MANAGEMENT, UserRole.FINANCE_STAFF)
  @ApiOperation({ summary: '12. Laporan Konsolidasi Pendapatan Penjualan vs Bengkel' })
  async getRevenueReport(@Query() filter: ReportFilterDto) {
    return this.reportsService.getRevenueReport(filter);
  }

  @Get('after-sales')
  @Roles(
    UserRole.ADMIN,
    UserRole.MANAGEMENT,
    UserRole.SALES_MANAGER,
    UserRole.WORKSHOP_STAFF,
    UserRole.INVENTORY_STAFF,
  )
  @ApiOperation({ summary: '13. Laporan Purna Jual, BASTK Serah Terima & Garansi Aktif' })
  async getAfterSalesReport(@Query() filter: ReportFilterDto) {
    return this.reportsService.getAfterSalesReport(filter);
  }

  @Get('workshop')
  @Roles(UserRole.ADMIN, UserRole.MANAGEMENT, UserRole.WORKSHOP_STAFF)
  @ApiOperation({ summary: '14. Laporan Produktivitas Servis & Jam Jasa Mekanik' })
  async getWorkshopReport(@Query() filter: ReportFilterDto) {
    return this.reportsService.getWorkshopReport(filter);
  }

  @Get('spare-parts')
  @Roles(UserRole.ADMIN, UserRole.MANAGEMENT, UserRole.WORKSHOP_STAFF, UserRole.INVENTORY_STAFF)
  @ApiOperation({ summary: '15. Laporan Penggunaan & Perputaran Suku Cadang' })
  async getSparePartsReport(@Query() filter: ReportFilterDto) {
    return this.reportsService.getSparePartsReport(filter);
  }

  // ==========================================
  // EXPORT DOWNLOAD ENDPOINT
  // ==========================================

  @Get('export/:reportType')
  @Roles(UserRole.ADMIN, UserRole.MANAGEMENT, UserRole.SALES_MANAGER, UserRole.FINANCE_STAFF)
  @ApiOperation({ summary: 'Ekspor data laporan ke format berkas CSV terformat' })
  async exportReport(
    @Param('reportType') reportType: string,
    @Query() filter: ReportFilterDto,
    @Res() res: Response,
  ) {
    const csvContent = await this.reportsService.exportReport(reportType, filter);
    const filename = `automobil-report-${reportType}-${new Date().toISOString().split('T')[0]}.csv`;

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    return res.status(200).send(csvContent);
  }
}
