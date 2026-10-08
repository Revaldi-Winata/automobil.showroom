import { Injectable } from '@nestjs/common';
import { PrismaService } from '@/database/prisma.service';

@Injectable()
export class AfterSalesService {
  constructor(private prisma: PrismaService) {}

  async findAllHandovers() {
    return this.prisma.vehicleHandover.findMany({
      include: {
        salesOrder: {
          include: { customer: true },
        },
        vehicle: true,
      },
      orderBy: { scheduledDate: 'desc' },
    });
  }

  async findAllWarranties() {
    return this.prisma.warranty.findMany({
      include: { vehicle: true },
      orderBy: { startDate: 'desc' },
    });
  }
}
