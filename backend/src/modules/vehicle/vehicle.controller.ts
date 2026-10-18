import {
  Controller,
  Get,
  Post,
  Patch,
  Param,
  Query,
  Body,
  ParseIntPipe,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { VehicleService } from './vehicle.service';
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard';
import { RolesGuard } from '@/common/guards/roles.guard';
import { Roles } from '@/common/decorators/roles.decorator';
import { CurrentUser } from '@/common/decorators/current-user.decorator';
import { VehicleStatus, UserRole } from '@prisma/client';

@ApiTags('Vehicle & Inventory Management')
@Controller('vehicles')
export class VehicleController {
  constructor(private readonly vehicleService: VehicleService) {}

  @Get()
  @ApiOperation({ summary: 'Daftar semua inventaris unit mobil dengan filter' })
  @ApiQuery({ name: 'brandId', required: false, type: Number })
  @ApiQuery({ name: 'modelId', required: false, type: Number })
  @ApiQuery({ name: 'status', required: false, enum: VehicleStatus })
  @ApiQuery({ name: 'search', required: false, type: String })
  async findAll(
    @Query('brandId') brandId?: number,
    @Query('modelId') modelId?: number,
    @Query('status') status?: VehicleStatus,
    @Query('search') search?: string,
  ) {
    return this.vehicleService.findAll({ brandId, modelId, status, search });
  }

  @Get('brands')
  @ApiOperation({ summary: 'Daftar master brand dan model kendaraan' })
  async getBrands() {
    return this.vehicleService.getBrands();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Detail unit kendaraan spesifik beserta riwayat status' })
  async findOne(@Param('id', ParseIntPipe) id: number) {
    return this.vehicleService.findOne(id);
  }

  @Patch(':id/status')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.INVENTORY_STAFF, UserRole.SALES_MANAGER)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Update status ketersediaan unit mobil (Internal staff only)' })
  async updateStatus(
    @Param('id', ParseIntPipe) id: number,
    @Body('status') newStatus: VehicleStatus,
    @Body('notes') notes: string,
    @CurrentUser('id') userId: number,
  ) {
    return this.vehicleService.updateStatus(id, newStatus, userId, notes);
  }

  @Post()
  @ApiOperation({ summary: 'Registrasi unit kendaraan baru ke inventaris dealer' })
  async create(
    @Body()
    body: {
      vin: string;
      variantId?: number;
      modelName?: string;
      brandName?: string;
      price?: number | string;
      engineNumber?: string;
      plateNumber?: string;
      color?: string;
      manufactureYear?: number;
      odometer?: number;
      status?: VehicleStatus;
      description?: string;
      branch?: string;
    },
    @CurrentUser('id') userId?: number,
  ) {
    return this.vehicleService.create(body, userId);
  }
}
