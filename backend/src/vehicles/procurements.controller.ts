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
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { ProcurementsService } from './procurements.service';
import { CreateProcurementDto } from './dto/create-procurement.dto';
import { CreateAdminAuditDto } from './dto/admin-audit.dto';
import { SubmitInspectionDto } from './dto/submit-inspection.dto';
import { AddInboundPhotoDto } from './dto/inbound-photo.dto';
import {
  ApproveProcurementDto,
  RejectProcurementDto,
} from './dto/approve-procurement.dto';
import { ProcurementQueryDto } from './dto/procurement-query.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { UserRole } from '@prisma/client';

/**
 * Controller untuk mengelola siklus hidup pengadaan unit mobil masuk (Inbound Staging),
 * audit administrasi dokumen, inspeksi fisik 150-titik, dan gerbang persetujuan unit.
 */
@ApiTags('Vehicle Procurement & Staging (Modul 01)')
@Controller('vehicles/procurements')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
export class ProcurementsController {
  constructor(private readonly procurementsService: ProcurementsService) {}

  @Post()
  @Roles(UserRole.INVENTORY_STAFF, UserRole.ADMIN)
  @ApiOperation({ summary: 'Mendaftarkan manifes unit masuk ke staging pengadaan (Staf Kantor)' })
  @ApiResponse({ status: 201, description: 'Pengadaan unit berhasil didaftarkan.' })
  @ApiResponse({ status: 409, description: 'VIN atau nomor mesin sudah terdaftar di sistem.' })
  async create(
    @Body() dto: CreateProcurementDto,
    @CurrentUser('id') staffId: number,
  ) {
    return this.procurementsService.createProcurement(dto, staffId);
  }

  @Get()
  @Roles(
    UserRole.INVENTORY_STAFF,
    UserRole.ADMIN,
    UserRole.MANAGEMENT,
    UserRole.WORKSHOP_STAFF,
    UserRole.SALES_MANAGER,
  )
  @ApiOperation({ summary: 'Mendapatkan daftar antrean pengadaan unit masuk dengan filter stage' })
  @ApiResponse({ status: 200, description: 'Daftar pengadaan unit berhasil diambil.' })
  async findAll(@Query() query: ProcurementQueryDto) {
    return this.procurementsService.findAll(query);
  }

  @Get('inspection-template')
  @ApiOperation({ summary: 'Mendapatkan master template checklist 150-titik uji fisik kendaraan' })
  @ApiResponse({ status: 200, description: 'Template checklist berhasil diambil.' })
  getInspectionTemplate() {
    return this.procurementsService.getInspectionTemplate();
  }

  @Get(':id')
  @Roles(
    UserRole.INVENTORY_STAFF,
    UserRole.ADMIN,
    UserRole.MANAGEMENT,
    UserRole.WORKSHOP_STAFF,
    UserRole.SALES_MANAGER,
  )
  @ApiOperation({ summary: 'Mendapatkan detail berkas pengadaan unit, riwayat audit, dan inspeksi fisik' })
  @ApiResponse({ status: 200, description: 'Detail pengadaan ditemukan.' })
  @ApiResponse({ status: 404, description: 'Pengadaan tidak ditemukan.' })
  async findOne(@Param('id', ParseIntPipe) id: number) {
    return this.procurementsService.findOne(id);
  }

  @Post(':id/admin-audit')
  @Roles(UserRole.INVENTORY_STAFF, UserRole.ADMIN)
  @ApiOperation({ summary: 'Menyerahkan hasil audit administrasi dokumen (Two-Man Rule: Tahap 1 / Tahap 2)' })
  @ApiResponse({ status: 201, description: 'Audit administrasi berhasil dicatat.' })
  async createAdminAudit(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: CreateAdminAuditDto,
    @CurrentUser('id') staffId: number,
  ) {
    return this.procurementsService.createAdminAudit(id, dto, staffId);
  }

  @Post(':id/inspection')
  @Roles(UserRole.WORKSHOP_STAFF, UserRole.INVENTORY_STAFF, UserRole.ADMIN)
  @ApiOperation({ summary: 'Menyerahkan hasil checklist uji fisik 150-titik kendaraan (Inspektor Lapangan)' })
  @ApiResponse({ status: 201, description: 'Hasil inspeksi fisik berhasil dicatat.' })
  async submitInspection(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: SubmitInspectionDto,
    @CurrentUser('id') inspectorId: number,
  ) {
    return this.procurementsService.submitInspection(id, dto, inspectorId);
  }

  @Post(':id/photos')
  @Roles(UserRole.INVENTORY_STAFF, UserRole.WORKSHOP_STAFF, UserRole.ADMIN)
  @ApiOperation({ summary: 'Mengunggah/menyimpan foto dokumentasi visual unit masuk' })
  @ApiResponse({ status: 201, description: 'Foto berhasil disimpan.' })
  async addPhoto(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: AddInboundPhotoDto,
    @CurrentUser('id') staffId: number,
  ) {
    return this.procurementsService.addPhoto(id, dto, staffId);
  }

  @Patch(':id/approve')
  @Roles(UserRole.MANAGEMENT, UserRole.ADMIN)
  @ApiOperation({ summary: 'Gate Approval: Pengesahan unit masuk ke inventaris resmi showroom (Pimpinan / Manajer)' })
  @ApiResponse({ status: 200, description: 'Unit resmi disahkan dan masuk katalog showroom.' })
  @ApiResponse({ status: 409, description: 'Unit sudah disahkan sebelumnya.' })
  async approve(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: ApproveProcurementDto,
    @CurrentUser('id') approverId: number,
  ) {
    return this.procurementsService.approveProcurement(id, dto, approverId);
  }

  @Patch(':id/reject')
  @Roles(UserRole.MANAGEMENT, UserRole.ADMIN, UserRole.SALES_MANAGER)
  @ApiOperation({ summary: 'Gate Rejection: Menolak pengadaan unit masuk' })
  @ApiResponse({ status: 200, description: 'Pengadaan unit berhasil ditolak.' })
  async reject(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: RejectProcurementDto,
    @CurrentUser('id') rejectorId: number,
  ) {
    return this.procurementsService.rejectProcurement(id, dto, rejectorId);
  }
}
