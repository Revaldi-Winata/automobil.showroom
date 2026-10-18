import { Controller, Get, UseGuards } from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiBearerAuth,
  ApiResponse,
} from '@nestjs/swagger';
import { ReportsService } from './reports.service';
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard';
import { RolesGuard } from '@/common/guards/roles.guard';
import { Roles } from '@/common/decorators/roles.decorator';
import { UserRole } from '@prisma/client';
import { DashboardReportResponseDto } from './dto/dashboard-report.dto';
import { KpiReportResponseDto } from './dto/kpi-report.dto';

@ApiTags('Reports')
@Controller('reports')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth('JWT-auth')
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @Get('dashboard')
  @Roles(
    UserRole.ADMIN,
    UserRole.MANAGEMENT,
    UserRole.SALES_MANAGER,
    UserRole.FINANCE_STAFF,
    UserRole.INVENTORY_STAFF,
    UserRole.WORKSHOP_STAFF,
  )
  @ApiOperation({
    summary: 'Ringkasan telemetri operasional & status harian dealer',
    description:
      'Menyediakan KPI operasional real-time (Monthly Revenue, SPK Bookings, Pending Leases, Service Backlog, Showroom Ready, Test Drive Queue) yang diagregasi langsung dari entitas database.',
  })
  @ApiResponse({
    status: 200,
    description: 'Berhasil mengambil data ringkasan telemetri operasional dashboard',
    type: DashboardReportResponseDto,
  })
  @ApiResponse({ status: 401, description: 'Unauthorized – JWT token hilang atau tidak valid' })
  @ApiResponse({ status: 403, description: 'Forbidden – Akses ditolak untuk role ini' })
  async getDashboardReport(): Promise<DashboardReportResponseDto> {
    return this.reportsService.getDashboardReport();
  }

  @Get('kpi')
  @Roles(
    UserRole.ADMIN,
    UserRole.MANAGEMENT,
    UserRole.SALES_MANAGER,
    UserRole.FINANCE_STAFF,
    UserRole.INVENTORY_STAFF,
    UserRole.WORKSHOP_STAFF,
  )
  @ApiOperation({
    summary: 'Data analitik KPI eksekutif dan dataset grafik Recharts',
    description:
      'Menghasilkan data tren omzet 12 bulan (Revenue AreaChart), utilisasi armada antar-cabang (Branch Fleet BarChart), dan metrik KPI eksekutif.',
  })
  @ApiResponse({
    status: 200,
    description: 'Berhasil mengambil dataset analitik grafik KPI dan utilisasi armada',
    type: KpiReportResponseDto,
  })
  @ApiResponse({ status: 401, description: 'Unauthorized – JWT token hilang atau tidak valid' })
  @ApiResponse({ status: 403, description: 'Forbidden – Akses ditolak untuk role ini' })
  async getKpiReport(): Promise<KpiReportResponseDto> {
    return this.reportsService.getKpiReport();
  }
}
