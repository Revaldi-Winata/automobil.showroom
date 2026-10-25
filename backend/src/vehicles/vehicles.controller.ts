import {
  Controller,
  Get,
  Post,
  Patch,
  Param,
  Body,
  Query,
  UseGuards,
  ParseIntPipe,
  Req,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { JwtService } from '@nestjs/jwt';
import { VehiclesService } from './vehicles.service';
import { CreateVehicleDto } from './dto/create-vehicle.dto';
import { UpdateVehicleStatusDto } from './dto/update-vehicle-status.dto';
import { VehicleQueryDto } from './dto/vehicle-query.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { UserRole } from '@prisma/client';
import { Request } from 'express';

/**
 * Controller untuk katalog dan manajemen inventaris unit fisik showroom.
 */
@ApiTags('Vehicle & Inventory Management')
@Controller('vehicles')
export class VehiclesController {
  constructor(
    private readonly vehiclesService: VehiclesService,
    private readonly jwtService: JwtService,
  ) {}

  /**
   * Helper otentikasi opsional untuk membedakan staf backoffice vs publik/customer.
   * Melakukan verifikasi kriptografis token JWT dan memastikan peran bukan CUSTOMER.
   */
  private extractStaffStatus(req: Request): boolean {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return false;
    }

    const token = authHeader.substring(7).trim();
    if (!token || token === 'null' || token === 'undefined') {
      return false;
    }

    try {
      const payload: any = this.jwtService.verify(token);
      return Boolean(payload && payload.role && payload.role !== UserRole.CUSTOMER);
    } catch {
      return false;
    }
  }

  @Get()
  @ApiOperation({ summary: 'Mendapatkan daftar kendaraan katalog & inventaris dengan filter' })
  @ApiResponse({ status: 200, description: 'Daftar kendaraan berhasil didapatkan.' })
  async findAll(@Query() query: VehicleQueryDto, @Req() req: Request) {
    const isStaff = this.extractStaffStatus(req);
    return this.vehiclesService.findAll(query, isStaff);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Mendapatkan detail unit spesifikasi kendaraan fisik dan riwayat status' })
  @ApiResponse({ status: 200, description: 'Detail kendaraan ditemukan.' })
  @ApiResponse({ status: 404, description: 'Kendaraan tidak ditemukan.' })
  async findOne(@Param('id', ParseIntPipe) id: number, @Req() req: Request) {
    const isStaff = this.extractStaffStatus(req);
    return this.vehiclesService.findOne(id, isStaff);
  }

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.INVENTORY_STAFF, UserRole.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Menambahkan unit fisik kendaraan baru ke showroom (Inventory Staff & Admin)' })
  @ApiResponse({ status: 201, description: 'Unit kendaraan berhasil ditambahkan.' })
  @ApiResponse({ status: 409, description: 'VIN atau nomor mesin sudah terdaftar.' })
  async create(
    @Body() dto: CreateVehicleDto,
    @CurrentUser('id') staffId: number,
  ) {
    return this.vehiclesService.create(dto, staffId);
  }

  @Patch(':id/status')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.INVENTORY_STAFF, UserRole.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Memperbarui status operasional unit fisik secara atomik (Inventory Staff & Admin)' })
  @ApiResponse({ status: 200, description: 'Status unit kendaraan berhasil diperbarui.' })
  @ApiResponse({ status: 404, description: 'Unit kendaraan tidak ditemukan.' })
  async updateStatus(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateVehicleStatusDto,
    @CurrentUser('id') staffId: number,
  ) {
    return this.vehiclesService.updateStatus(id, dto, staffId);
  }
}
