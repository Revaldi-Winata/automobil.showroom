import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Query,
  ParseIntPipe,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { SparePartsService } from './spare-parts.service';
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard';
import { RolesGuard } from '@/common/guards/roles.guard';
import { Roles } from '@/common/decorators/roles.decorator';
import { UserRole } from '@prisma/client';
import { CreateSparePartDto } from './dto/create-spare-part.dto';
import { AdjustStockDto } from './dto/adjust-stock.dto';

@ApiTags('Spare Parts & Inventory')
@Controller('spare-parts')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth('JWT-auth')
export class SparePartsController {
  constructor(private readonly sparePartsService: SparePartsService) {}

  @Get()
  @Roles(
    UserRole.ADMIN,
    UserRole.WORKSHOP_STAFF,
    UserRole.INVENTORY_STAFF,
    UserRole.MANAGEMENT,
    UserRole.SALES_MANAGER,
    UserRole.SALES,
  )
  @ApiOperation({ summary: 'Katalog suku cadang dan stok ketersediaan' })
  @ApiQuery({ name: 'categoryId', required: false, type: Number })
  @ApiQuery({ name: 'lowStockOnly', required: false, type: Boolean })
  @ApiQuery({ name: 'search', required: false, type: String })
  async findAll(
    @Query('categoryId') categoryId?: number,
    @Query('lowStockOnly') lowStockOnly?: boolean,
    @Query('search') search?: string,
  ) {
    return this.sparePartsService.findAll({
      categoryId: categoryId ? Number(categoryId) : undefined,
      lowStockOnly: lowStockOnly ? String(lowStockOnly) === 'true' : false,
      search,
    });
  }

  @Get('low-stock')
  @Roles(
    UserRole.ADMIN,
    UserRole.WORKSHOP_STAFF,
    UserRole.INVENTORY_STAFF,
    UserRole.MANAGEMENT,
  )
  @ApiOperation({
    summary:
      'Daftar suku cadang yang menipis di bawah ambang batas (TC-WKS-03)',
  })
  async findLowStock() {
    return this.sparePartsService.findLowStock();
  }

  @Get('categories')
  @Roles(
    UserRole.ADMIN,
    UserRole.WORKSHOP_STAFF,
    UserRole.INVENTORY_STAFF,
    UserRole.MANAGEMENT,
  )
  @ApiOperation({ summary: 'Daftar kategori suku cadang' })
  async findAllCategories() {
    return this.sparePartsService.findAllCategories();
  }

  @Get(':id')
  @Roles(
    UserRole.ADMIN,
    UserRole.WORKSHOP_STAFF,
    UserRole.INVENTORY_STAFF,
    UserRole.MANAGEMENT,
  )
  @ApiOperation({ summary: 'Detail suku cadang beserta riwayat mutasi stok' })
  async findById(@Param('id', ParseIntPipe) id: number) {
    return this.sparePartsService.findById(id);
  }

  @Post()
  @Roles(UserRole.ADMIN, UserRole.INVENTORY_STAFF, UserRole.WORKSHOP_STAFF)
  @ApiOperation({ summary: 'Tambah suku cadang baru ke katalog' })
  async create(@Body() body: CreateSparePartDto) {
    return this.sparePartsService.create(body);
  }

  @Post(':id/adjust-stock')
  @Roles(UserRole.ADMIN, UserRole.INVENTORY_STAFF, UserRole.WORKSHOP_STAFF)
  @ApiOperation({
    summary: 'Restock atau penyesuaian kuantitas suku cadang (audit ledger)',
  })
  async adjustStock(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: AdjustStockDto,
  ) {
    return this.sparePartsService.adjustStock(id, body);
  }
}
