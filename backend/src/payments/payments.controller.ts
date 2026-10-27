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
import { PaymentsService } from './payments.service';
import { CreatePaymentDto } from './dto/create-payment.dto';
import { VerifyPaymentDto } from './dto/verify-payment.dto';
import { CreateRefundDto } from './dto/create-refund.dto';
import { PaymentQueryDto } from './dto/payment-query.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { UserRole } from '@prisma/client';

/**
 * Controller untuk Transaksi Pembayaran, Verifikasi, Rekonsiliasi Pelunasan, dan Refund (Modul 7).
 */
@ApiTags('Payments & Transactions')
@Controller('payments')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
export class PaymentsController {
  constructor(private readonly paymentsService: PaymentsService) {}

  @Post()
  @Roles(
    UserRole.CUSTOMER,
    UserRole.SALES,
    UserRole.FINANCE_STAFF,
    UserRole.ADMIN,
  )
  @ApiOperation({
    summary: 'Catat transaksi pembayaran baru (Booking Fee / DP / Pelunasan)',
    description: 'Status awal tercatat sebagai PENDING_VERIFICATION menunggu konfirmasi bagian keuangan.',
  })
  @ApiResponse({ status: 201, description: 'Transaksi pembayaran berhasil dicatat.' })
  recordPayment(@Body() dto: CreatePaymentDto, @CurrentUser() currentUser: any) {
    return this.paymentsService.recordPayment(dto, currentUser);
  }

  @Get('summary')
  @Roles(
    UserRole.FINANCE_STAFF,
    UserRole.SALES_MANAGER,
    UserRole.ADMIN,
    UserRole.MANAGEMENT,
  )
  @ApiOperation({
    summary: 'Ringkasan KPI Finansial Dealer (Omset, Kas Masuk, Piutang, Pending Verifikasi)',
  })
  @ApiResponse({ status: 200, description: 'Ringkasan finansial berhasil diambil.' })
  getFinancialSummary() {
    return this.paymentsService.getFinancialSummary();
  }

  @Get()
  @Roles(
    UserRole.CUSTOMER,
    UserRole.SALES,
    UserRole.SALES_MANAGER,
    UserRole.FINANCE_STAFF,
    UserRole.ADMIN,
    UserRole.MANAGEMENT,
  )
  @ApiOperation({
    summary: 'Daftar transaksi pembayaran dengan filter status & paginasi',
  })
  @ApiResponse({ status: 200, description: 'Daftar pembayaran berhasil diambil.' })
  findAll(@Query() query: PaymentQueryDto) {
    return this.paymentsService.findAll(query);
  }

  @Get(':id')
  @Roles(
    UserRole.CUSTOMER,
    UserRole.SALES,
    UserRole.SALES_MANAGER,
    UserRole.FINANCE_STAFF,
    UserRole.ADMIN,
    UserRole.MANAGEMENT,
  )
  @ApiOperation({
    summary: 'Detail satu transaksi pembayaran',
  })
  @ApiResponse({ status: 200, description: 'Detail pembayaran berhasil diambil.' })
  @ApiResponse({ status: 404, description: 'Pembayaran tidak ditemukan.' })
  findById(@Param('id', ParseIntPipe) id: number) {
    return this.paymentsService.findById(id);
  }

  @Patch(':id/verify')
  @Roles(UserRole.FINANCE_STAFF, UserRole.ADMIN)
  @ApiOperation({
    summary: 'Verifikasi slip bukti pembayaran kasir/bank (Finance / Admin)',
    description: 'Secara atomik memperbarui totalPaidAmount dan sisa outstandingBalance pada Sales Order. Jika saldo lunas, status SO berubah menjadi PAID.',
  })
  @ApiResponse({ status: 200, description: 'Pembayaran berhasil diverifikasi.' })
  @ApiResponse({ status: 400, description: 'Status pembayaran tidak valid untuk verifikasi.' })
  @ApiResponse({ status: 404, description: 'Pembayaran tidak ditemukan.' })
  verifyPayment(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: VerifyPaymentDto,
    @CurrentUser() currentUser: any,
  ) {
    return this.paymentsService.verifyPayment(id, dto, currentUser);
  }

  @Post(':id/refund')
  @Roles(UserRole.FINANCE_STAFF, UserRole.ADMIN)
  @ApiOperation({
    summary: 'Proses pengembalian dana / Refund pembayaran (khususnya Booking Fee)',
    description: 'Secara atomik mencatat refund, mengoreksi piutang order, dan membebaskan unit fisik kendaraan kembali ke status AVAILABLE.',
  })
  @ApiResponse({ status: 200, description: 'Refund berhasil diproses.' })
  @ApiResponse({ status: 400, description: 'Nominal refund atau status pembayaran tidak valid.' })
  @ApiResponse({ status: 404, description: 'Pembayaran tidak ditemukan.' })
  processRefund(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: CreateRefundDto,
    @CurrentUser() currentUser: any,
  ) {
    return this.paymentsService.processRefund(id, dto, currentUser);
  }
}
