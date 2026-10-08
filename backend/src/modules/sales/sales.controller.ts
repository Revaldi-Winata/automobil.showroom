import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { SalesService } from './sales.service';
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard';
import { RolesGuard } from '@/common/guards/roles.guard';
import { Roles } from '@/common/decorators/roles.decorator';
import { UserRole } from '@prisma/client';

@ApiTags('Sales, Quotation & Booking')
@Controller('sales')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth('JWT-auth')
export class SalesController {
  constructor(private readonly salesService: SalesService) {}

  @Get('orders')
  @Roles(UserRole.ADMIN, UserRole.SALES_MANAGER, UserRole.SALES, UserRole.FINANCE_STAFF)
  @ApiOperation({ summary: 'Daftar semua Sales Order (SO)' })
  async findAllOrders() {
    return this.salesService.findAllOrders();
  }

  @Get('quotations')
  @Roles(UserRole.ADMIN, UserRole.SALES_MANAGER, UserRole.SALES)
  @ApiOperation({ summary: 'Daftar semua Quotation penawaran harga' })
  async findAllQuotations() {
    return this.salesService.findAllQuotations();
  }
}
