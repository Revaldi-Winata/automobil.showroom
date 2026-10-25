import { Controller, Get, Post, Body, Query, UseGuards, ParseIntPipe, Req } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { JwtService } from '@nestjs/jwt';
import { MasterDataService } from './master-data.service';
import { CreateBrandDto } from './dto/create-brand.dto';
import { CreateModelDto } from './dto/create-model.dto';
import { CreateVariantDto } from './dto/create-variant.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { UserRole } from '@prisma/client';
import { Request } from 'express';

/**
 * Controller untuk master data katalog otomotif: Merek (Brand), Model, dan Varian Kendaraan.
 */
@ApiTags('Master Data: Brands, Models & Variants')
@Controller()
export class MasterDataController {
  constructor(
    private readonly masterDataService: MasterDataService,
    private readonly jwtService: JwtService,
  ) {}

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

  // ================= BRANDS =================
  @Get('brands')
  @ApiOperation({ summary: 'Mendapatkan seluruh daftar merek mobil' })
  @ApiResponse({ status: 200, description: 'Daftar brand berhasil diambil.' })
  async getBrands() {
    return this.masterDataService.getBrands();
  }

  @Post('brands')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.INVENTORY_STAFF, UserRole.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Menambahkan merek baru (Inventory Staff & Admin)' })
  @ApiResponse({ status: 201, description: 'Brand berhasil dibuat.' })
  async createBrand(@Body() dto: CreateBrandDto) {
    return this.masterDataService.createBrand(dto);
  }

  // ================= MODELS =================
  @Get('models')
  @ApiOperation({ summary: 'Mendapatkan daftar model mobil (dapat difilter per brand)' })
  @ApiQuery({ name: 'brandId', required: false, type: Number })
  @ApiResponse({ status: 200, description: 'Daftar model berhasil diambil.' })
  async getModels(@Query('brandId') brandId?: number) {
    return this.masterDataService.getModels(brandId ? Number(brandId) : undefined);
  }

  @Post('models')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.INVENTORY_STAFF, UserRole.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Menambahkan model baru (Inventory Staff & Admin)' })
  @ApiResponse({ status: 201, description: 'Model berhasil dibuat.' })
  async createModel(@Body() dto: CreateModelDto) {
    return this.masterDataService.createModel(dto);
  }

  // ================= VARIANTS =================
  @Get('variants')
  @ApiOperation({ summary: 'Mendapatkan daftar varian trim mobil (dapat difilter per model)' })
  @ApiQuery({ name: 'modelId', required: false, type: Number })
  @ApiResponse({ status: 200, description: 'Daftar varian berhasil diambil.' })
  async getVariants(@Req() req: Request, @Query('modelId') modelId?: number) {
    const isStaff = this.extractStaffStatus(req);
    return this.masterDataService.getVariants(modelId ? Number(modelId) : undefined, isStaff);
  }

  @Post('variants')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.INVENTORY_STAFF, UserRole.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Menambahkan varian baru (Inventory Staff & Admin)' })
  @ApiResponse({ status: 201, description: 'Varian berhasil dibuat.' })
  async createVariant(@Body() dto: CreateVariantDto) {
    return this.masterDataService.createVariant(dto);
  }
}
