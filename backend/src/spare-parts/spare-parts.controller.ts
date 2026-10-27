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
import { SparePartsService } from './spare-parts.service';
import { CreateSparePartDto } from './dto/create-spare-part.dto';
import { AdjustStockDto } from './dto/adjust-stock.dto';
import { CreateCategoryDto } from './dto/create-category.dto';
import { SparePartQueryDto } from './dto/spare-part-query.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { UserRole } from '@prisma/client';

/**
 * Controller untuk Manajemen Suku Cadang & Inventaris Bengkel (Modul 10).
 */
@ApiTags('Spare Parts & Inventory')
@Controller('spare-parts')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
export class SparePartsController {
  constructor(private readonly sparePartsService: SparePartsService) {}

  @Get('categories')
  @Roles(
    UserRole.ADMIN,
    UserRole.WORKSHOP_STAFF,
    UserRole.INVENTORY_STAFF,
    UserRole.SALES,
    UserRole.SALES_MANAGER,
    UserRole.MANAGEMENT,
  )
  @ApiOperation({ summary: 'Daftar master kategori suku cadang' })
  @ApiResponse({ status: 200, description: 'Daftar kategori suku cadang berhasil diambil.' })
  async getCategories() {
    return await this.sparePartsService.getCategories();
  }

  @Post('categories')
  @Roles(UserRole.ADMIN, UserRole.WORKSHOP_STAFF, UserRole.INVENTORY_STAFF)
  @ApiOperation({ summary: 'Buat kategori suku cadang baru' })
  @ApiResponse({ status: 201, description: 'Kategori suku cadang berhasil dibuat.' })
  async createCategory(@Body() dto: CreateCategoryDto) {
    return await this.sparePartsService.createCategory(dto);
  }

  @Get('alerts/low-stock')
  @Roles(
    UserRole.ADMIN,
    UserRole.WORKSHOP_STAFF,
    UserRole.INVENTORY_STAFF,
    UserRole.MANAGEMENT,
  )
  @ApiOperation({ summary: 'Daftar suku cadang dengan stok menipis (Safety Stock Alert)' })
  @ApiResponse({ status: 200, description: 'Peringatan suku cadang stok kritis berhasil diambil.' })
  async getLowStockAlerts() {
    return await this.sparePartsService.getLowStockAlerts();
  }

  @Get('histories')
  @Roles(
    UserRole.ADMIN,
    UserRole.WORKSHOP_STAFF,
    UserRole.INVENTORY_STAFF,
    UserRole.MANAGEMENT,
  )
  @ApiOperation({ summary: 'Riwayat mutasi stok suku cadang' })
  @ApiResponse({ status: 200, description: 'Log audit mutasi stok berhasil diambil.' })
  async getHistories(@Query('sparePartId') sparePartId?: string) {
    const pId = sparePartId ? parseInt(sparePartId, 10) : undefined;
    return await this.sparePartsService.getStockHistories(pId);
  }

  @Get()
  @Roles(
    UserRole.ADMIN,
    UserRole.WORKSHOP_STAFF,
    UserRole.INVENTORY_STAFF,
    UserRole.SALES,
    UserRole.SALES_MANAGER,
    UserRole.MANAGEMENT,
  )
  @ApiOperation({ summary: 'Katalog suku cadang bengkel dengan filter pencarian' })
  @ApiResponse({ status: 200, description: 'Daftar suku cadang berhasil diambil.' })
  async getSpareParts(@Query() query: SparePartQueryDto) {
    return await this.sparePartsService.getSpareParts(query);
  }

  @Get(':id')
  @Roles(
    UserRole.ADMIN,
    UserRole.WORKSHOP_STAFF,
    UserRole.INVENTORY_STAFF,
    UserRole.MANAGEMENT,
  )
  @ApiOperation({ summary: 'Detail suku cadang dan riwayat mutasi stok' })
  @ApiResponse({ status: 200, description: 'Detail suku cadang berhasil diambil.' })
  async getSparePartById(@Param('id', ParseIntPipe) id: number) {
    return await this.sparePartsService.getSparePartById(id);
  }

  @Post()
  @Roles(UserRole.ADMIN, UserRole.WORKSHOP_STAFF, UserRole.INVENTORY_STAFF)
  @ApiOperation({ summary: 'Daftarkan suku cadang baru ke sistem bengkel' })
  @ApiResponse({ status: 201, description: 'Suku cadang baru berhasil didaftarkan.' })
  async createSparePart(@Body() dto: CreateSparePartDto) {
    return await this.sparePartsService.createSparePart(dto);
  }

  @Post(':id/adjust-stock')
  @Roles(UserRole.ADMIN, UserRole.WORKSHOP_STAFF, UserRole.INVENTORY_STAFF)
  @ApiOperation({ summary: 'Penyesuaian stok manual (Restock atau Koreksi Opname)' })
  @ApiResponse({ status: 200, description: 'Stok suku cadang berhasil disesuaikan dan dicatat.' })
  async adjustStock(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: AdjustStockDto,
  ) {
    return await this.sparePartsService.adjustStock(id, dto);
  }
}
