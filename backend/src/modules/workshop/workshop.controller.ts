import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  ParseIntPipe,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { WorkshopService } from './workshop.service';
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard';
import { RolesGuard } from '@/common/guards/roles.guard';
import { Roles } from '@/common/decorators/roles.decorator';
import { UserRole, WorkOrderStatus } from '@prisma/client';
import { CreateWorkOrderDto } from './dto/create-work-order.dto';
import { AddWorkOrderPartDto } from './dto/add-work-order-part.dto';
import { CompleteWorkOrderDto } from './dto/complete-work-order.dto';

@ApiTags('Workshop & Service Work Orders')
@Controller('workshop')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth('JWT-auth')
export class WorkshopController {
  constructor(private readonly workshopService: WorkshopService) {}

  @Get('work-orders')
  @Roles(
    UserRole.ADMIN,
    UserRole.WORKSHOP_STAFF,
    UserRole.MANAGEMENT,
    UserRole.SALES_MANAGER,
    UserRole.CUSTOMER,
  )
  @ApiOperation({ summary: 'Daftar Surat Perintah Kerja (Work Order) bengkel' })
  @ApiQuery({ name: 'status', enum: WorkOrderStatus, required: false })
  async findAllWorkOrders(@Query('status') status?: WorkOrderStatus) {
    return this.workshopService.findAllWorkOrders(status);
  }

  @Get('work-orders/:id')
  @Roles(
    UserRole.ADMIN,
    UserRole.WORKSHOP_STAFF,
    UserRole.MANAGEMENT,
    UserRole.SALES_MANAGER,
    UserRole.CUSTOMER,
  )
  @ApiOperation({ summary: 'Detail Surat Perintah Kerja (Work Order)' })
  async findWorkOrderById(@Param('id', ParseIntPipe) id: number) {
    return this.workshopService.findWorkOrderById(id);
  }

  @Post('work-orders')
  @Roles(UserRole.ADMIN, UserRole.WORKSHOP_STAFF, UserRole.MANAGEMENT, UserRole.CUSTOMER)
  @ApiOperation({ summary: 'Buat Work Order servis baru atau booking servis berkala' })
  async createWorkOrder(@Body() body: CreateWorkOrderDto) {
    return this.workshopService.createWorkOrder(body);
  }

  @Post('work-orders/:id/parts')
  @Roles(UserRole.ADMIN, UserRole.WORKSHOP_STAFF, UserRole.MANAGEMENT)
  @ApiOperation({ summary: 'Alokasikan suku cadang ke dalam Work Order' })
  async addPartToWorkOrder(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: AddWorkOrderPartDto,
  ) {
    return this.workshopService.addPartToWorkOrder(id, body);
  }

  @Delete('work-orders/:id/parts/:partId')
  @Roles(UserRole.ADMIN, UserRole.WORKSHOP_STAFF, UserRole.MANAGEMENT)
  @ApiOperation({ summary: 'Hapus alokasi suku cadang dari Work Order' })
  async removePartFromWorkOrder(
    @Param('id', ParseIntPipe) id: number,
    @Param('partId', ParseIntPipe) partId: number,
  ) {
    return this.workshopService.removePartFromWorkOrder(id, partId);
  }

  @Patch('work-orders/:id/assign-mechanic')
  @Roles(UserRole.ADMIN, UserRole.WORKSHOP_STAFF, UserRole.MANAGEMENT)
  @ApiOperation({ summary: 'Tugaskan teknisi / mekanik ke Work Order' })
  async assignMechanic(
    @Param('id', ParseIntPipe) id: number,
    @Body('mechanicId', ParseIntPipe) mechanicId: number,
  ) {
    return this.workshopService.assignMechanic(id, mechanicId);
  }

  @Patch('work-orders/:id/status')
  @Roles(UserRole.ADMIN, UserRole.WORKSHOP_STAFF, UserRole.MANAGEMENT)
  @ApiOperation({ summary: 'Update status pelaksanaan Work Order' })
  async updateStatus(
    @Param('id', ParseIntPipe) id: number,
    @Body('status') status: WorkOrderStatus,
  ) {
    return this.workshopService.updateStatus(id, status);
  }

  @Patch('work-orders/:id/complete')
  @Roles(UserRole.ADMIN, UserRole.WORKSHOP_STAFF, UserRole.MANAGEMENT)
  @ApiOperation({
    summary:
      'Selesaikan Work Order secara atomik: verifikasi stok part (TC-WKS-02), potong stok suku cadang (TC-WKS-01), dan hitung total biaya',
  })
  async completeWorkOrder(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: CompleteWorkOrderDto,
  ) {
    return this.workshopService.completeWorkOrder(id, body);
  }
}
