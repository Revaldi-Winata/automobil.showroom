import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { SparePartsService } from './spare-parts.service';
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard';
import { RolesGuard } from '@/common/guards/roles.guard';
import { Roles } from '@/common/decorators/roles.decorator';
import { UserRole } from '@prisma/client';

@ApiTags('Spare Parts & Inventory')
@Controller('spare-parts')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth('JWT-auth')
export class SparePartsController {
  constructor(private readonly sparePartsService: SparePartsService) {}

  @Get()
  @Roles(UserRole.ADMIN, UserRole.WORKSHOP_STAFF, UserRole.INVENTORY_STAFF)
  @ApiOperation({ summary: 'Katalog suku cadang dan stok ketersediaan' })
  async findAll() {
    return this.sparePartsService.findAll();
  }

  @Get('low-stock')
  @Roles(UserRole.ADMIN, UserRole.WORKSHOP_STAFF, UserRole.INVENTORY_STAFF)
  @ApiOperation({ summary: 'Daftar suku cadang yang menipis di bawah ambang batas' })
  async findLowStock() {
    return this.sparePartsService.findLowStock();
  }
}
