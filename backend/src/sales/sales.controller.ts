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
import { SalesService } from './sales.service';
import { CreateQuotationDto } from './dto/create-quotation.dto';
import { ApproveQuotationDto } from './dto/approve-quotation.dto';
import { QuotationQueryDto } from './dto/quotation-query.dto';
import { CreateBookingDto } from './dto/create-booking.dto';
import { BookingQueryDto } from './dto/booking-query.dto';
import { CreateSalesOrderDto } from './dto/create-sales-order.dto';
import { SalesOrderQueryDto } from './dto/sales-order-query.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { UserRole } from '@prisma/client';

/**
 * Controller untuk mengelola siklus transaksi komersial penjualan showroom:
 * Penawaran Harga (Quotation), Reservasi Unit (Booking), dan Pesanan Resmi (Sales Order).
 */
@ApiTags('Sales, Quotation & Booking Management')
@Controller('sales')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
export class SalesController {
  constructor(private readonly salesService: SalesService) {}

  // ==========================================
  // 1. QUOTATION ENDPOINTS (TC-FIN-01)
  // ==========================================

  @Post('quotations')
  @Roles(UserRole.SALES, UserRole.SALES_MANAGER, UserRole.ADMIN)
  @ApiOperation({
    summary: 'Menerbitkan surat penawaran harga resmi (Quotation)',
    description:
      'Menegakkan Invariant TC-FIN-01: Diskon <= Rp 5.000.000 otomatis disetujui (ISSUED). Diskon > Rp 5.000.000 disimpan sebagai DRAFT dan membutuhkan persetujuan Sales Manager.',
  })
  @ApiResponse({ status: 201, description: 'Surat penawaran berhasil dibuat.' })
  @ApiResponse({ status: 400, description: 'Kalkulasi harga tidak valid.' })
  @ApiResponse({ status: 404, description: 'Lead atau kendaraan tidak ditemukan.' })
  async createQuotation(
    @Body() dto: CreateQuotationDto,
    @CurrentUser() currentUser: any,
  ) {
    return this.salesService.createQuotation(dto, currentUser);
  }

  @Patch('quotations/:id/approve')
  @Roles(UserRole.SALES_MANAGER, UserRole.ADMIN)
  @ApiOperation({
    summary: 'Menyetujui surat penawaran berstatus DRAFT (Khusus Sales Manager & Admin)',
    description: 'Persetujuan resmi terhadap penawaran dengan diskon di atas ambang batas Rp 5.000.000 (TC-FIN-01).',
  })
  @ApiResponse({ status: 200, description: 'Penawaran berhasil disetujui (Status menjadi ISSUED).' })
  @ApiResponse({ status: 404, description: 'Penawaran tidak ditemukan.' })
  @ApiResponse({ status: 409, description: 'Penawaran tidak berstatus DRAFT.' })
  async approveQuotation(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: ApproveQuotationDto,
    @CurrentUser() manager: any,
  ) {
    return this.salesService.approveQuotation(id, dto, manager);
  }

  @Get('quotations')
  @Roles(UserRole.SALES, UserRole.SALES_MANAGER, UserRole.ADMIN, UserRole.MANAGEMENT)
  @ApiOperation({ summary: 'Mendapatkan daftar surat penawaran (Quotation) dengan filter' })
  @ApiResponse({ status: 200, description: 'Daftar penawaran berhasil diambil.' })
  async findAllQuotations(
    @Query() query: QuotationQueryDto,
    @CurrentUser() currentUser: any,
  ) {
    return this.salesService.findAllQuotations(query, currentUser);
  }

  @Get('quotations/:id')
  @Roles(UserRole.SALES, UserRole.SALES_MANAGER, UserRole.ADMIN, UserRole.MANAGEMENT)
  @ApiOperation({ summary: 'Mendapatkan rincian detail satu surat penawaran (Quotation)' })
  @ApiResponse({ status: 200, description: 'Detail penawaran ditemukan.' })
  @ApiResponse({ status: 404, description: 'Penawaran tidak ditemukan.' })
  async findQuotationById(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() currentUser: any,
  ) {
    return this.salesService.findQuotationById(id, currentUser);
  }

  // ==========================================
  // 2. BOOKING ENDPOINTS (TC-INV-01 & TC-INV-02)
  // ==========================================

  @Post('bookings')
  @Roles(UserRole.CUSTOMER, UserRole.SALES, UserRole.SALES_MANAGER, UserRole.ADMIN)
  @ApiOperation({
    summary: 'Reservasi penguncian unit fisik kendaraan showroom secara atomik',
    description:
      'Menegakkan Invariant TC-INV-01 & TC-INV-02: Unit kendaraan wajib berstatus AVAILABLE, dialihkan ke RESERVED dalam prisma.$transaction, dan mencatat audit status history.',
  })
  @ApiResponse({ status: 201, description: 'Booking berhasil, unit dikunci menjadi RESERVED.' })
  @ApiResponse({ status: 404, description: 'Kendaraan atau Customer tidak ditemukan.' })
  @ApiResponse({ status: 409, description: 'Unit kendaraan tidak berstatus AVAILABLE (sudah RESERVED / SOLD).' })
  async createBooking(
    @Body() dto: CreateBookingDto,
    @CurrentUser() currentUser: any,
  ) {
    return this.salesService.createBooking(dto, currentUser);
  }

  @Get('bookings')
  @Roles(
    UserRole.CUSTOMER,
    UserRole.SALES,
    UserRole.SALES_MANAGER,
    UserRole.ADMIN,
    UserRole.FINANCE_STAFF,
    UserRole.MANAGEMENT,
  )
  @ApiOperation({
    summary: 'Mendapatkan daftar transaksi reservasi Booking',
    description: 'Pelanggan (CUSTOMER) hanya melihat booking miliknya sendiri.',
  })
  @ApiResponse({ status: 200, description: 'Daftar booking berhasil diambil.' })
  async findAllBookings(
    @Query() query: BookingQueryDto,
    @CurrentUser() currentUser: any,
  ) {
    return this.salesService.findAllBookings(query, currentUser);
  }

  @Get('bookings/:id')
  @Roles(
    UserRole.CUSTOMER,
    UserRole.SALES,
    UserRole.SALES_MANAGER,
    UserRole.ADMIN,
    UserRole.FINANCE_STAFF,
    UserRole.MANAGEMENT,
  )
  @ApiOperation({ summary: 'Mendapatkan detail satu transaksi Booking' })
  @ApiResponse({ status: 200, description: 'Detail booking ditemukan.' })
  @ApiResponse({ status: 404, description: 'Booking tidak ditemukan.' })
  @ApiResponse({ status: 403, description: 'Akses ditolak.' })
  async findBookingById(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() currentUser: any,
  ) {
    return this.salesService.findBookingById(id, currentUser);
  }

  // ==========================================
  // 3. SALES ORDER ENDPOINTS
  // ==========================================

  @Post('orders')
  @Roles(UserRole.SALES, UserRole.SALES_MANAGER, UserRole.ADMIN)
  @ApiOperation({
    summary: 'Menerbitkan Surat Pesanan Kendaraan (Sales Order) resmi dari Booking',
    description:
      'Mengonversi Booking yang valid menjadi Sales Order, melakukan rekonsiliasi kredit booking fee dan biaya tambahan dalam transaksi atomik.',
  })
  @ApiResponse({ status: 201, description: 'Sales Order resmi berhasil diterbitkan.' })
  @ApiResponse({ status: 404, description: 'Booking tidak ditemukan.' })
  @ApiResponse({ status: 409, description: 'Sales Order untuk booking ini sudah pernah dibuat.' })
  async createSalesOrder(
    @Body() dto: CreateSalesOrderDto,
    @CurrentUser() currentUser: any,
  ) {
    return this.salesService.createSalesOrder(dto, currentUser);
  }

  @Get('orders')
  @Roles(
    UserRole.CUSTOMER,
    UserRole.SALES,
    UserRole.SALES_MANAGER,
    UserRole.ADMIN,
    UserRole.FINANCE_STAFF,
    UserRole.MANAGEMENT,
  )
  @ApiOperation({
    summary: 'Mendapatkan daftar Surat Pesanan Kendaraan (Sales Order)',
    description: 'Pelanggan (CUSTOMER) hanya melihat pesanan miliknya sendiri.',
  })
  @ApiResponse({ status: 200, description: 'Daftar pesanan berhasil diambil.' })
  async findAllSalesOrders(
    @Query() query: SalesOrderQueryDto,
    @CurrentUser() currentUser: any,
  ) {
    return this.salesService.findAllSalesOrders(query, currentUser);
  }

  @Get('orders/:id')
  @Roles(
    UserRole.CUSTOMER,
    UserRole.SALES,
    UserRole.SALES_MANAGER,
    UserRole.ADMIN,
    UserRole.FINANCE_STAFF,
    UserRole.MANAGEMENT,
  )
  @ApiOperation({ summary: 'Mendapatkan detail Surat Pesanan Kendaraan (Sales Order)' })
  @ApiResponse({ status: 200, description: 'Detail sales order ditemukan.' })
  @ApiResponse({ status: 404, description: 'Sales order tidak ditemukan.' })
  @ApiResponse({ status: 403, description: 'Akses ditolak.' })
  async findSalesOrderById(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() currentUser: any,
  ) {
    return this.salesService.findSalesOrderById(id, currentUser);
  }
}
