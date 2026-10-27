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
import { WorkshopService } from './workshop.service';
import { CreateWorkOrderDto } from './dto/create-work-order.dto';
import { AddWorkOrderPartDto } from './dto/add-work-order-part.dto';
import { CompleteWorkOrderDto } from './dto/complete-work-order.dto';
import { WorkOrderQueryDto } from './dto/work-order-query.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { UserRole } from '@prisma/client';

/**
 * Controller untuk Manajemen Bengkel & Surat Perintah Kerja (SPK) Servis (Modul 9).
 */
@ApiTags('Workshop & Work Orders')
@Controller('workshop')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
export class WorkshopController {
  constructor(private readonly workshopService: WorkshopService) {}

  @Get('summary')
  @Roles(
    UserRole.ADMIN,
    UserRole.WORKSHOP_STAFF,
    UserRole.INVENTORY_STAFF,
    UserRole.MANAGEMENT,
  )
  @ApiOperation({ summary: 'Ringkasan KPI operasional bengkel' })
  @ApiResponse({ status: 200, description: 'Metrik Work Order dan suku cadang berhasil diambil.' })
  async getSummary() {
    return await this.workshopService.getWorkshopSummary();
  }

  @Get('mechanics')
  @Roles(
    UserRole.ADMIN,
    UserRole.WORKSHOP_STAFF,
    UserRole.SALES,
    UserRole.SALES_MANAGER,
    UserRole.MANAGEMENT,
  )
  @ApiOperation({ summary: 'Daftar mekanik dan teknisi bengkel aktif' })
  @ApiResponse({ status: 200, description: 'Daftar mekanik berhasil diambil.' })
  async getMechanics() {
    return await this.workshopService.getMechanics();
  }

  @Post('work-orders')
  @Roles(UserRole.ADMIN, UserRole.WORKSHOP_STAFF, UserRole.SALES, UserRole.SALES_MANAGER)
  @ApiOperation({ summary: 'Penerbitan Surat Perintah Kerja (Work Order) baru' })
  @ApiResponse({ status: 201, description: 'Work Order berhasil dibuat.' })
  async createWorkOrder(@Body() dto: CreateWorkOrderDto) {
    return await this.workshopService.createWorkOrder(dto);
  }

  @Get('work-orders')
  @Roles(
    UserRole.ADMIN,
    UserRole.WORKSHOP_STAFF,
    UserRole.INVENTORY_STAFF,
    UserRole.SALES,
    UserRole.SALES_MANAGER,
    UserRole.MANAGEMENT,
  )
  @ApiOperation({ summary: 'Daftar Work Order dengan filter' })
  @ApiResponse({ status: 200, description: 'Daftar Work Order berhasil diambil.' })
  async getWorkOrders(@Query() query: WorkOrderQueryDto) {
    return await this.workshopService.getWorkOrders(query);
  }

  @Get('work-orders/:id')
  @Roles(
    UserRole.ADMIN,
    UserRole.WORKSHOP_STAFF,
    UserRole.INVENTORY_STAFF,
    UserRole.SALES,
    UserRole.SALES_MANAGER,
    UserRole.MANAGEMENT,
  )
  @ApiOperation({ summary: 'Detail Work Order beserta alokasi suku cadang' })
  @ApiResponse({ status: 200, description: 'Detail Work Order berhasil diambil.' })
  async getWorkOrderById(@Param('id', ParseIntPipe) id: number) {
    return await this.workshopService.getWorkOrderById(id);
  }

  @Post('work-orders/:id/parts')
  @Roles(UserRole.ADMIN, UserRole.WORKSHOP_STAFF)
  @ApiOperation({ summary: 'Alokasikan suku cadang ke dalam Work Order' })
  @ApiResponse({ status: 201, description: 'Suku cadang berhasil ditambahkan ke Work Order.' })
  async addPartToWorkOrder(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: AddWorkOrderPartDto,
  ) {
    return await this.workshopService.addPartToWorkOrder(id, dto);
  }

  @Patch('work-orders/:id/start')
  @Roles(UserRole.ADMIN, UserRole.WORKSHOP_STAFF)
  @ApiOperation({
    summary: 'Mulai pengerjaan servis (Ubah status ke IN_PROGRESS & potong stok suku cadang atomik [TC-WKS-01])',
  })
  @ApiResponse({
    status: 200,
    description: 'Work Order aktif dikerjakan dan stok suku cadang terpotong secara atomik.',
  })
  async startWorkOrder(@Param('id', ParseIntPipe) id: number) {
    return await this.workshopService.startWorkOrder(id);
  }

  @Patch('work-orders/:id/complete')
  @Roles(UserRole.ADMIN, UserRole.WORKSHOP_STAFF)
  @ApiOperation({
    summary: 'Selesaikan pengerjaan servis (Ubah status ke COMPLETED, input ongkos kerja dan diagnosa)',
  })
  @ApiResponse({
    status: 200,
    description: 'Work Order selesai, biaya jasa terakumulasi.',
  })
  async completeWorkOrder(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: CompleteWorkOrderDto,
  ) {
    return await this.workshopService.completeWorkOrder(id, dto);
  }

  @Patch('work-orders/:id/cancel')
  @Roles(UserRole.ADMIN, UserRole.WORKSHOP_STAFF)
  @ApiOperation({
    summary: 'Batalkan Work Order (Reversal pemulihan stok suku cadang secara atomik [TC-WKS-02])',
  })
  @ApiResponse({
    status: 200,
    description: 'Work Order dibatalkan dan stok suku cadang dipulihkan secara otomatis.',
  })
  async cancelWorkOrder(@Param('id', ParseIntPipe) id: number) {
    return await this.workshopService.cancelWorkOrder(id);
  }
}
