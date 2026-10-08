import { Injectable } from '@nestjs/common';
import { PrismaService } from '@/database/prisma.service';

@Injectable()
export class TransactionService {
  constructor(private prisma: PrismaService) {}

  async findAllPayments() {
    return this.prisma.payment.findMany({
      include: {
        salesOrder: {
          include: { customer: true, vehicle: true },
        },
        workOrder: true,
        refund: true,
      },
      orderBy: { paidAt: 'desc' },
    });
  }
}
