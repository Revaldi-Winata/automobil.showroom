import {
  Controller,
  Get,
  Post,
  Patch,
  Body,
  Param,
  Query,
  UseGuards,
  ParseIntPipe,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { FinancingService } from './financing.service';
import { CalculateSimulationDto } from './dto/calculate-simulation.dto';
import { CreateFinancingApplicationDto } from './dto/create-financing-application.dto';
import { UpdateFinancingStatusDto } from './dto/update-financing-status.dto';
import { FinancingQueryDto } from './dto/financing-query.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { UserRole } from '@prisma/client';

/**
 * Controller untuk layanan Simulasi Kredit & Aplikasi Leasing (Modul 6).
 */
@ApiTags('Financing & Credit Simulation')
@Controller('financing')
export class FinancingController {
  constructor(private readonly financingService: FinancingService) {}

  @Post('calculate-simulation')
  @ApiOperation({
    summary: 'Hitung simulasi kredit pembiayaan kendaraan (Publik / Authenticated)',
    description: 'Menghitung DP, Pokok Pinjaman, Total Bunga flat, dan Angsuran bulanan.',
  })
  @ApiResponse({ status: 200, description: 'Perhitungan simulasi kredit berhasil.' })
  @ApiResponse({ status: 400, description: 'Parameter input simulasi tidak valid.' })
  calculateSimulation(@Body() dto: CalculateSimulationDto) {
    return this.financingService.calculateSimulation(dto);
  }

  @Post('applications')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.SALES, UserRole.SALES_MANAGER, UserRole.FINANCE_STAFF, UserRole.ADMIN, UserRole.CUSTOMER)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Ajukan aplikasi pembiayaan leasing untuk Sales Order',
  })
  @ApiResponse({ status: 201, description: 'Aplikasi pembiayaan berhasil diajukan.' })
  @ApiResponse({ status: 404, description: 'Sales Order tidak ditemukan.' })
  @ApiResponse({ status: 409, description: 'Aplikasi pembiayaan untuk order ini sudah ada.' })
  createApplication(@Body() dto: CreateFinancingApplicationDto) {
    return this.financingService.createApplication(dto);
  }

  @Get('applications')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(
    UserRole.SALES,
    UserRole.SALES_MANAGER,
    UserRole.FINANCE_STAFF,
    UserRole.ADMIN,
    UserRole.MANAGEMENT,
    UserRole.CUSTOMER,
  )
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Daftar seluruh aplikasi pembiayaan leasing (dengan filter status & paginasi)',
  })
  @ApiResponse({ status: 200, description: 'Daftar aplikasi pembiayaan berhasil diambil.' })
  findAll(@Query() query: FinancingQueryDto) {
    return this.financingService.findAll(query);
  }

  @Get('applications/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(
    UserRole.SALES,
    UserRole.SALES_MANAGER,
    UserRole.FINANCE_STAFF,
    UserRole.ADMIN,
    UserRole.MANAGEMENT,
    UserRole.CUSTOMER,
  )
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Detail satu aplikasi pembiayaan leasing',
  })
  @ApiResponse({ status: 200, description: 'Detail aplikasi pembiayaan berhasil diambil.' })
  @ApiResponse({ status: 404, description: 'Aplikasi pembiayaan tidak ditemukan.' })
  findById(@Param('id', ParseIntPipe) id: number) {
    return this.financingService.findById(id);
  }

  @Patch('applications/:id/status')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.SALES_MANAGER, UserRole.FINANCE_STAFF, UserRole.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Update status evaluasi aplikasi pembiayaan leasing (Manager/Finance/Admin)',
  })
  @ApiResponse({ status: 200, description: 'Status aplikasi pembiayaan berhasil diperbarui.' })
  @ApiResponse({ status: 404, description: 'Aplikasi pembiayaan tidak ditemukan.' })
  updateStatus(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateFinancingStatusDto,
  ) {
    return this.financingService.updateStatus(id, dto);
  }
}
