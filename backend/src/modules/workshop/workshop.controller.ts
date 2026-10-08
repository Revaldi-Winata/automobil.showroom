import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { WorkshopService } from './workshop.service';
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard';
import { RolesGuard } from '@/common/guards/roles.guard';
import { Roles } from '@/common/decorators/roles.decorator';
import { UserRole } from '@prisma/client';

@ApiTags('Workshop & Service Work Orders')
@Controller('workshop')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth('JWT-auth')
export class WorkshopController {
  constructor(private readonly workshopService: WorkshopService) {}

  @Get('work-orders')
  @Roles(UserRole.ADMIN, UserRole.WORKSHOP_STAFF, UserRole.MANAGEMENT)
  @ApiOperation({ summary: 'Daftar Surat Perintah Kerja (Work Order) bengkel' })
  async findAllWorkOrders() {
    return this.workshopService.findAllWorkOrders();
  }
}
