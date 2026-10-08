import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { TransactionService } from './transaction.service';
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard';
import { RolesGuard } from '@/common/guards/roles.guard';
import { Roles } from '@/common/decorators/roles.decorator';
import { UserRole } from '@prisma/client';

@ApiTags('Transactions & Payments')
@Controller('transactions')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth('JWT-auth')
export class TransactionController {
  constructor(private readonly transactionService: TransactionService) {}

  @Get('payments')
  @Roles(UserRole.ADMIN, UserRole.FINANCE_STAFF, UserRole.MANAGEMENT)
  @ApiOperation({ summary: 'Daftar semua transaksi pembayaran dan kuitansi' })
  async findAllPayments() {
    return this.transactionService.findAllPayments();
  }
}
