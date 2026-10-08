import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { TestDriveService } from './test-drive.service';
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard';
import { RolesGuard } from '@/common/guards/roles.guard';
import { Roles } from '@/common/decorators/roles.decorator';
import { UserRole } from '@prisma/client';

@ApiTags('Test Drive Management')
@Controller('test-drives')
export class TestDriveController {
  constructor(private readonly testDriveService: TestDriveService) {}

  @Get()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.SALES_MANAGER, UserRole.SALES)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Daftar semua permohonan dan jadwal test drive' })
  async findAll() {
    return this.testDriveService.findAll();
  }
}
