import {
  Controller,
  Get,
  Post,
  Patch,
  Body,
  Param,
  ParseIntPipe,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { WorkshopService } from './workshop.service';
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard';
import { RolesGuard } from '@/common/guards/roles.guard';
import { Roles } from '@/common/decorators/roles.decorator';
import { UserRole, WorkOrderStatus } from '@prisma/client';

@ApiTags('Workshop & Service Work Orders')
@Controller('workshop')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth('JWT-auth')
export class WorkshopController {
  constructor(private readonly workshopService: WorkshopService) {}

  @Get('work-orders')
  @Roles(UserRole.ADMIN, UserRole.WORKSHOP_STAFF, UserRole.MANAGEMENT, UserRole.CUSTOMER)
  @ApiOperation({ summary: 'Daftar Surat Perintah Kerja (Work Order) bengkel' })
  async findAllWorkOrders() {
    return this.workshopService.findAllWorkOrders();
  }

  @Post('work-orders')
  @Roles(UserRole.ADMIN, UserRole.WORKSHOP_STAFF, UserRole.MANAGEMENT)
  @ApiOperation({ summary: 'Buat Work Order servis baru' })
  async createWorkOrder(
    @Body()
    body: {
      customerName?: string;
      phone?: string;
      vehicleId?: number;
      currentMileage?: number;
      customerComplaint: string;
      diagnosticResult?: string;
      assignedMechanicId?: number;
      scheduledDate?: string;
    },
  ) {
    return this.workshopService.createWorkOrder(body);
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
}
