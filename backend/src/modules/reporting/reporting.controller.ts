import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { ReportingService } from './reporting.service';
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard';
import { RolesGuard } from '@/common/guards/roles.guard';
import { Roles } from '@/common/decorators/roles.decorator';
import { UserRole } from '@prisma/client';

@ApiTags('Reporting & Executive Analytics')
@Controller('reporting')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth('JWT-auth')
export class ReportingController {
  constructor(private readonly reportingService: ReportingService) {}

  @Get('kpi')
  @Roles(UserRole.ADMIN, UserRole.MANAGEMENT, UserRole.SALES_MANAGER)
  @ApiOperation({ summary: 'Ringkasan KPI eksekutif dealer' })
  async getExecutiveKpi() {
    return this.reportingService.getExecutiveKpi();
  }
}
