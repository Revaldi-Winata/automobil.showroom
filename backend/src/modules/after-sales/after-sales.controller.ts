import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { AfterSalesService } from './after-sales.service';
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard';
import { RolesGuard } from '@/common/guards/roles.guard';
import { Roles } from '@/common/decorators/roles.decorator';
import { UserRole } from '@prisma/client';

@ApiTags('After-Sales & Handover')
@Controller('after-sales')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth('JWT-auth')
export class AfterSalesController {
  constructor(private readonly afterSalesService: AfterSalesService) {}

  @Get('handovers')
  @Roles(UserRole.ADMIN, UserRole.SALES_MANAGER, UserRole.SALES)
  @ApiOperation({ summary: 'Daftar serah terima kendaraan (Handover)' })
  async findAllHandovers() {
    return this.afterSalesService.findAllHandovers();
  }

  @Get('warranties')
  @Roles(UserRole.ADMIN, UserRole.WORKSHOP_STAFF, UserRole.SALES_MANAGER)
  @ApiOperation({ summary: 'Daftar kartu garansi unit kendaraan' })
  async findAllWarranties() {
    return this.afterSalesService.findAllWarranties();
  }
}
