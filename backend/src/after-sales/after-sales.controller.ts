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
import { AfterSalesService } from './after-sales.service';
import { CreateHandoverDto } from './dto/create-handover.dto';
import { CompleteHandoverDto } from './dto/complete-handover.dto';
import { HandoverQueryDto } from './dto/handover-query.dto';
import { CreateServiceReminderDto } from './dto/create-service-reminder.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { UserRole } from '@prisma/client';

/**
 * Controller untuk Operasional Purna Jual / After-Sales (Modul 8).
 * Mengelola serah terima BASTK 10-titik, sertifikat garansi, dan pengingat servis berkala.
 */
@ApiTags('After-Sales & Warranty')
@Controller('after-sales')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
export class AfterSalesController {
  constructor(private readonly afterSalesService: AfterSalesService) {}

  @Get('summary')
  @Roles(
    UserRole.ADMIN,
    UserRole.SALES,
    UserRole.SALES_MANAGER,
    UserRole.INVENTORY_STAFF,
    UserRole.WORKSHOP_STAFF,
    UserRole.MANAGEMENT,
  )
  @ApiOperation({ summary: 'Ringkasan KPI operasional After-Sales' })
  @ApiResponse({ status: 200, description: 'Metrik handover, garansi, dan reminder berhasil diambil.' })
  async getSummary() {
    return await this.afterSalesService.getAfterSalesSummary();
  }

  @Post('handovers')
  @Roles(UserRole.ADMIN, UserRole.SALES, UserRole.SALES_MANAGER, UserRole.INVENTORY_STAFF)
  @ApiOperation({ summary: 'Jadwalkan Serah Terima Kendaraan (BASTK) baru' })
  @ApiResponse({ status: 201, description: 'Jadwal serah terima BASTK berhasil dibuat.' })
  async scheduleHandover(@Body() dto: CreateHandoverDto) {
    return await this.afterSalesService.scheduleHandover(dto);
  }

  @Get('handovers')
  @Roles(
    UserRole.ADMIN,
    UserRole.SALES,
    UserRole.SALES_MANAGER,
    UserRole.INVENTORY_STAFF,
    UserRole.WORKSHOP_STAFF,
    UserRole.MANAGEMENT,
  )
  @ApiOperation({ summary: 'Daftar serah terima kendaraan dengan filter' })
  @ApiResponse({ status: 200, description: 'Daftar serah terima berhasil diambil.' })
  async getHandovers(@Query() query: HandoverQueryDto) {
    return await this.afterSalesService.getHandovers(query);
  }

  @Get('handovers/:id')
  @Roles(
    UserRole.ADMIN,
    UserRole.SALES,
    UserRole.SALES_MANAGER,
    UserRole.INVENTORY_STAFF,
    UserRole.WORKSHOP_STAFF,
    UserRole.MANAGEMENT,
  )
  @ApiOperation({ summary: 'Detail Serah Terima Kendaraan (BASTK)' })
  @ApiResponse({ status: 200, description: 'Detail serah terima berhasil diambil.' })
  async getHandoverById(@Param('id', ParseIntPipe) id: number) {
    return await this.afterSalesService.getHandoverById(id);
  }

  @Patch('handovers/:id/complete')
  @Roles(UserRole.ADMIN, UserRole.SALES, UserRole.SALES_MANAGER, UserRole.INVENTORY_STAFF)
  @ApiOperation({
    summary: 'Selesaikan BASTK dengan Checklist 10-Titik (Penerbitan Garansi & Pengingat Servis)',
  })
  @ApiResponse({
    status: 200,
    description: 'Serah terima selesai, unit resmi SOLD, garansi 3 tahun dan reminder servis diterbitkan.',
  })
  async completeHandover(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: CompleteHandoverDto,
  ) {
    return await this.afterSalesService.completeHandover(id, dto);
  }

  @Get('warranties')
  @Roles(
    UserRole.ADMIN,
    UserRole.SALES,
    UserRole.SALES_MANAGER,
    UserRole.INVENTORY_STAFF,
    UserRole.WORKSHOP_STAFF,
    UserRole.MANAGEMENT,
    UserRole.CUSTOMER,
  )
  @ApiOperation({ summary: 'Daftar Sertifikat Garansi unit kendaraan' })
  @ApiResponse({ status: 200, description: 'Daftar garansi berhasil diambil.' })
  async getWarranties(@Query('vehicleId') vehicleId?: string) {
    const vId = vehicleId ? parseInt(vehicleId, 10) : undefined;
    return await this.afterSalesService.getWarranties(vId);
  }

  @Get('warranties/:id')
  @Roles(
    UserRole.ADMIN,
    UserRole.SALES,
    UserRole.SALES_MANAGER,
    UserRole.INVENTORY_STAFF,
    UserRole.WORKSHOP_STAFF,
    UserRole.MANAGEMENT,
    UserRole.CUSTOMER,
  )
  @ApiOperation({ summary: 'Detail Sertifikat Garansi unit' })
  @ApiResponse({ status: 200, description: 'Detail garansi berhasil diambil.' })
  async getWarrantyById(@Param('id', ParseIntPipe) id: number) {
    return await this.afterSalesService.getWarrantyById(id);
  }

  @Get('reminders')
  @Roles(
    UserRole.ADMIN,
    UserRole.SALES,
    UserRole.SALES_MANAGER,
    UserRole.INVENTORY_STAFF,
    UserRole.WORKSHOP_STAFF,
    UserRole.MANAGEMENT,
  )
  @ApiOperation({ summary: 'Daftar Pengingat Servis Berkala pelanggan' })
  @ApiResponse({ status: 200, description: 'Daftar pengingat servis berhasil diambil.' })
  async getReminders(
    @Query('isSent') isSent?: string,
    @Query('customerId') customerId?: string,
  ) {
    const sent = isSent !== undefined ? isSent === 'true' : undefined;
    const cId = customerId ? parseInt(customerId, 10) : undefined;
    return await this.afterSalesService.getReminders(sent, cId);
  }

  @Post('reminders')
  @Roles(UserRole.ADMIN, UserRole.SALES, UserRole.SALES_MANAGER, UserRole.WORKSHOP_STAFF)
  @ApiOperation({ summary: 'Buat pengingat servis secara manual' })
  @ApiResponse({ status: 201, description: 'Pengingat servis berhasil dibuat.' })
  async createReminder(@Body() dto: CreateServiceReminderDto) {
    return await this.afterSalesService.createManualReminder(dto);
  }

  @Patch('reminders/:id/send')
  @Roles(UserRole.ADMIN, UserRole.SALES, UserRole.SALES_MANAGER, UserRole.WORKSHOP_STAFF)
  @ApiOperation({ summary: 'Tandai pengingat servis telah terkirim' })
  @ApiResponse({ status: 200, description: 'Status pengingat servis berhasil diperbarui.' })
  async markReminderSent(@Param('id', ParseIntPipe) id: number) {
    return await this.afterSalesService.markReminderSent(id);
  }
}
