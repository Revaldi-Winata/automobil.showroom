import {
  Controller,
  Get,
  Post,
  Patch,
  Body,
  Param,
  ParseIntPipe,
  UseGuards,
  Req,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { TestDriveService } from './test-drive.service';
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard';
import { RolesGuard } from '@/common/guards/roles.guard';
import { Roles } from '@/common/decorators/roles.decorator';
import { CurrentUser } from '@/common/decorators/current-user.decorator';
import { UserRole, TestDriveStatus } from '@prisma/client';

@ApiTags('Test Drive Management')
@Controller('test-drives')
export class TestDriveController {
  constructor(private readonly testDriveService: TestDriveService) {}

  @Get()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.SALES_MANAGER, UserRole.SALES, UserRole.CUSTOMER)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Daftar semua permohonan dan jadwal test drive' })
  async findAll() {
    return this.testDriveService.findAll();
  }

  @Post()
  @ApiOperation({ summary: 'Pengajuan booking test drive baru (Customer & Staff)' })
  async create(
    @Body()
    body: {
      vehicleId: number;
      scheduledDate: string;
      customerName?: string;
      phone?: string;
      email?: string;
      driverLicenseNo?: string;
      salesNotes?: string;
    },
    @CurrentUser('id') userId?: number,
  ) {
    return this.testDriveService.create({ ...body, userId });
  }

  @Patch(':id/status')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.SALES_MANAGER, UserRole.SALES)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Update status jadwal test drive' })
  async updateStatus(
    @Param('id', ParseIntPipe) id: number,
    @Body('status') status: TestDriveStatus,
  ) {
    return this.testDriveService.updateStatus(id, status);
  }
}
