import {
  Controller,
  Get,
  Post,
  Patch,
  Body,
  Param,
  ParseIntPipe,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiResponse } from '@nestjs/swagger';
import { AfterSalesService } from './after-sales.service';
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard';
import { RolesGuard } from '@/common/guards/roles.guard';
import { Roles } from '@/common/decorators/roles.decorator';
import { CurrentUser } from '@/common/decorators/current-user.decorator';
import { UserRole } from '@prisma/client';
import { CreateHandoverDto } from './dto/create-handover.dto';
import { CompleteHandoverDto } from './dto/complete-handover.dto';

@ApiTags('After-Sales & Handover')
@Controller('after-sales')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth('JWT-auth')
export class AfterSalesController {
  constructor(private readonly afterSalesService: AfterSalesService) {}

  @Get('handovers')
  @Roles(
    UserRole.ADMIN,
    UserRole.SALES_MANAGER,
    UserRole.SALES,
    UserRole.WORKSHOP_STAFF,
    UserRole.CUSTOMER,
  )
  @ApiOperation({ summary: 'Daftar serah terima kendaraan (Handover)' })
  async findAllHandovers() {
    return this.afterSalesService.findAllHandovers();
  }

  @Get('handovers/:id')
  @Roles(
    UserRole.ADMIN,
    UserRole.SALES_MANAGER,
    UserRole.SALES,
    UserRole.WORKSHOP_STAFF,
    UserRole.CUSTOMER,
  )
  @ApiOperation({ summary: 'Detail jadwal serah terima kendaraan' })
  async findHandoverById(@Param('id', ParseIntPipe) id: number) {
    return this.afterSalesService.findHandoverById(id);
  }

  @Post('handovers')
  @Roles(UserRole.ADMIN, UserRole.SALES_MANAGER, UserRole.SALES)
  @ApiOperation({ summary: 'Jadwalkan serah terima kendaraan (Handover) baru' })
  @ApiResponse({ status: 201, description: 'Jadwal serah terima berhasil dibuat' })
  async createHandover(@Body() body: CreateHandoverDto) {
    return this.afterSalesService.createHandover(body);
  }

  @Patch('handovers/:id/complete')
  @Roles(UserRole.ADMIN, UserRole.SALES_MANAGER, UserRole.SALES)
  @ApiOperation({
    summary:
      'Selesaikan serah terima kendaraan (10-point checklist & TTD digital), transisi unit ke SOLD (TC-INV-04), dan terbitkan garansi 3 tahun',
  })
  async completeHandover(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: CompleteHandoverDto,
    @CurrentUser() user: any,
  ) {
    return this.afterSalesService.completeHandover(id, body, user);
  }

  @Get('warranties')
  @Roles(
    UserRole.ADMIN,
    UserRole.WORKSHOP_STAFF,
    UserRole.SALES_MANAGER,
    UserRole.SALES,
    UserRole.CUSTOMER,
  )
  @ApiOperation({ summary: 'Daftar kartu garansi resmi unit kendaraan' })
  async findAllWarranties() {
    return this.afterSalesService.findAllWarranties();
  }

  @Get('warranties/vehicle/:vehicleId')
  @Roles(
    UserRole.ADMIN,
    UserRole.WORKSHOP_STAFF,
    UserRole.SALES_MANAGER,
    UserRole.SALES,
    UserRole.CUSTOMER,
  )
  @ApiOperation({ summary: 'Ambil kartu garansi berdasarkan ID kendaraan' })
  async findWarrantyByVehicle(
    @Param('vehicleId', ParseIntPipe) vehicleId: number,
  ) {
    return this.afterSalesService.findWarrantyByVehicle(vehicleId);
  }

  @Get('customer-portal/:customerId')
  @Roles(
    UserRole.ADMIN,
    UserRole.CUSTOMER,
    UserRole.SALES,
    UserRole.WORKSHOP_STAFF,
  )
  @ApiOperation({
    summary: 'Data purna jual pelanggan: riwayat servis, kartu garansi, dan pengingat servis berkala',
  })
  async findCustomerAfterSales(
    @Param('customerId', ParseIntPipe) customerId: number,
  ) {
    return this.afterSalesService.findCustomerAfterSales(customerId);
  }
}
