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
import { TestDrivesService } from './test-drives.service';
import { CreateTestDriveDto } from './dto/create-test-drive.dto';
import { UpdateTestDriveStatusDto } from './dto/update-test-drive-status.dto';
import { CompleteTestDriveDto } from './dto/complete-test-drive.dto';
import { TestDriveQueryDto } from './dto/test-drive-query.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { UserRole } from '@prisma/client';

/**
 * Controller untuk mengelola reservasi jadwal sesi Test Drive,
 * verifikasi kepatuhan SIM A, penjadwalan ulang, dan penyelesaian sesi.
 */
@ApiTags('Test Drive Management')
@Controller('test-drives')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
export class TestDrivesController {
  constructor(private readonly testDrivesService: TestDrivesService) {}

  @Post()
  @Roles(UserRole.CUSTOMER, UserRole.SALES, UserRole.SALES_MANAGER, UserRole.ADMIN)
  @ApiOperation({
    summary: 'Membuat jadwal reservasi sesi Test Drive baru (Customer, Sales & Admin)',
    description:
      'Menegakkan Invariant TC-DRV-01: status armada wajib AVAILABLE, jeda buffer minimal 2 jam antar-sesi, dan nomor SIM A pengemudi valid.',
  })
  @ApiResponse({ status: 201, description: 'Jadwal sesi test drive berhasil dibuat.' })
  @ApiResponse({ status: 400, description: 'SIM A tidak valid atau parameter salah.' })
  @ApiResponse({ status: 404, description: 'Kendaraan atau customer tidak ditemukan.' })
  @ApiResponse({ status: 409, description: 'Jadwal bentrok dengan buffer 2 jam atau unit tidak berstatus AVAILABLE.' })
  async create(
    @Body() dto: CreateTestDriveDto,
    @CurrentUser() currentUser: any,
  ) {
    return this.testDrivesService.create(dto, currentUser);
  }

  @Get()
  @Roles(
    UserRole.CUSTOMER,
    UserRole.SALES,
    UserRole.SALES_MANAGER,
    UserRole.ADMIN,
    UserRole.MANAGEMENT,
  )
  @ApiOperation({
    summary: 'Mendapatkan daftar sesi Test Drive dengan filter tanggal dan status',
    description: 'Pelanggan (CUSTOMER) hanya melihat riwayat miliknya sendiri.',
  })
  @ApiResponse({ status: 200, description: 'Daftar sesi test drive berhasil diambil.' })
  async findAll(
    @Query() query: TestDriveQueryDto,
    @CurrentUser() currentUser: any,
  ) {
    return this.testDrivesService.findAll(query, currentUser);
  }

  @Get(':id')
  @Roles(
    UserRole.CUSTOMER,
    UserRole.SALES,
    UserRole.SALES_MANAGER,
    UserRole.ADMIN,
    UserRole.MANAGEMENT,
  )
  @ApiOperation({ summary: 'Mendapatkan detail lengkap satu sesi Test Drive' })
  @ApiResponse({ status: 200, description: 'Detail sesi test drive ditemukan.' })
  @ApiResponse({ status: 404, description: 'Sesi test drive tidak ditemukan.' })
  @ApiResponse({ status: 403, description: 'Akses ditolak.' })
  async findOne(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() currentUser: any,
  ) {
    return this.testDrivesService.findOne(id, currentUser);
  }

  @Patch(':id/status')
  @Roles(UserRole.SALES, UserRole.SALES_MANAGER, UserRole.ADMIN)
  @ApiOperation({
    summary: 'Memperbarui status sesi Test Drive (CONFIRMED, RESCHEDULED, CANCELLED)',
    description: 'Status RESCHEDULED mewajibkan validasi ulang buffer 2 jam pada armada kendaraan.',
  })
  @ApiResponse({ status: 200, description: 'Status sesi test drive berhasil diubah.' })
  @ApiResponse({ status: 404, description: 'Sesi tidak ditemukan.' })
  @ApiResponse({ status: 409, description: 'Jadwal reschedule bentrok dengan buffer 2 jam.' })
  async updateStatus(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateTestDriveStatusDto,
    @CurrentUser() currentUser: any,
  ) {
    return this.testDrivesService.updateStatus(id, dto, currentUser);
  }

  @Post(':id/complete')
  @Roles(UserRole.SALES, UserRole.SALES_MANAGER, UserRole.ADMIN)
  @ApiOperation({
    summary: 'Menyelesaikan sesi Test Drive beserta pencatatan ulasan dan tindak lanjut komersial',
  })
  @ApiResponse({ status: 200, description: 'Sesi test drive berhasil diselesaikan.' })
  @ApiResponse({ status: 404, description: 'Sesi tidak ditemukan.' })
  @ApiResponse({ status: 409, description: 'Sesi sudah berstatus COMPLETED sebelumnya.' })
  async complete(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: CompleteTestDriveDto,
    @CurrentUser() currentUser: any,
  ) {
    return this.testDrivesService.complete(id, dto, currentUser);
  }
}
