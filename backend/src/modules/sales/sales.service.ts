import { Injectable } from '@nestjs/common';
import { PrismaService } from '@/database/prisma.service';

@Injectable()
export class SalesService {
  constructor(private prisma: PrismaService) {}

  async findAllOrders() {
    return this.prisma.salesOrder.findMany({
      include: {
        customer: true,
        vehicle: {
          include: {
            variant: {
              include: { model: true },
            },
          },
        },
        sales: { select: { id: true, fullName: true } },
        payments: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findAllQuotations() {
    return this.prisma.quotation.findMany({
      include: {
        lead: {
          include: { customer: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }
}
