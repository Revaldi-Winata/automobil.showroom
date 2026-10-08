import { Controller, Get, Post, Body, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiQuery, ApiBearerAuth } from '@nestjs/swagger';
import { FinanceService } from './finance.service';
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard';
import { RolesGuard } from '@/common/guards/roles.guard';
import { Roles } from '@/common/decorators/roles.decorator';
import { UserRole } from '@prisma/client';

@ApiTags('Finance & Credit Simulation')
@Controller('finance')
export class FinanceController {
  constructor(private readonly financeService: FinanceService) {}

  @Get('simulation')
  @ApiOperation({ summary: 'Kalkulator simulasi kredit pembiayaan mobil (Publik)' })
  @ApiQuery({ name: 'vehiclePrice', required: true, type: Number })
  @ApiQuery({ name: 'dpPercentage', required: true, type: Number })
  @ApiQuery({ name: 'tenorMonths', required: true, type: Number })
  @ApiQuery({ name: 'interestRate', required: false, type: Number })
  async simulate(
    @Query('vehiclePrice') vehiclePrice: number,
    @Query('dpPercentage') dpPercentage: number,
    @Query('tenorMonths') tenorMonths: number,
    @Query('interestRate') interestRate?: number,
  ) {
    return this.financeService.calculateSimulation(
      Number(vehiclePrice),
      Number(dpPercentage),
      Number(tenorMonths),
      interestRate ? Number(interestRate) : 4.5,
    );
  }

  @Get('applications')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.FINANCE_STAFF, UserRole.MANAGEMENT)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Daftar pengajuan kredit leasing (Finance staff only)' })
  async findAllApplications() {
    return this.financeService.findAllApplications();
  }
}
