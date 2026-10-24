import {
  Controller,
  Get,
  Post,
  Patch,
  Body,
  Param,
  Query,
  ParseIntPipe,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { TestDriveService } from './test-drive.service';
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard';
import { RolesGuard } from '@/common/guards/roles.guard';
import { Roles } from '@/common/decorators/roles.decorator';
import { CurrentUser } from '@/common/decorators/current-user.decorator';
import { UserRole } from '@prisma/client';
import { CreateTestDriveDto } from './dto/create-test-drive.dto';
import { UpdateTestDriveStatusDto } from './dto/update-test-drive-status.dto';
import { CompleteTestDriveDto } from './dto/complete-test-drive.dto';
import { TestDriveQueryDto } from './dto/test-drive-query.dto';

@ApiTags('Test Drive Management')
@Controller('test-drives')
export class TestDriveController {
  constructor(private readonly testDriveService: TestDriveService) {}

  @Get()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(
    UserRole.ADMIN,
    UserRole.SALES_MANAGER,
    UserRole.SALES,
    UserRole.CUSTOMER,
  )
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Daftar semua jadwal uji berkendara armada showroom' })
  async findAll(
    @Query() query: TestDriveQueryDto,
    @CurrentUser() user: { id: number; role: UserRole },
  ) {
    return this.testDriveService.findAll(query, user);
  }

  @Get(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(
    UserRole.ADMIN,
    UserRole.SALES_MANAGER,
    UserRole.SALES,
    UserRole.CUSTOMER,
  )
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Detail jadwal permohonan test drive' })
  async findById(@Param('id', ParseIntPipe) id: number) {
    return this.testDriveService.findById(id);
  }

  @Post()
  @ApiOperation({ summary: 'Pengajuan booking test drive baru (Customer & Staff)' })
  async create(
    @Body() body: CreateTestDriveDto,
    @CurrentUser() user?: { id: number; role: UserRole },
  ) {
    return this.testDriveService.create(body, user);
  }

  @Patch(':id/status')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.SALES_MANAGER, UserRole.SALES)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Update status jadwal test drive (Verifikasi SIM A & Slot)' })
  async updateStatus(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: UpdateTestDriveStatusDto,
  ) {
    return this.testDriveService.updateStatus(id, body);
  }

  @Post(':id/complete')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.SALES_MANAGER, UserRole.SALES)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Penyelesaian uji kendara, feedback customer & transisi penawaran' })
  async completeTestDrive(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: CompleteTestDriveDto,
  ) {
    return this.testDriveService.completeTestDrive(id, body);
  }
}
